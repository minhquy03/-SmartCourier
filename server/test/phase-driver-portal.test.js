const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
process.env.DATABASE_URL ||= "postgres://smartcourier:test@127.0.0.1:5432/smartcourier";
const api = require("../routes/api");

const root = path.join(__dirname, "../..");
const serverSource = fs.readFileSync(path.join(root, "server/index.js"), "utf8");
const apiSource = fs.readFileSync(path.join(root, "server/routes/api.js"), "utf8");
const workflowSource = fs.readFileSync(path.join(root, "server/lib/delivery-workflow.js"), "utf8");
const driverSource = fs.readFileSync(path.join(root, "driver.js"), "utf8");
const driverHtml = fs.readFileSync(path.join(root, "driver.html"), "utf8");
const driverLoginSource = fs.readFileSync(path.join(root, "driver-login.js"), "utf8");

test("Driver Portal page routes require an authenticated driver role", () => {
  assert.match(serverSource, /app\.get\("\/driver\/login"/);
  assert.match(serverSource, /app\.get\("\/driver", async \(req, res, next\)/);
  assert.match(serverSource, /if \(user\.role !== "driver"\).*403/);
  for (const asset of ["driver-login.css", "driver-login.js", "driver.css", "driver.js"]) assert.ok(serverSource.includes(`"/${asset}"`));
  assert.match(driverLoginSource, /payload\?\.data\?\.user\?\.role !== "driver"/);
  assert.match(driverSource, /apiRequest\("\/api\/auth\/me"\)/);
});

test("Driver parcel listing and own-history endpoints are restricted to the signed-in driver", () => {
  const paths = api.stack.filter(layer => layer.route).map(layer => layer.route.path);
  assert.ok(paths.includes("/parcels"));
  assert.ok(paths.includes("/driver/history"));
  assert.ok(apiSource.includes('if (req.user.role === "driver") { values.push(req.user.driver_id); conditions.push(`p.driver_id = $${values.length}`); }'));
  assert.match(apiSource, /router\.get\("\/driver\/history", requireAuth, allowRoles\("driver"\)[\s\S]*?WHERE e\.created_by=\$1 AND e\.event_type='status'/);
  assert.match(driverSource, /apiRequest\("\/api\/parcels"\)/);
  assert.match(driverSource, /apiRequest\("\/api\/driver\/history"\)/);
});

test("Drivers can record failures only for their assigned parcels, with protected proof retrieval", () => {
  assert.match(apiSource, /router\.post\("\/parcels\/:trackingId\/failure", requireAuth, allowRoles\(\.\.\.operationalRoles, "driver"\)/);
  assert.match(apiSource, /req\.user\.role === "driver" && current\.rows\[0\]\.driver_id !== req\.user\.driver_id/);
  assert.match(apiSource, /current\.rows\[0\]\.status !== "Out for Delivery"/);
  assert.match(apiSource, /req\.user\.role === "driver" && String\(req\.body\.internalNote \|\| ""\)\.trim\(\)/);
  assert.match(apiSource, /failure_internal_note=CASE WHEN \$5 THEN \$4 ELSE failure_internal_note END/);
  assert.match(apiSource, /router\.get\("\/parcels\/:trackingId\/proofs\/:proofId", requireAuth, allowRoles\(\.\.\.operationalRoles\)/);
  assert.doesNotMatch(driverHtml, /failureInternalNote|internal note/i);
  assert.match(driverHtml, /driverFailureReason/);
  assert.match(driverHtml, /driverCustomerNote/);
  assert.match(driverHtml, /driverProof/);
});

test("Driver status API permits only the forward delivery stages and enforces parcel ownership", () => {
  assert.match(apiSource, /router\.patch\("\/driver\/parcels\/:trackingId\/status", requireAuth, allowRoles\("driver"\)/);
  assert.match(apiSource, /WHERE tracking_id=\$1 AND driver_id=\$2 FOR UPDATE/);
  assert.match(apiSource, /canDriverTransition\(current\.rows\[0\]\.status, status\)/);
  assert.match(driverSource, /parcel\.status === "Pending"\).*data-driver-status="In Transit"/);
  assert.match(workflowSource, /Pending: \["In Transit"\]/);
  assert.match(apiSource, /router\.post\("\/parcels\/:trackingId\/redelivery"/);
  assert.match(driverSource, /\/api\/driver\/parcels\/\$\{encodeURIComponent\(statusButton\.dataset\.trackingId\)\}\/status/);
  assert.match(driverSource, /data-driver-redelivery/);
});

test("Admin Driver Management can provision a sign-in bound to an existing driver profile", () => {
  const adminSource = fs.readFileSync(path.join(root, "dashboard.js"), "utf8");
  const adminHtml = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(adminHtml, /id="driverAccountEditor"/);
  assert.match(adminHtml, /minlength="12"/);
  assert.match(adminSource, /role: "driver", driverId: driverAccountTarget\.id/);
  assert.match(adminSource, /!driver\.accountLinked/);
});
