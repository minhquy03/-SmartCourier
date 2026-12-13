const test = require("node:test");
const assert = require("node:assert/strict");

process.env.DATABASE_URL ||= "postgres://smartcourier:test@127.0.0.1:5432/smartcourier";
const api = require("../routes/api");
const { allowRoles } = require("../middleware/auth");

const legacyData = () => ({
  drivers: [{ id: "driver-1", name: "Mina", phone: "" }],
  parcels: [{ id: "SC1001", customer: "Customer A", phone: "010-0000-0001", destination: "Seoul", driver: "Mina", status: "Delivered", history: [{ status: "Parcel Registered", time: "2026-06-01T09:00:00.000Z" }, { status: "Delivered", time: "2026-06-02T09:00:00.000Z" }] }],
  ratings: [{ id: "rating-1", parcelId: "SC1001", driverId: "driver-1", driverName: "Mina", value: 5, feedback: "Good", submittedAt: "2026-06-02T10:00:00.000Z" }]
});

test("accepts existing localStorage parcel, driver, history, and delivered-rating shapes", () => {
  const result = api.inspectLocalStoragePayload(legacyData());
  assert.equal(result.canImport, true);
  assert.deepEqual([result.parcelCount, result.driverCount, result.ratingCount], [1, 1, 1]);
  assert.deepEqual(result.issues, []);
});

test("rejects case-insensitive duplicate tracking IDs and unsupported status values", () => {
  const data = legacyData();
  data.parcels.push({ ...data.parcels[0], id: "sc1001", status: "On the Moon" });
  const result = api.inspectLocalStoragePayload(data);
  assert.equal(result.canImport, false);
  assert.ok(result.issues.some((item) => item.issue.includes("Duplicate tracking ID")));
  assert.ok(result.issues.some((item) => item.issue.includes("Unsupported status")));
});

test("rejects ratings for undelivered parcels and multiple ratings for one parcel", () => {
  const data = legacyData();
  data.parcels[0].status = "Pending";
  data.ratings.push({ ...data.ratings[0], id: "rating-2" });
  const result = api.inspectLocalStoragePayload(data);
  assert.ok(result.issues.some((item) => item.issue.includes("Only one rating")));
  assert.ok(result.issues.some((item) => item.issue.includes("only valid for delivered")));
});

test("rejects assignments to missing driver profiles", () => {
  const data = legacyData();
  data.parcels[0].driver = "Removed Driver";
  const result = api.inspectLocalStoragePayload(data);
  assert.ok(result.issues.some((item) => item.issue.includes("no matching saved profile")));
});

test("role middleware allows approved roles and rejects all others", () => {
  const adminOnly = allowRoles("admin");
  let denied;
  adminOnly({ user: { role: "dispatcher" } }, {}, (error) => { denied = error; });
  assert.equal(denied.status, 403);
  let allowed = false;
  adminOnly({ user: { role: "admin" } }, {}, (error) => { assert.equal(error, undefined); allowed = true; });
  assert.equal(allowed, true);
});

test("returns migration issues rather than throwing on malformed records", () => {
  const result = api.inspectLocalStoragePayload({ drivers: [null], parcels: [null], ratings: [null] });
  assert.equal(result.canImport, false);
  assert.ok(result.issues.length >= 3);
});
