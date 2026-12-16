const fs = require("node:fs");
const path = require("node:path");
const dotenv = require("dotenv");

const projectRoot = path.resolve(__dirname, "../..");
const qaEnvPath = path.join(projectRoot, ".env.qa");
const developmentEnvPath = path.join(projectRoot, ".env");
const EXPECTED_QA_DATABASE = "smartcourier_qa";

function databaseName(connectionString) {
  let parsed;
  try { parsed = new URL(connectionString); }
  catch { throw new Error("The QA DATABASE_URL is invalid."); }
  if (!["postgres:", "postgresql:"].includes(parsed.protocol)) {
    throw new Error("The QA DATABASE_URL must use PostgreSQL.");
  }
  return decodeURIComponent(parsed.pathname.replace(/^\//, ""));
}

function validateQaConfiguration(qaValues, developmentValues = {}) {
  if (!qaValues || typeof qaValues.DATABASE_URL !== "string" || !qaValues.DATABASE_URL.trim()) {
    throw new Error(".env.qa must define DATABASE_URL; QA commands never fall back to .env or the process environment.");
  }
  const qaName = databaseName(qaValues.DATABASE_URL);
  if (qaName !== EXPECTED_QA_DATABASE) {
    throw new Error(`QA commands require database name ${EXPECTED_QA_DATABASE}; refusing this connection.`);
  }
  if (developmentValues.DATABASE_URL) {
    const devName = databaseName(developmentValues.DATABASE_URL);
    if (devName === qaName) {
      throw new Error("The development and QA configurations resolve to the same database name.");
    }
  }
  return { databaseName: qaName, dbSsl: qaValues.DB_SSL === "true" ? "true" : "false" };
}

function loadQaEnvironment() {
  if (!fs.existsSync(qaEnvPath)) {
    throw new Error("Missing .env.qa. Configure a dedicated smartcourier_qa connection before running QA database commands.");
  }
  const qaValues = dotenv.parse(fs.readFileSync(qaEnvPath));
  const developmentValues = fs.existsSync(developmentEnvPath)
    ? dotenv.parse(fs.readFileSync(developmentEnvPath))
    : {};
  const validated = validateQaConfiguration(qaValues, developmentValues);

  // Set database variables only from .env.qa, never from inherited or development values.
  process.env.DATABASE_URL = qaValues.DATABASE_URL;
  process.env.DB_SSL = validated.dbSsl;
  return { databaseName: validated.databaseName };
}

module.exports = { EXPECTED_QA_DATABASE, databaseName, validateQaConfiguration, loadQaEnvironment };
