const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
process.env.DATABASE_URL ||= "postgres://smartcourier:test@127.0.0.1:5432/smartcourier";
process.env.JWT_SECRET = "workflow-api-test-secret-that-is-at-least-32-characters";

const pool = require("../db/pool");
const { issueToken } = require("../middleware/auth");
const { errorHandler } = require("../middleware/errors");
const api = require("../routes/api");
const state = { parcels: new Map(), drivers: new Map(), users: new Map(), events: [], notifications: [] };
const originalQuery = pool.query;
const originalConnect = pool.connect;
const hadOwnQuery = Object.hasOwn(pool, "query");
const hadOwnConnect = Object.hasOwn(pool, "connect");
let server;
let baseUrl;
let nextEventId = 1;

state.drivers.set("driver-a", { id: "driver-a", name: "Driver A" });
state.drivers.set("driver-b", { id: "driver-b", name: "Driver B" });
state.users.set("driver-user-a", { id: "driver-user-a", email: "driver-a@test.invalid", role: "driver", driver_id: "driver-a" });
state.users.set("driver-user-b", { id: "driver-user-b", email: "driver-b@test.invalid", role: "driver", driver_id: "driver-b" });
state.users.set("admin-user", { id: "admin-user", email: "admin@test.invalid", role: "admin", driver_id: null });

function seedParcel(trackingId, { status = "Pending", driverId = null } = {}) {
  state.parcels.set(trackingId, { trackingId, recipient: "QA Recipient", phone: "010-1234-5678", destination: "QA Address", status, driverId, publicTrackingToken: "qa-public-token" });
  return state.parcels.get(trackingId);
}

function statusEvents(trackingId) {
  return state.events.filter(event => event.parcel_id === trackingId && event.event_type === "status");
}

function userToken(userId) {
  return issueToken(state.users.get(userId));
}

function mockQuery(sql, params = []) {
  if (/SELECT id, email, role, driver_id FROM users WHERE id = \$1/i.test(sql)) {
    const user = state.users.get(params[0]);
    return Promise.resolve({ rows: user ? [{ ...user }] : [], rowCount: user ? 1 : 0 });
  }
  throw new Error(`Unexpected pool query in isolated API test: ${sql}`);
}

async function mockClientQuery(sql, params = []) {
  const normalized = sql.trim();
  if (["BEGIN", "COMMIT", "ROLLBACK"].includes(normalized)) return { rows: [], rowCount: 0 };

  if (normalized.startsWith("SELECT id,name FROM drivers WHERE id=$1")) {
    const driver = state.drivers.get(params[0]);
    return { rows: driver ? [{ ...driver }] : [], rowCount: driver ? 1 : 0 };
  }

  if (normalized.startsWith("SELECT status,phone FROM parcels WHERE tracking_id=$1 AND driver_id=$2 FOR UPDATE")) {
    const parcel = state.parcels.get(params[0]);
    return parcel && parcel.driverId === params[1]
      ? { rows: [{ status: parcel.status, phone: parcel.phone }], rowCount: 1 }
      : { rows: [], rowCount: 0 };
  }

  if (normalized.startsWith("UPDATE parcels SET status=$2")) {
    const parcel = state.parcels.get(params[0]);
    if (parcel) parcel.status = params[1];
    return { rows: [], rowCount: parcel ? 1 : 0 };
  }

  if (normalized.startsWith("INSERT INTO parcel_events")) {
    const [parcel_id, event_type, status, driver_name_snapshot, description, created_by, occurred_at] = params;
    const event = { id: nextEventId++, parcel_id, event_type, status, driver_name_snapshot, description, created_by, occurred_at };
    state.events.push(event);
    return { rows: [{ id: event.id }], rowCount: 1 };
  }

  if (normalized.startsWith("INSERT INTO simulated_notifications")) {
    const [parcel_id, parcel_event_id, event_type, recipient, message] = params;
    if (!state.notifications.some(item => item.parcel_event_id === parcel_event_id)) {
      state.notifications.push({ parcel_id, parcel_event_id, event_type, recipient, message });
    }
    return { rows: [], rowCount: 1 };
  }

  if (normalized.startsWith("INSERT INTO parcels(")) {
    const [trackingId, recipient, phone, recipientEmail, destination, status, driverId, customerUserId, publicTrackingToken, estimatedDeliveryAt] = params;
    const parcel = { trackingId, recipient, phone, recipientEmail, destination, status, driverId, customerUserId, publicTrackingToken, estimatedDeliveryAt, createdAt: new Date(), updatedAt: new Date() };
    state.parcels.set(trackingId, parcel);
    return { rows: [{ tracking_id: trackingId, recipient, phone, recipient_email: recipientEmail, destination, status, driver_id: driverId, public_tracking_token: publicTrackingToken, created_at: parcel.createdAt, updated_at: parcel.updatedAt, estimated_delivery_at: estimatedDeliveryAt }], rowCount: 1 };
  }

  if (normalized.startsWith("SELECT p.*,d.name AS driver_name FROM parcels p JOIN drivers d")) {
    const parcel = state.parcels.get(params[0]);
    return { rows: parcel ? [{ tracking_id: parcel.trackingId, recipient: parcel.recipient, phone: parcel.phone, recipient_email: parcel.recipientEmail, destination: parcel.destination, status: parcel.status, driver_id: parcel.driverId, driver_name: state.drivers.get(parcel.driverId)?.name || null, created_at: parcel.createdAt, updated_at: parcel.updatedAt, estimated_delivery_at: parcel.estimatedDeliveryAt, public_tracking_token: parcel.publicTrackingToken }] : [], rowCount: parcel ? 1 : 0 };
  }

  throw new Error(`Unexpected client query in isolated API test: ${normalized}`);
}

test.before(async () => {
  pool.query = mockQuery;
  pool.connect = async () => ({ query: mockClientQuery, release() {} });
  const app = express();
  app.use(express.json());
  app.use("/api", api);
  app.use(errorHandler);
  server = await new Promise(resolve => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (server) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  if (hadOwnQuery) pool.query = originalQuery;
  else delete pool.query;
  if (hadOwnConnect) pool.connect = originalConnect;
  else delete pool.connect;
  await pool.end();
});

async function request(path, { userId, method = "POST", body } = {}) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (userId) headers.Authorization = `Bearer ${userToken(userId)}`;
  return fetch(`${baseUrl}${path}`, { method, headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
}

test("parcel creation always returns Pending and records a Pending status event for omitted, malicious, or unexpected status values", async () => {
  const cases = [
    { name: "omitted", body: {} },
    { name: "Delivered", body: { status: "Delivered" } },
    { name: "Failed", body: { status: "Failed" } },
    { name: "In Transit", body: { status: "In Transit" } },
    { name: "Out for Delivery", body: { status: "Out for Delivery" } },
    { name: "unexpected", body: { status: "Delivered; DROP TABLE parcels" } }
  ];

  for (const [index, item] of cases.entries()) {
    const response = await request("/api/parcels", { userId: "admin-user", body: { recipient: `QA Recipient ${index}`, phone: "010-1234-5678", destination: "QA Address", ...item.body } });
    assert.equal(response.status, 201, `${item.name} status request should create a Pending parcel`);
    const { data } = await response.json();
    assert.equal(data.status, "Pending");
    const parcel = state.parcels.get(data.trackingId);
    assert.equal(parcel.status, "Pending");
    assert.equal(parcel.driverId, null, "driver assignment stays optional");
    assert.ok(state.events.some(event => event.parcel_id === data.trackingId && event.event_type === "created"));
    assert.deepEqual(statusEvents(data.trackingId).map(event => event.status), ["Pending"]);
  }
});

test("parcel creation still accepts an optional existing driver assignment", async () => {
  const response = await request("/api/parcels", { userId: "admin-user", body: { recipient: "QA Assigned", phone: "010-1234-5678", destination: "QA Address", driverId: "driver-a", status: "Failed" } });
  assert.equal(response.status, 201);
  const { data } = await response.json();
  assert.equal(data.status, "Pending");
  assert.equal(state.parcels.get(data.trackingId).driverId, "driver-a");
  assert.ok(state.events.some(event => event.parcel_id === data.trackingId && event.event_type === "assignment"));
  assert.deepEqual(statusEvents(data.trackingId).map(event => event.status), ["Pending"]);
});

test("only the assigned authenticated driver can start an assigned Pending parcel", async () => {
  const unassigned = seedParcel("QA-UNASSIGNED");
  const anotherDriver = seedParcel("QA-OTHER-DRIVER", { driverId: "driver-b" });
  const unauthenticated = await request(`/api/driver/parcels/${unassigned.trackingId}/status`, { method: "PATCH", body: { status: "In Transit" } });
  assert.equal(unauthenticated.status, 401);
  const wrongDriverUnassigned = await request(`/api/driver/parcels/${unassigned.trackingId}/status`, { userId: "driver-user-a", method: "PATCH", body: { status: "In Transit" } });
  assert.equal(wrongDriverUnassigned.status, 404);
  const wrongDriverAssigned = await request(`/api/driver/parcels/${anotherDriver.trackingId}/status`, { userId: "driver-user-a", method: "PATCH", body: { status: "In Transit" } });
  assert.equal(wrongDriverAssigned.status, 404);
  const nonDriver = await request(`/api/driver/parcels/${unassigned.trackingId}/status`, { userId: "admin-user", method: "PATCH", body: { status: "In Transit" } });
  assert.equal(nonDriver.status, 403);
  assert.equal(unassigned.status, "Pending");
  assert.equal(anotherDriver.status, "Pending");
  assert.equal(statusEvents(unassigned.trackingId).length + statusEvents(anotherDriver.trackingId).length, 0);

  const assigned = seedParcel("QA-ASSIGNED", { driverId: "driver-a" });
  const response = await request(`/api/driver/parcels/${assigned.trackingId}/status`, { userId: "driver-user-a", method: "PATCH", body: { status: "In Transit" } });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).data.status, "In Transit");
  assert.equal(assigned.status, "In Transit");
  assert.deepEqual(statusEvents(assigned.trackingId).map(event => event.status), ["In Transit"]);
});

test("duplicate In Transit events and invalid or backward transitions are rejected without extra history", async () => {
  const parcel = seedParcel("QA-TRANSITIONS", { driverId: "driver-a" });
  const call = status => request(`/api/driver/parcels/${parcel.trackingId}/status`, { userId: "driver-user-a", method: "PATCH", body: { status } });

  assert.equal((await call("Out for Delivery")).status, 409, "cannot skip Pending to Out for Delivery");
  assert.equal((await call("In Transit")).status, 200);
  assert.equal((await call("In Transit")).status, 409, "duplicate current status is rejected");
  assert.equal((await call("Delivered")).status, 409, "cannot skip Out for Delivery");
  assert.deepEqual(statusEvents(parcel.trackingId).map(event => event.status), ["In Transit"]);

  assert.equal((await call("Out for Delivery")).status, 200);
  assert.equal((await call("In Transit")).status, 409, "cannot move backwards");
  assert.equal((await call("Delivered")).status, 200);
  assert.equal((await call("Out for Delivery")).status, 409, "a delivered parcel cannot restart without a distinct workflow");
  assert.deepEqual(statusEvents(parcel.trackingId).map(event => event.status), ["In Transit", "Out for Delivery", "Delivered"]);
  assert.equal(state.notifications.filter(item => item.parcel_id === parcel.trackingId).length, 3);
});
