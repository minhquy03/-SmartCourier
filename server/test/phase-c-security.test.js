const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

process.env.DATABASE_URL ||= "postgres://smartcourier:test@127.0.0.1:5432/smartcourier";

const api = require("../routes/api");
const auth = require("../middleware/auth");
const { createPublicTrackingToken, isValidPublicTrackingToken } = require("../lib/public-tracking-token");

test("public tracking tokens are high-entropy URL-safe strings and validate strictly", () => {
  const tokens = Array.from({ length: 100 }, createPublicTrackingToken);
  assert.ok(tokens.every((token) => token.length === 43 && isValidPublicTrackingToken(token)));
  assert.equal(new Set(tokens).size, tokens.length);
  assert.equal(isValidPublicTrackingToken("SC1001"), false);
  assert.equal(isValidPublicTrackingToken("x".repeat(42)), false);
  assert.equal(isValidPublicTrackingToken("x".repeat(43) + "/"), false);
});

test("browser session cookie uses HttpOnly, SameSite Strict, path-wide scope and HTTPS Secure", () => {
  const local = auth.getSessionCookieOptions({ secure: false });
  const production = auth.getSessionCookieOptions({ secure: true });
  assert.equal(local.httpOnly, true);
  assert.equal(local.sameSite, "strict");
  assert.equal(local.path, "/");
  assert.equal(local.secure, false);
  assert.equal(production.secure, true);
});

test("session cookie parser reads only the named cookie", () => {
  const request = { get: () => "theme=light; smartcourier_session=header.payload.signature; x=1" };
  assert.equal(auth.readCookie(request), "header.payload.signature");
  assert.equal(auth.readCookie({ get: () => "theme=light; other=value" }), "");
});

test("public tracking projection uses an allowlist and omits private parcel and driver fields", () => {
  const result = api.publicTrackingProjection({
    tracking_id: "SC-QA",
    recipient: "Jamie Customer",
    phone: "010-1234-5678",
    destination: "Unit 100, Seoul",
    status: "Out for Delivery",
    driver_name: "Private Driver",
    driver_id: "driver-secret",
    public_tracking_token: "secret-token"
  }, [
    { event_type: "created", status: null, description: "internal text", driver_name_snapshot: "private", occurred_at: "2026-12-01T10:00:00.000Z" },
    { event_type: "status", status: "Delivered", description: "internal text", driver_name_snapshot: "private", occurred_at: "2026-12-02T10:00:00.000Z" }
  ]);

  assert.deepEqual(Object.keys(result), ["trackingReference", "recipientFirstName", "destinationArea", "status", "events"]);
  assert.deepEqual(result, {
    trackingReference: "SC-QA",
    recipientFirstName: "Jamie",
    destinationArea: "Seoul",
    status: "Out for Delivery",
    events: [
      { label: "Parcel registered", status: null, occurredAt: "2026-12-01T10:00:00.000Z" },
      { label: "Delivered", status: "Delivered", occurredAt: "2026-12-02T10:00:00.000Z" }
    ]
  });
  assert.equal(JSON.stringify(result).includes("010-1234-5678"), false);
  assert.equal(JSON.stringify(result).includes("Private Driver"), false);
  assert.equal(JSON.stringify(result).includes("secret-token"), false);
  assert.equal(api.publicDestinationArea("71 Example Road"), "");
  assert.equal(api.publicDestinationArea("71 Example Road, Seoul"), "Seoul");
  assert.equal(api.publicDestinationArea("Busan"), "Busan");
});

test("public tracking uses the token route and the legacy ID lookup is no longer public", () => {
  const paths = api.stack.filter((layer) => layer.route).map((layer) => layer.route.path);
  assert.ok(paths.includes("/public/tracking/:token"));
  assert.ok(paths.includes("/tracking/:trackingId"));
  const legacy = api.stack.find((layer) => layer.route?.path === "/tracking/:trackingId").route;
  assert.equal(legacy.stack.length >= 3, true, "legacy ID route must include auth and role middleware");
});

test("token schema migration is additive and safe for existing parcel rows", () => {
  const migration = fs.readFileSync(path.join(__dirname, "../db/migrations/002_public_tracking_token.sql"), "utf8");
  const runner = fs.readFileSync(path.join(__dirname, "../scripts/migrate.js"), "utf8");
  const apiSource = fs.readFileSync(path.join(__dirname, "../routes/api.js"), "utf8");
  assert.match(migration, /ADD COLUMN public_tracking_token text/i);
  assert.match(migration, /CREATE UNIQUE INDEX/i);
  assert.match(migration, /WHERE public_tracking_token IS NOT NULL/i);
  assert.doesNotMatch(migration, /\bDROP\b|\bDELETE\b|\bTRUNCATE\b|UPDATE\s+parcels/i);
  assert.match(runner, /WHERE public_tracking_token IS NULL FOR UPDATE/i);
  assert.match(runner, /SET public_tracking_token=\$2 WHERE tracking_id=\$1 AND public_tracking_token IS NULL/i);
  assert.match(apiSource, /public_tracking_token\) VALUES[\s\S]{0,300}createPublicTrackingToken\(\)/);
});

test("customer tracking page does not read admin localStorage or include admin navigation", () => {
  const script = fs.readFileSync(path.join(__dirname, "../../customer-tracking.js"), "utf8");
  const html = fs.readFileSync(path.join(__dirname, "../../customer-tracking.html"), "utf8");
  assert.doesNotMatch(script, /localStorage|sessionStorage/i);
  assert.doesNotMatch(html, /sidebar|dispatcher|driver management|reports & analytics/i);
  assert.match(script, /api\/public\/tracking/);
});

test("admin page routes are server-gated by the JWT session user and role", () => {
  const server = fs.readFileSync(path.join(__dirname, "../index.js"), "utf8");
  assert.match(server, /getSessionUser\(req\)/);
  assert.match(server, /\["admin", "dispatcher"\]\.includes\(user\.role\)/);
  assert.match(server, /adminRoutePattern/);
});
