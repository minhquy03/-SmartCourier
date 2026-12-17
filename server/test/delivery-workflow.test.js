const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { PARCEL_STATUSES, canTransition, canDriverTransition, nextAdminStatuses } = require("../lib/delivery-workflow");
process.env.DATABASE_URL ||= "postgres://smartcourier:test@127.0.0.1:5432/smartcourier";
const api = require("../routes/api");

const root = path.join(__dirname, "../..");
const apiSource = fs.readFileSync(path.join(root, "server/routes/api.js"), "utf8");
const adminSource = fs.readFileSync(path.join(root, "dashboard.js"), "utf8");
const driverSource = fs.readFileSync(path.join(root, "driver.js"), "utf8");
const customerSource = fs.readFileSync(path.join(root, "customer-tracking.js"), "utf8");

test("delivery workflow accepts only consecutive forward transitions", () => {
  assert.deepEqual(PARCEL_STATUSES, ["Pending", "In Transit", "Out for Delivery", "Delivered", "Failed"]);
  assert.deepEqual(nextAdminStatuses("Pending"), ["In Transit"]);
  assert.equal(canTransition("Pending", "In Transit"), true);
  assert.equal(canTransition("In Transit", "Out for Delivery"), true);
  assert.equal(canTransition("Out for Delivery", "Delivered"), true);
  assert.equal(canTransition("Pending", "Out for Delivery"), false);
  assert.equal(canTransition("Delivered", "In Transit"), false);
  assert.equal(canTransition("Failed", "In Transit"), false);
});

test("driver transitions cannot skip dispatch or reopen a failed parcel directly", () => {
  assert.equal(canDriverTransition("Pending", "In Transit"), true);
  assert.equal(canDriverTransition("In Transit", "Out for Delivery"), true);
  assert.equal(canDriverTransition("Out for Delivery", "Delivered"), true);
  assert.equal(canDriverTransition("Pending", "Delivered"), false);
  assert.equal(canDriverTransition("Pending", "Out for Delivery"), false);
  assert.equal(canDriverTransition("Failed", "Out for Delivery"), false);
  assert.match(apiSource, /router\.post\("\/parcels\/:trackingId\/redelivery"[\s\S]*?status !== "Failed"[\s\S]*?status='In Transit'/);
  assert.match(driverSource, /if \(parcel\.status === "Failed"\) actions\.push\([\s\S]*?data-driver-redelivery/);
});

test("backend gates failure records at Out for Delivery and records each real state change once", () => {
  assert.match(apiSource, /current\.rows\[0\]\.status !== "Out for Delivery"\) throw new HttpError\(409/);
  assert.match(apiSource, /Object\.hasOwn\(req\.body, "status"\)\) throw new HttpError\(403/);
  assert.match(apiSource, /router\.patch\("\/driver\/parcels\/:trackingId\/status"[\s\S]*?canDriverTransition[\s\S]*?addEvent\(client, \{ parcelId: req\.params\.trackingId, type: "status"/);
  assert.match(apiSource, /ON CONFLICT\(parcel_event_id\) DO NOTHING/);
});

test("admin controls and driver actions reflect the same status sequence", () => {
  assert.doesNotMatch(adminSource, /class="status-update"|id="parcelStatus"/);
  assert.match(apiSource, /Object\.hasOwn\(req\.body, "status"\)\) throw new HttpError\(403, "Delivery status is updated by the assigned driver in the Driver Portal/);
  assert.match(apiSource, /router\.patch\("\/driver\/parcels\/:trackingId\/status"/);
  assert.match(driverSource, /if \(parcel\.status === "In Transit"\).*data-driver-status="Out for Delivery"/);
  assert.match(driverSource, /if \(parcel\.status === "Pending"\).*data-driver-status="In Transit"[^>]*>Start delivery/);
  assert.match(driverSource, /if \(parcel\.status === "In Transit"\).*data-driver-status="Out for Delivery"[^>]*>Mark Out for Delivery/);
  assert.match(driverSource, /if \(parcel\.status === "Out for Delivery"\).*data-driver-status="Delivered"/);
  assert.match(driverSource, /data-driver-failure/);
  assert.match(adminSource, /data-view-failure=/);
  assert.match(customerSource, /"In Transit": 1, "Out for Delivery": 2/);
  assert.match(customerSource, /failed\s*\?\s*\{ key: "failed"/);
  assert.match(apiSource, /count\(p\.tracking_id\) FILTER \(WHERE p\.status='In Transit'\)::int AS in_transit/);
  assert.match(apiSource, /status='In Transit'\)::int in_transit/);
});

test("new workflow enum migration is additive and does not rewrite existing parcel histories", () => {
  const migration = fs.readFileSync(path.join(root, "server/db/migrations/005_delivery_workflow.sql"), "utf8");
  assert.match(migration, /ALTER TYPE parcel_status ADD VALUE IF NOT EXISTS 'In Transit'/);
  assert.doesNotMatch(migration, /UPDATE\s+parcels|DELETE\s+FROM|TRUNCATE/i);
});

test("public tracking retains only customer-safe information about the latest failed attempt after redelivery", () => {
  const projection = api.publicTrackingProjection({
    tracking_id: "SC-QA",
    recipient: "Customer Example",
    status: "In Transit",
    failure_reason: "Customer unavailable",
    failure_customer_note: "A new attempt is being arranged.",
    failure_internal_note: "Private dispatch note",
    failed_attempt_at: "2026-12-12T08:00:00.000Z"
  }, [
    { event_type: "status", status: "Failed", occurred_at: "2026-12-12T08:00:00.000Z" },
    { event_type: "status", status: "In Transit", occurred_at: "2026-12-12T09:00:00.000Z" }
  ]);

  assert.equal(projection.status, "In Transit");
  assert.deepEqual(projection.lastFailure, {
    reason: "Customer unavailable",
    customerNote: "A new attempt is being arranged.",
    attemptedAt: "2026-12-12T08:00:00.000Z",
    isCurrent: false
  });
  assert.equal(Object.hasOwn(projection, "failure_internal_note"), false);
});
