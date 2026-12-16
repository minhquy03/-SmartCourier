const { spawnSync } = require("node:child_process");
const path = require("node:path");
const { loadQaEnvironment } = require("./qa-env");

try {
  const { databaseName } = loadQaEnvironment();
  console.log(`Running the existing automated test suite with ${databaseName} selected.`);
  const result = spawnSync(process.execPath, ["--test"], {
    cwd: path.resolve(__dirname, "../.."),
    env: process.env,
    stdio: "inherit"
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} catch (error) {
  console.error(`QA test command stopped: ${error.message}`);
  process.exitCode = 1;
}
