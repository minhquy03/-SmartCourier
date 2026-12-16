const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
process.env.DATABASE_URL ||= "postgres://smartcourier:test@127.0.0.1:5432/smartcourier";
const api = require("../routes/api");

const source = fs.readFileSync(path.join(__dirname, "../../dashboard.js"), "utf8");

test("Admin SPA selects backend data mode on protected Admin routes without reading localStorage there", () => {
  assert.match(source, /const backendApiEnabled = \/\^\\\/admin/);
  assert.match(source, /if \(!backendApiEnabled\) try \{[\s\S]*?localStorage\.getItem\(PARCEL_STORAGE_KEY\)/);
  assert.match(source, /apiRequest\("\/api\/parcels"\)/);
  assert.match(source, /apiRequest\("\/api\/drivers"\)/);
  assert.match(source, /apiRequest\("\/api\/ratings"\)/);
});

test("Admin parcel UI uses generated IDs, parcel CRUD, driver assignment and returned tracking paths", () => {
  assert.match(source, /apiRequest\("\/api\/parcels", \{[\s\S]*?method: "POST"/);
  assert.match(source, /recipientEmail: email/);
  assert.doesNotMatch(source, /method: "PATCH", body: JSON\.stringify\(\{ status: newStatus \}\)/);
  assert.doesNotMatch(source, /class="status-update"/);
  assert.match(source, /\/assignment`[\s\S]*?method: "PATCH"/);
  assert.match(source, /method: "DELETE"/);
  assert.match(source, /showParcelTrackingLink\(created\.publicTrackingPath\)/);
  assert.match(source, /target="_blank" rel="noopener noreferrer" aria-label="Open customer tracking page/);
  assert.doesNotMatch(source, /navigator\.clipboard\.writeText/);
});

test("API exposes authorized ratings, event history, optional driver phone, and transactional retirement", () => {
  const routes = api.stack.filter(layer => layer.route).map(layer => layer.route.path);
  assert.ok(routes.includes("/ratings"));
  assert.ok(routes.includes("/drivers/:id/retire"));
  const apiSource = fs.readFileSync(path.join(__dirname, "../routes/api.js"), "utf8");
  assert.match(apiSource, /json_agg\(json_build_object\([\s\S]*?'isInferred',\s*false/);
  assert.match(apiSource, /router\.post\("\/drivers\/:id\/retire"[\s\S]*?BEGIN[\s\S]*?COMMIT/);
  assert.match(apiSource, /router\.get\("\/ratings", requireAuth, allowRoles\(\.\.\.operationalRoles\)/);
});
