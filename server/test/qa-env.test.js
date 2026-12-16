const test = require("node:test");
const assert = require("node:assert/strict");
const { databaseName, validateQaConfiguration } = require("../scripts/qa-env");

test("QA database URL parser accepts PostgreSQL and returns only the database name", () => {
  assert.equal(databaseName("postgresql://qa_user:secret@localhost:5432/smartcourier_qa"), "smartcourier_qa");
});

test("QA config rejects missing URLs instead of falling back to development settings", () => {
  assert.throws(() => validateQaConfiguration({}, { DATABASE_URL: "postgres://dev:secret@localhost/smartcourier" }), /must define DATABASE_URL/);
});

test("QA config rejects development and unexpected database names", () => {
  assert.throws(() => validateQaConfiguration({ DATABASE_URL: "postgres://qa:secret@localhost/smartcourier" }), /require database name smartcourier_qa/);
  assert.throws(() => validateQaConfiguration(
    { DATABASE_URL: "postgres://qa:secret@localhost/smartcourier_qa" },
    { DATABASE_URL: "postgres://dev:secret@localhost/smartcourier_qa" }
  ), /same database name/);
});

test("QA config accepts only the dedicated database and does not expose credentials in its result", () => {
  const result = validateQaConfiguration(
    { DATABASE_URL: "postgres://qa:secret@localhost/smartcourier_qa", DB_SSL: "true" },
    { DATABASE_URL: "postgres://dev:secret@localhost/smartcourier" }
  );
  assert.deepEqual(result, { databaseName: "smartcourier_qa", dbSsl: "true" });
  assert.equal(JSON.stringify(result).includes("secret"), false);
});
