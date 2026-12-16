const { spawnSync } = require("node:child_process");
const path = require("node:path");
const { loadQaEnvironment } = require("./qa-env");

try {
  const { databaseName } = loadQaEnvironment();
  console.log(`Running migrations against the verified ${databaseName} database.`);
  const result = spawnSync(process.execPath, [path.join(__dirname, "migrate.js")], {
    cwd: path.resolve(__dirname, "../.."),
    env: process.env,
    stdio: "inherit"
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} catch (error) {
  console.error(`QA migration stopped: ${error.message}`);
  process.exitCode = 1;
}
