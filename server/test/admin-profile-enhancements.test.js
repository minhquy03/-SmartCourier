const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
process.env.DATABASE_URL ||= "postgres://smartcourier:test@127.0.0.1:5432/smartcourier";
const api = require("../routes/api");

const migration = fs.readFileSync(path.join(__dirname, "../db/migrations/006_contact_and_driver_profiles.sql"), "utf8");
const dashboard = fs.readFileSync(path.join(__dirname, "../../dashboard.js"), "utf8");
const adminHtml = fs.readFileSync(path.join(__dirname, "../../index.html"), "utf8");
const apiSource = fs.readFileSync(path.join(__dirname, "../routes/api.js"), "utf8");

test("new parcel tracking IDs are generated in a unique and recognizable format", () => {
  const ids = Array.from({ length: 100 }, () => api.createTrackingId(new Date("2026-12-16T12:00:00Z")));
  assert.ok(ids.every(id => /^SC-20261216-[A-F0-9]{10}$/.test(id)));
  assert.equal(new Set(ids).size, ids.length);
});

test("parcel input accepts an optional customer email and rejects malformed addresses", () => {
  const parcel = api.parcelInput({ trackingId: "SC-TEST", recipient: "Sam Lee", phone: "010-1234-5678", destination: "Seoul", recipientEmail: "sam@example.com" });
  assert.equal(parcel.recipient_email, "sam@example.com");
  assert.throws(() => api.parcelInput({ trackingId: "SC-TEST", recipient: "Sam Lee", phone: "010-1234-5678", destination: "Seoul", recipientEmail: "bad-address" }), /valid recipient email/i);
});

test("manifest CSV permits generated Tracking IDs and optional email", () => {
  const [row] = api.parseCsv("recipient,phone,destination,email\nSam Lee,010-1234-5678,Seoul,sam@example.com");
  assert.equal(row.record.tracking_id, "");
  assert.equal(row.record.recipient_email, "sam@example.com");
  assert.deepEqual(row.issues, []);
});

test("manifest preview uses the same generated Tracking ID supplied for import", async () => {
  const queryClient = { query: async () => ({ rows: [] }) };
  const csv = "recipient,phone,destination\nSam Lee,010-1234-5678,Seoul";
  const preview = await api.previewManifest(csv, queryClient, { "2": "SC-QA-PREVIEW-001" });
  assert.equal(preview.rows[0].record.tracking_id, "SC-QA-PREVIEW-001");
  assert.equal(preview.validCount, 1);
  const generatedPreview = await api.previewManifest(csv, queryClient);
  assert.match(generatedPreview.rows[0].record.tracking_id, /^SC-\d{8}-[A-F0-9]{10}$/);
});

test("driver portrait accepts supported image signatures and rejects mismatches", () => {
  const pngHeader = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(api.decodeDriverPortrait({ contentType: "image/png", base64: pngHeader.toString("base64") }).content.length, 8);
  assert.throws(() => api.decodeDriverPortrait({ contentType: "image/png", base64: Buffer.from("not png").toString("base64") }), /does not match/i);
  assert.throws(() => api.decodeDriverPortrait({ contentType: "image/svg+xml", base64: "PHN2Zz4=" }), /JPEG, PNG, or WebP/i);
});

test("Admin cannot change parcel status from Parcel Management", () => {
  assert.match(dashboard, /Delivery progress is maintained by the assigned driver/);
  assert.doesNotMatch(dashboard, /class="status-update"/);
  assert.match(apiSource, /Delivery status is updated by the assigned driver in the Driver Portal/);
  assert.doesNotMatch(adminHtml, /id="parcelStatus"/);
});

test("profile migration is additive and does not rewrite existing records", () => {
  assert.match(migration, /ADD COLUMN recipient_email text/);
  assert.match(migration, /ADD COLUMN email text/);
  assert.match(migration, /ADD COLUMN address text/);
  assert.match(migration, /ADD COLUMN portrait_content bytea/);
  assert.doesNotMatch(migration, /\b(UPDATE|DELETE|TRUNCATE|DROP)\b/i);
});
