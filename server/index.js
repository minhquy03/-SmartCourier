require("dotenv").config();
const path = require("node:path");
const fs = require("node:fs/promises");
const express = require("express");
const helmet = require("helmet");
const pool = require("./db/pool");
const api = require("./routes/api");
const { getSessionUser } = require("./middleware/auth");
const { errorHandler } = require("./middleware/errors");
const { PARCEL_STATUSES, getMissingStatuses } = require("./lib/delivery-workflow");

const app = express();
app.disable("x-powered-by");
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "https://cdn.jsdelivr.net"],
      styleSrc: ["'self'", "https://cdn.jsdelivr.net", "https://fonts.googleapis.com", "'unsafe-inline'"],
      fontSrc: ["'self'", "https://cdn.jsdelivr.net", "https://fonts.gstatic.com", "data:"],
      imgSrc: ["'self'", "data:"],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'none'"]
    }
  }
}));
app.use(express.json({ limit: "8mb", strict: true }));

app.get("/api/health", async (req, res, next) => {
  try {
    await pool.query("SELECT 1");
    const migrationFiles = (await fs.readdir(path.join(__dirname, "db/migrations")))
      .filter((filename) => filename.endsWith(".sql"))
      .sort();
    let appliedMigrations;
    try {
      appliedMigrations = await pool.query("SELECT filename FROM schema_migrations");
    } catch (error) {
      if (error.code !== "42P01") throw error;
      return res.status(503).json({ error: {
        code: "SCHEMA_MIGRATION_REQUIRED",
        message: "The database has not been initialized with the project migrations. Apply the reviewed database migrations before using the application."
      }, data: { status: "not_ready", database: "connected", pendingMigrations: migrationFiles } });
    }
    const appliedNames = new Set(appliedMigrations.rows.map((row) => row.filename));
    const pendingMigrations = migrationFiles.filter((filename) => !appliedNames.has(filename));
    if (pendingMigrations.length) {
      return res.status(503).json({ error: {
        code: "SCHEMA_MIGRATION_REQUIRED",
        message: `The database is missing required migrations: ${pendingMigrations.join(", ")}. Apply the reviewed migrations before using the application.`
      }, data: { status: "not_ready", database: "connected", pendingMigrations } });
    }
    const statusTypes = await pool.query("SELECT unnest(enum_range(NULL::parcel_status))::text AS status");
    const missingStatuses = getMissingStatuses(statusTypes.rows.map((row) => row.status));
    if (missingStatuses.length) {
      return res.status(503).json({ error: {
        code: "SCHEMA_MIGRATION_REQUIRED",
        message: `The database is missing required delivery status values: ${missingStatuses.join(", ")}. Apply the matching database migration before using the application.`
      }, data: { status: "not_ready", database: "connected", missingStatuses } });
    }
    return res.json({ data: { status: "ok", database: "connected", migrations: "current", deliveryStatuses: PARCEL_STATUSES } });
  }
  catch (error) { next(error); }
});
app.use("/api", (req, res, next) => { res.set("Cache-Control", "no-store"); next(); }, api);

const root = path.resolve(__dirname, "..");
const publicFiles = {
  "/style.css": "style.css",
  "/admin/style.css": "style.css",
  "/dashboard.js": "dashboard.js",
  "/admin/dashboard.js": "dashboard.js",
  "/delivery-metrics.js": "delivery-metrics.js",
  "/admin/delivery-metrics.js": "delivery-metrics.js",
  "/ui.js": "ui.js",
  "/admin/ui.js": "ui.js",
  "/admin-login.css": "admin-login.css",
  "/admin-login.js": "admin-login.js",
  "/customer-tracking.css": "customer-tracking.css",
  "/customer-tracking.js": "customer-tracking.js",
  "/driver-login.css": "driver-login.css",
  "/driver-login.js": "driver-login.js",
  "/driver.css": "driver.css",
  "/driver.js": "driver.js",
  "/components-preview.html": "components-preview.html",
  "/manifest-template.csv": "manifest-template.csv"
};
for (const [url, filename] of Object.entries(publicFiles)) {
  app.get(url, (req, res, next) => res.sendFile(path.join(root, filename), (error) => error && next(error)));
}

app.get(["/", "/index.html"], (req, res) => res.redirect(302, "/admin"));
app.get("/admin/login", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  res.sendFile(path.join(root, "admin-login.html"), (error) => error && next(error));
});
app.get("/driver/login", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  res.sendFile(path.join(root, "driver-login.html"), (error) => error && next(error));
});
app.get("/driver", async (req, res, next) => {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      res.set("Cache-Control", "no-store");
      return res.redirect(302, "/driver/login");
    }
    if (user.role !== "driver") return res.status(403).type("text/plain").send("You do not have access to the Driver Portal.");
    res.set("Cache-Control", "no-store");
    return res.sendFile(path.join(root, "driver.html"), (error) => error && next(error));
  } catch (error) { next(error); }
});
app.get(["/track", "/track/:token"], (req, res, next) => {
  res.set("Cache-Control", "no-store").set("Referrer-Policy", "no-referrer");
  res.sendFile(path.join(root, "customer-tracking.html"), (error) => error && next(error));
});

const adminRoutePattern = /^\/admin(?:\/(?:dashboard|parcels|dispatcher|drivers|tracking|reports))?\/?$/;
app.get(adminRoutePattern, async (req, res, next) => {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      res.set("Cache-Control", "no-store");
      return res.redirect(302, `/admin/login?returnTo=${encodeURIComponent(req.path)}`);
    }
    if (!["admin", "dispatcher"].includes(user.role)) return res.status(403).type("text/plain").send("You do not have access to the Admin Portal.");
    res.set("Cache-Control", "no-store");
    return res.sendFile(path.join(root, "index.html"), (error) => error && next(error));
  } catch (error) { next(error); }
});
app.use((req, res) => res.status(404).json({ error: { code: "NOT_FOUND", message: "The requested resource was not found." } }));
app.use(errorHandler);

const port = Number(process.env.PORT || 3000);
const host = process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1";
const server = app.listen(port, host, () => console.log(`SmartCourier server listening on ${host}:${port}`));
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(async () => { await pool.end(); process.exit(0); }));
}
