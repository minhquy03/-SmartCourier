require("dotenv").config();
const path = require("node:path");
const express = require("express");
const helmet = require("helmet");
const pool = require("./db/pool");
const api = require("./routes/api");
const { getSessionUser } = require("./middleware/auth");
const { errorHandler } = require("./middleware/errors");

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
  try { await pool.query("SELECT 1"); res.json({ data: { status: "ok", database: "connected" } }); }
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
const server = app.listen(port, "127.0.0.1", () => console.log(`SmartCourier local server listening at http://127.0.0.1:${port}`));
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(async () => { await pool.end(); process.exit(0); }));
}
