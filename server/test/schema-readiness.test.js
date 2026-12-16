const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { PARCEL_STATUSES, getMissingStatuses } = require("../lib/delivery-workflow");
const { errorHandler } = require("../middleware/errors");

test("schema readiness reports statuses missing from a legacy PostgreSQL enum", () => {
  assert.deepEqual(getMissingStatuses(["Pending", "Out for Delivery", "Delivered", "Failed"]), ["In Transit"]);
  assert.deepEqual(getMissingStatuses(PARCEL_STATUSES), []);
  assert.deepEqual(getMissingStatuses(null), PARCEL_STATUSES);
});

test("database health endpoint checks status enum readiness without applying migrations", () => {
  const source = fs.readFileSync(path.join(__dirname, "../index.js"), "utf8");
  assert.match(source, /readdir\(path\.join\(__dirname, "db\/migrations"\)\)/);
  assert.match(source, /SELECT filename FROM schema_migrations/);
  assert.match(source, /const pendingMigrations = migrationFiles\.filter/);
  assert.match(source, /SELECT unnest\(enum_range\(NULL::parcel_status\)\)::text AS status/);
  assert.match(source, /SCHEMA_MIGRATION_REQUIRED/);
  assert.match(source, /res\.status\(503\)/);
  assert.doesNotMatch(source, /client\.query\(.*ALTER TYPE|client\.query\(.*COMMIT/);
});

test("enum mismatch returns an actionable migration error without exposing SQL details", () => {
  let statusCode;
  let responseBody;
  const response = {
    headersSent: false,
    status(code) { statusCode = code; return this; },
    json(body) { responseBody = body; return this; }
  };
  errorHandler({ code: "22P02", message: 'invalid input value for enum parcel_status: "In Transit"' }, {}, response, () => {});

  assert.equal(statusCode, 503);
  assert.equal(responseBody.error.code, "SCHEMA_MIGRATION_REQUIRED");
  assert.match(responseBody.error.message, /database delivery-status schema is behind/i);
  assert.doesNotMatch(JSON.stringify(responseBody), /22P02|invalid input value/i);
});

test("other invalid text input remains a normal validation error", () => {
  let statusCode;
  const response = {
    headersSent: false,
    status(code) { statusCode = code; return this; },
    json() { return this; }
  };
  errorHandler({ code: "22P02", message: 'invalid input syntax for type uuid: "not-a-uuid"' }, {}, response, () => {});
  assert.equal(statusCode, 400);
});
