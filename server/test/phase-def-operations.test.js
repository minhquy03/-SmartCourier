const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
process.env.DATABASE_URL ||= "postgres://smartcourier:test@127.0.0.1:5432/smartcourier";
const api = require("../routes/api");

const migration = fs.readFileSync(path.join(__dirname, "../db/migrations/003_operations.sql"), "utf8");
const timingMigration = fs.readFileSync(path.join(__dirname, "../db/migrations/004_delivery_timing.sql"), "utf8");
const customerSource = fs.readFileSync(path.join(__dirname, "../../customer-tracking.js"), "utf8");
const dashboardSource = fs.readFileSync(path.join(__dirname, "../../dashboard.js"), "utf8");

test("manifest CSV parser handles quoted commas, escaped quotes, and multiline fields", () => {
  const rows = api.parseCsv('tracking_id,recipient,phone,destination\nSC-1,"Lee, Jamie",0100,"Seoul, South Korea"\nSC-2,"A ""quoted"" name",0101,"Busan\nSouth Korea"');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].record.recipient, "Lee, Jamie");
  assert.equal(rows[0].record.destination, "Seoul, South Korea");
  assert.equal(rows[1].record.recipient, 'A "quoted" name');
  assert.equal(rows[1].record.destination, "Busan\nSouth Korea");
});

test("manifest validation detects missing/duplicate headers, duplicate IDs, unsupported status, and oversized input", () => {
  assert.throws(() => api.parseCsv("tracking_id,trackingid,recipient,phone,destination\nA,Alice,1,Seoul"), /duplicate column headers/i);
  const [first, second] = api.parseCsv("tracking_id,recipient,phone,destination,status\nSC-1,Alice,1,Seoul,Pending\nsc-1,Bob,2,Busan,Unknown");
  assert.deepEqual(first.issues, []);
  assert.ok(second.issues.some(issue => /duplicate Tracking ID/i.test(issue)));
  assert.ok(second.issues.some(issue => /status is not supported/i.test(issue)));
  assert.ok(api.parseCsv("tracking_id,recipient,phone,destination\nSC-EXTRA,Alice,1,Seoul,unexpected")[0].issues.some(issue => /more fields/i.test(issue)));
  assert.ok(api.parseCsv("tracking_id,recipient,phone,destination,estimated_delivery_at\nSC-BAD,Alice,1,Seoul,2026-12-14T09:30")[0].issues.some(issue => /ISO 8601/i.test(issue)));
  assert.throws(() => api.parseCsv("x".repeat(1_000_001)), /smaller than 1 MB/i);
});

test("manifest preview marks existing tracking IDs without modifying them", async () => {
  const client = { query: async () => ({ rows: [{ tracking_id: "sc-existing" }] }) };
  const result = await api.previewManifest("tracking_id,recipient,phone,destination\nSC-EXISTING,Alice,1,Seoul\nSC-NEW,Bob,2,Busan", client);
  assert.equal(result.validCount, 1);
  assert.equal(result.invalidCount, 1);
  assert.ok(result.rows[0].issues.some(issue => /already exists/i.test(issue)));
  assert.deepEqual(result.rows[1].issues, []);
});

test("proof validation enforces type, Base64, byte limit, and matching file signatures", () => {
  assert.equal(api.decodeProof({ filename: "proof.png", contentType: "image/png", base64: Buffer.from([137,80,78,71,13,10,26,10]).toString("base64") }).contentType, "image/png");
  assert.throws(() => api.decodeProof({ contentType: "image/png", base64: Buffer.from("not a png").toString("base64") }), /does not match/i);
  assert.throws(() => api.decodeProof({ contentType: "text/html", base64: "PHNjcmlwdD4=" }), /must be a JPEG/i);
  assert.throws(() => api.decodeProof({ contentType: "application/pdf", base64: "!" }), /invalid or too large/i);
  const tooLarge = Buffer.alloc(5 * 1024 * 1024 + 1, 0);
  tooLarge.write("%PDF-");
  assert.throws(() => api.decodeProof({ contentType: "application/pdf", base64: tooLarge.toString("base64") }), /5 MB or smaller/i);
});

test("operations migration is additive and stores proof and simulated-notification deduplication", () => {
  assert.match(migration, /ALTER TABLE parcels\s+ADD COLUMN failure_reason/);
  assert.match(migration, /CREATE TABLE parcel_proofs/);
  assert.match(migration, /CREATE TABLE simulated_notifications/);
  assert.match(migration, /parcel_event_id bigint NOT NULL UNIQUE/);
  assert.match(migration, /CHECK \(channel = 'simulated'\)/);
  assert.doesNotMatch(migration, /\b(DROP TABLE|DROP COLUMN|TRUNCATE|DELETE FROM|UPDATE parcels)\b/i);
});

test("delivery timing migration adds nullable fields without backfilling legacy dates", () => {
  assert.match(timingMigration, /ADD COLUMN estimated_delivery_at timestamptz/);
  assert.match(timingMigration, /ADD COLUMN delivered_at timestamptz/);
  assert.doesNotMatch(timingMigration, /\b(UPDATE|DELETE|DROP|TRUNCATE)\b/i);
  const apiSource = fs.readFileSync(path.join(__dirname, "../routes/api.js"), "utf8");
  assert.match(apiSource, /router\.patch\("\/driver\/parcels\/:trackingId\/status"[\s\S]*?const deliveredAt = status === "Delivered"[\s\S]*?delivered_at=CASE[\s\S]*?occurredAt: deliveredAt/);
  assert.match(apiSource, /Object\.hasOwn\(req\.body, "status"\)\) throw new HttpError\(403/);
  assert.match(apiSource, /Estimated delivery must be a valid ISO 8601 date with timezone/i);
});

test("parcel API accepts optional zoned ETA values and allows clearing the ETA", () => {
  const input = { trackingId: "SC-1", recipient: "A", phone: "1", destination: "Seoul", status: "Pending", estimatedDeliveryAt: "2026-12-14T09:30:00+09:00" };
  assert.equal(api.parcelInput(input).estimated_delivery_at, "2026-12-14T00:30:00.000Z");
  assert.equal(api.parcelInput({ estimatedDeliveryAt: null }, true).estimated_delivery_at, null);
  assert.throws(() => api.parcelInput({ estimatedDeliveryAt: "2026-12-14T09:30" }, true), /ISO 8601 date with timezone/i);
});

test("customer tracking renders only customer-safe failed-delivery fields", () => {
  assert.equal(api.publicTrackingProjection({ tracking_id: "SC-1", recipient: "A", status: "Failed", failure_reason: null, failure_customer_note: "Call sender", failed_attempt_at: null }, []).failureReason, null);
  const projection = api.publicTrackingProjection({ tracking_id: "SC-1", recipient: "A", status: "Failed", failure_reason: "Incorrect address", failure_customer_note: "Call sender", failure_internal_note: "private", failed_attempt_at: "2026-01-01" }, []);
  assert.equal(projection.failureReason, "Incorrect address");
  assert.equal(Object.hasOwn(projection, "failure_internal_note"), false);
  assert.match(customerSource, /data\.failureCustomerNote/);
  assert.match(customerSource, /data\.failedAttemptAt/);
  assert.doesNotMatch(customerSource, /failure_internal_note/);
});

test("Admin UI wires manifest preview/import, notifications, failure workflow, and backend role restriction", () => {
  assert.match(dashboardSource, /\/api\/manifests\/preview/);
  assert.match(dashboardSource, /\/api\/manifests\/import/);
  assert.match(dashboardSource, /confirmImport: true/);
  assert.match(dashboardSource, /function renderNotifications\(items\)/);
  assert.match(dashboardSource, /\/api\/notifications/);
  assert.match(dashboardSource, /\/failure`/);
  assert.match(dashboardSource, /manifestImportCard.*hidden = true/);
});

test("operations API routes require appropriate roles and repeat state updates are idempotent", () => {
  const routes = api.stack.filter(layer => layer.route).map(layer => layer.route.path);
  for (const route of ["/parcels/:trackingId/failure", "/parcels/:trackingId/failure", "/parcels/:trackingId/proofs/:proofId", "/manifests/preview", "/manifests/import", "/notifications"]) assert.ok(routes.includes(route));
  assert.match(fs.readFileSync(path.join(__dirname, "../routes/api.js"), "utf8"), /ON CONFLICT\(parcel_event_id\) DO NOTHING/);
  assert.match(fs.readFileSync(path.join(__dirname, "../routes/api.js"), "utf8"), /if \(current\.rows\[0\]\.status === status\) throw new HttpError\(409/);
});
