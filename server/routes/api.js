const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");
const rateLimit = require("express-rate-limit");
const pool = require("../db/pool");
const { issueToken, requireAuth, allowRoles, SESSION_COOKIE_NAME, getSessionCookieOptions } = require("../middleware/auth");
const { HttpError, asyncRoute } = require("../middleware/errors");
const { createPublicTrackingToken, isValidPublicTrackingToken } = require("../lib/public-tracking-token");
const { PARCEL_STATUSES, canTransition, canDriverTransition } = require("../lib/delivery-workflow");

const router = express.Router();
const operationalRoles = ["admin", "dispatcher"];
const statuses = PARCEL_STATUSES;
const failureReasons = ["Customer unavailable", "Incorrect address", "Customer refused parcel", "Unable to contact customer", "Other"];

function isTrustedHistoryEvent(event) {
  return Boolean(event && event.isInferred === false && event.time && !Number.isNaN(new Date(event.time).valueOf()));
}

function getUnverifiedHistoryDescription(event) {
  const status = String(event?.status || "Unknown history event").slice(0, 300);
  const sourceTime = event?.time == null ? "unavailable" : String(event.time).slice(0, 80);
  return `Legacy history retained as unverified; original event time is not trusted. Status: ${status}. Source time: ${sourceTime}.`;
}
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: "draft-7", legacyHeaders: false, message: { error: { code: "RATE_LIMITED", message: "Too many sign-in attempts. Try again later." } } });
const publicTrackingLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 40, standardHeaders: "draft-7", legacyHeaders: false, message: { error: { code: "RATE_LIMITED", message: "Too many tracking requests. Try again later." } } });

function text(value, field, { required = true, max = 500 } = {}) {
  if (!required && (value == null || value === "")) return "";
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) {
    throw new HttpError(400, `${field} is required and must be at most ${max} characters.`);
  }
  return value.trim();
}

function parcelInput(body, partial = false) {
  const fields = {};
  const definitions = { trackingId: ["tracking_id", 100], recipient: ["recipient", 160], phone: ["phone", 40], destination: ["destination", 500] };
  for (const [key, [column, max]] of Object.entries(definitions)) {
    if (!partial || Object.hasOwn(body, key)) fields[column] = text(body[key], key, { max });
  }
  if (Object.hasOwn(body, "status")) {
    if (!statuses.includes(body.status)) throw new HttpError(400, "Status must match one of the supported delivery statuses.");
    fields.status = body.status;
  } else if (!partial) fields.status = "Pending";
  if (Object.hasOwn(body, "customerUserId")) fields.customer_user_id = body.customerUserId || null;
  if (Object.hasOwn(body, "recipientEmail")) {
    const email = text(body.recipientEmail, "recipientEmail", { required: false, max: 254 });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "Enter a valid recipient email address.");
    fields.recipient_email = email || null;
  } else if (!partial) fields.recipient_email = null;
  if (Object.hasOwn(body, "estimatedDeliveryAt")) {
    const value = body.estimatedDeliveryAt;
    if (value == null || value === "") fields.estimated_delivery_at = null;
    else if (typeof value !== "string" || value.length > 40 || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) || Number.isNaN(Date.parse(value))) {
      throw new HttpError(400, "Estimated delivery must be a valid ISO 8601 date with timezone.");
    } else fields.estimated_delivery_at = new Date(value).toISOString();
  }
  return fields;
}

function createTrackingId(date = new Date()) {
  const datePart = date.toISOString().slice(0, 10).replaceAll("-", "");
  return `SC-${datePart}-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
}

function parcelRow(row, includePublicTrackingLink = false) {
  const parcel = { id: row.tracking_id, trackingId: row.tracking_id, customer: row.recipient, recipient: row.recipient, phone: row.phone, recipientEmail: row.recipient_email || "", destination: row.destination, status: row.status, driver: row.driver_name || "Not Assigned", driverId: row.driver_id, updatedAt: row.updated_at, createdAt: row.created_at, estimatedDeliveryAt: row.estimated_delivery_at || null, deliveredAt: row.delivered_at || null, history: row.history || [], failureReason: row.failure_reason || null, failureCustomerNote: row.failure_customer_note || "", failedAttemptAt: row.failed_attempt_at || null };
  if (includePublicTrackingLink && row.public_tracking_token) parcel.publicTrackingPath = `/track/${row.public_tracking_token}`;
  return parcel;
}

function publicDestinationArea(value) {
  const parts = String(value || "").split(",").map((part) => part.trim()).filter(Boolean);
  const area = parts.at(-1) || "";
  const unstructuredAddress = /\b(street|st\.?|road|rd\.?|avenue|ave\.?|lane|apt\.?|apartment|unit|suite|floor|building|bldg\.?)\b/i;
  if (area.length > 100 || /[\r\n0-9@#]/.test(area)) return "";
  if (parts.length === 1 && unstructuredAddress.test(area)) return "";
  return area;
}

function publicTrackingProjection(parcel, events) {
  return {
    trackingReference: parcel.tracking_id,
    recipientFirstName: String(parcel.recipient || "").trim().split(/\s+/)[0] || "",
    destinationArea: publicDestinationArea(parcel.destination),
    status: parcel.status,
    events: events.map((event) => ({ label: event.event_type === "created" ? "Parcel registered" : event.status, status: event.status, occurredAt: event.occurred_at })),
    ...(parcel.status === "Failed" ? {
      failureReason: parcel.failure_reason || null,
      failureCustomerNote: String(parcel.failure_customer_note || "").slice(0, 1000),
      failedAttemptAt: parcel.failed_attempt_at || null
    } : {}),
    ...(parcel.failure_reason || parcel.failed_attempt_at ? {
      lastFailure: {
        reason: parcel.failure_reason || null,
        customerNote: String(parcel.failure_customer_note || "").slice(0, 1000),
        attemptedAt: parcel.failed_attempt_at || null,
        isCurrent: parcel.status === "Failed"
      }
    } : {})
  };
}

function inspectLocalStoragePayload(source) {
  const issues = [];
  const warnings = [];
  if (!source || !Array.isArray(source.parcels) || !Array.isArray(source.drivers)) throw new HttpError(400, "Provide localStorage arrays named parcels and drivers.");
  const ids = new Set();
  const driverIds = new Set();
  const driverNames = new Set();
  const driverPhones = new Set();
  for (const [index, driver] of source.drivers.entries()) {
    const id = String(driver?.id || "").trim();
    const name = String(driver?.name || "").trim();
    if (!id || id.length > 100 || !name || name.length > 120 || typeof driver?.phone !== "string" || driver.phone.length > 40) issues.push({ record: `driver[${index}]`, issue: "Driver ID/name and text phone must fit the supported field lengths." });
    if (driverIds.has(id)) issues.push({ record: `driver[${index}]`, issue: "Duplicate driver ID." });
    if (driverNames.has(name.toLocaleLowerCase())) issues.push({ record: `driver[${index}]`, issue: "Duplicate driver name." });
    const normalizedPhone = typeof driver?.phone === "string" ? driver.phone.replace(/[^0-9+]/g, "") : "";
    if (normalizedPhone && driverPhones.has(normalizedPhone)) issues.push({ record: `driver[${index}]`, issue: "Duplicate driver phone number." });
    driverIds.add(id); driverNames.add(name.toLocaleLowerCase());
    if (normalizedPhone) driverPhones.add(normalizedPhone);
  }
  for (const [index, parcel] of source.parcels.entries()) {
    const trackingId = String(parcel?.id || "").trim();
    if (!trackingId || trackingId.length > 100 || typeof parcel?.customer !== "string" || !parcel.customer.trim() || parcel.customer.length > 160 || typeof parcel?.phone !== "string" || !parcel.phone.trim() || parcel.phone.length > 40 || typeof parcel?.destination !== "string" || !parcel.destination.trim() || parcel.destination.length > 500) issues.push({ record: `parcel[${index}]`, issue: "Missing required parcel fields or a field exceeds its supported length." });
    if (ids.has(trackingId.toLocaleLowerCase())) issues.push({ record: `parcel[${index}]`, issue: "Duplicate tracking ID." });
    ids.add(trackingId.toLocaleLowerCase());
    if (parcel?.status && !statuses.includes(parcel.status)) issues.push({ record: trackingId, issue: `Unsupported status: ${parcel.status}` });
    if (parcel?.driver && parcel.driver !== "Not Assigned" && !source.drivers.some((item) => item?.name === parcel.driver)) issues.push({ record: trackingId, issue: `Driver '${parcel.driver}' has no matching saved profile.` });
    if (parcel?.history != null && !Array.isArray(parcel.history)) issues.push({ record: trackingId, issue: "Parcel history must be an array." });
    if (Array.isArray(parcel?.history)) parcel.history.forEach((event, eventIndex) => {
      if (!event || typeof event.status !== "string" || !event.status.trim()) issues.push({ record: `${trackingId}.history[${eventIndex}]`, issue: "History entries need a text status." });
      else if (event.time != null && Number.isNaN(new Date(event.time).valueOf())) issues.push({ record: `${trackingId}.history[${eventIndex}]`, issue: "History timestamps must be valid dates." });
      else if (!isTrustedHistoryEvent(event)) warnings.push({ record: `${trackingId}.history[${eventIndex}]`, warning: "This legacy or inferred event has no trusted timestamp provenance and will be retained as an unverified note during import." });
    });
  }
  if (source.ratings != null && !Array.isArray(source.ratings)) issues.push({ record: "ratings", issue: "Ratings must be an array." });
  const ratings = Array.isArray(source.ratings) ? source.ratings : [];
  const ratedParcels = new Set();
  const ratingIds = new Set();
  for (const [index, rating] of ratings.entries()) {
    const ratingParcelId = String(rating?.parcelId || "").toLocaleLowerCase();
    if (!ids.has(ratingParcelId)) issues.push({ record: `rating[${index}]`, issue: "Rating references a parcel not included in this import." });
    if (ratedParcels.has(ratingParcelId)) issues.push({ record: `rating[${index}]`, issue: "Only one rating per parcel can be imported." });
    ratedParcels.add(ratingParcelId);
    const ratingId = String(rating?.id || "").trim();
    if (!ratingId || ratingId.length > 100 || ratingIds.has(ratingId)) issues.push({ record: `rating[${index}]`, issue: "Rating IDs must be present, unique, and at most 100 characters." });
    ratingIds.add(ratingId);
    if (!Number.isInteger(Number(rating?.value)) || Number(rating?.value) < 1 || Number(rating?.value) > 5) issues.push({ record: `rating[${index}]`, issue: "Rating must be an integer from 1 to 5." });
    if (typeof (rating?.feedback ?? "") !== "string" || String(rating?.feedback || "").length > 2000) issues.push({ record: `rating[${index}]`, issue: "Rating feedback must be text up to 2,000 characters." });
    if (rating?.submittedAt != null && Number.isNaN(new Date(rating.submittedAt).valueOf())) issues.push({ record: `rating[${index}]`, issue: "Rating submission timestamp must be a valid date." });
    const parcel = source.parcels.find((item) => String(item?.id || "").toLocaleLowerCase() === ratingParcelId);
    if (parcel?.status !== "Delivered") issues.push({ record: `rating[${index}]`, issue: "Ratings are only valid for delivered parcels." });
  }
  return { parcelCount: source.parcels.length, driverCount: source.drivers.length, ratingCount: ratings.length, issues, warnings, unverifiedHistoryCount: warnings.length, canImport: issues.length === 0 };
}

async function addEvent(client, { parcelId, type, status = null, driverName = null, description = "", userId = null, occurredAt = new Date() }) {
  const result = await client.query(
    "INSERT INTO parcel_events(parcel_id, event_type, status, driver_name_snapshot, description, created_by, occurred_at) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id",
    [parcelId, type, status, driverName, description, userId, occurredAt]
  );
  return result.rows[0].id;
}

function simulatedNotificationType(status, created = false) {
  if (created) return "created";
  if (status === "In Transit" || status === "Out for Delivery") return "in_transit";
  if (status === "Failed") return "failed";
  if (status === "Delivered") return "delivered";
  return null;
}

async function addSimulatedNotification(client, { parcelId, eventId, eventType, recipient }) {
  if (!eventId || !eventType) return;
  const messages = {
    created: `Simulated notice: parcel ${parcelId} was registered.`,
    in_transit: `Simulated notice: parcel ${parcelId} is in transit.`,
    failed: `Simulated notice: a delivery attempt for parcel ${parcelId} was unsuccessful.`,
    delivered: `Simulated notice: parcel ${parcelId} is marked delivered.`
  };
  await client.query(`INSERT INTO simulated_notifications(parcel_id,parcel_event_id,event_type,recipient,message)
    VALUES($1,$2,$3,$4,$5) ON CONFLICT(parcel_event_id) DO NOTHING`, [parcelId, eventId, eventType, recipient, messages[eventType]]);
}

function parseCsv(textValue) {
  if (typeof textValue !== "string" || Buffer.byteLength(textValue, "utf8") > 1_000_000) throw new HttpError(400, "CSV must be text smaller than 1 MB.");
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < textValue.length; i += 1) {
    const char = textValue[i];
    if (quoted) {
      if (char === '"' && textValue[i + 1] === '"') { cell += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"' && cell === "") quoted = true;
    else if (char === ",") { row.push(cell); cell = ""; }
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && textValue[i + 1] === "\n") i += 1;
      row.push(cell); cell = "";
      if (row.some(value => value.trim())) rows.push(row);
      row = [];
    } else cell += char;
  }
  if (quoted) throw new HttpError(400, "CSV contains an unterminated quoted field.");
  row.push(cell);
  if (row.some(value => value.trim())) rows.push(row);
  if (!rows.length) throw new HttpError(400, "CSV file is empty.");
  const headers = rows.shift().map(value => value.replace(/^\uFEFF/, "").trim().toLowerCase().replace(/[\s-]+/g, "_"));
  const aliases = { trackingid: "tracking_id", recipient_name: "recipient", customer: "recipient", phone_number: "phone", email: "recipient_email", customer_email: "recipient_email" };
  const normalized = headers.map(header => aliases[header] || header);
  if (new Set(normalized).size !== normalized.length) throw new HttpError(400, "CSV contains duplicate column headers.");
  const required = ["recipient", "phone", "destination"];
  const supportedHeaders = new Set([...required, "tracking_id", "recipient_email", "status", "estimated_delivery_at"]);
  const unsupported = normalized.filter(header => !supportedHeaders.has(header));
  if (unsupported.length) throw new HttpError(400, `CSV contains unsupported column headers: ${unsupported.join(", ")}.`);
  const missing = required.filter(header => !normalized.includes(header));
  if (missing.length) throw new HttpError(400, `CSV is missing required headers: ${missing.join(", ")}.`);
  const index = Object.fromEntries(normalized.map((header, i) => [header, i]));
  const seen = new Set();
  return rows.map((cells, offset) => {
    const record = Object.fromEntries([...required, "tracking_id", "recipient_email", "status", "estimated_delivery_at"].map(key => [key, String(cells[index[key]] || "").trim()]));
    const issues = [];
    if (cells.length > normalized.length) issues.push("row contains more fields than the header row");
    for (const key of required) if (!record[key]) issues.push(`${key} is required`);
    if (record.tracking_id.length > 100) issues.push("tracking_id exceeds 100 characters");
    if (record.recipient.length > 160) issues.push("recipient exceeds 160 characters");
    if (record.phone.length > 40) issues.push("phone exceeds 40 characters");
    if (record.destination.length > 500) issues.push("destination exceeds 500 characters");
    if (record.recipient_email.length > 254 || (record.recipient_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.recipient_email))) issues.push("recipient_email must be a valid email address");
    if (record.status && !statuses.includes(record.status)) issues.push("status is not supported");
    else if (record.status && record.status !== "Pending") issues.push("new manifest parcels must start as Pending");
    if (record.estimated_delivery_at && (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(record.estimated_delivery_at) || Number.isNaN(Date.parse(record.estimated_delivery_at)))) issues.push("estimated_delivery_at must be ISO 8601 with timezone");
    const key = record.tracking_id.toLocaleLowerCase();
    if (key && seen.has(key)) issues.push("duplicate Tracking ID in CSV");
    if (key) seen.add(key);
    record.status ||= "Pending";
    return { line: offset + 2, record, issues };
  });
}

function decodeProof(input) {
  if (!input || typeof input !== "object") return null;
  const contentType = input.contentType;
  if (!["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(contentType)) throw new HttpError(400, "Proof must be a JPEG, PNG, WebP, or PDF file.");
  const maxEncodedBytes = Math.ceil((5 * 1024 * 1024) / 3) * 4;
  if (typeof input.base64 !== "string" || input.base64.length === 0 || input.base64.length > maxEncodedBytes || input.base64.length % 4 !== 0) throw new HttpError(400, "Proof file data is invalid or too large.");
  let paddingStarted = false;
  let paddingCount = 0;
  for (const character of input.base64) {
    if (character === "=") { paddingStarted = true; paddingCount += 1; if (paddingCount > 2) throw new HttpError(400, "Proof file data is invalid or too large."); }
    else if (!/[A-Za-z0-9+/]/.test(character) || paddingStarted) throw new HttpError(400, "Proof file data is invalid or too large.");
  }
  const content = Buffer.from(input.base64, "base64");
  if (content.toString("base64") !== input.base64) throw new HttpError(400, "Proof file data is invalid or too large.");
  if (!content.length || content.length > 5 * 1024 * 1024) throw new HttpError(400, "Proof file must be 5 MB or smaller.");
  const validMagic = contentType === "image/jpeg" ? content[0] === 0xff && content[1] === 0xd8 && content[2] === 0xff
    : contentType === "image/png" ? content.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
      : contentType === "image/webp" ? content.toString("ascii", 0, 4) === "RIFF" && content.toString("ascii", 8, 12) === "WEBP"
        : content.toString("ascii", 0, 5) === "%PDF-";
  if (!validMagic) throw new HttpError(400, "The uploaded file content does not match its selected file type.");
  const filename = String(input.filename || "delivery-proof").split(/[\\/]/).at(-1).replace(/[^A-Za-z0-9._ -]/g, "_").slice(0, 180) || "delivery-proof";
  return { contentType, content, filename };
}

function decodeDriverPortrait(input) {
  if (input == null) return null;
  if (!input || typeof input !== "object") throw new HttpError(400, "Choose a valid driver portrait image.");
  const contentType = input.contentType;
  if (!["image/jpeg", "image/png", "image/webp"].includes(contentType)) throw new HttpError(400, "Driver portraits must be JPEG, PNG, or WebP images.");
  if (typeof input.base64 !== "string" || !input.base64.length || input.base64.length > 2_800_000 || input.base64.length % 4 !== 0) throw new HttpError(400, "Driver portrait must be 2 MB or smaller.");
  const content = Buffer.from(input.base64, "base64");
  if (!content.length || content.length > 2 * 1024 * 1024 || content.toString("base64") !== input.base64) throw new HttpError(400, "Driver portrait must be valid and 2 MB or smaller.");
  const matchesType = contentType === "image/jpeg" ? content[0] === 0xff && content[1] === 0xd8 && content[2] === 0xff
    : contentType === "image/png" ? content.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      : content.toString("ascii", 0, 4) === "RIFF" && content.toString("ascii", 8, 12) === "WEBP";
  if (!matchesType) throw new HttpError(400, "The uploaded portrait does not match its selected file type.");
  return { contentType, content };
}

async function previewManifest(csv, client = pool, generatedTrackingIds = {}) {
  const rows = parseCsv(csv);
  const seen = new Set();
  for (const row of rows) {
    const supplied = row.record.tracking_id;
    const generated = generatedTrackingIds?.[String(row.line)];
    if (!supplied && typeof generated === "string" && generated.trim()) row.record.tracking_id = generated.trim();
    if (!row.record.tracking_id) row.record.tracking_id = createTrackingId();
    const normalized = row.record.tracking_id.toLocaleLowerCase();
    if (seen.has(normalized)) row.issues.push("Duplicate Tracking ID in this manifest");
    seen.add(normalized);
  }
  const ids = rows.map(row => row.record.tracking_id).filter(Boolean);
  const existing = ids.length ? await client.query("SELECT lower(tracking_id) tracking_id FROM parcels WHERE lower(tracking_id)=ANY($1::text[])", [ids.map(id => id.toLocaleLowerCase())]) : { rows: [] };
  const existingIds = new Set(existing.rows.map(row => row.tracking_id));
  for (const row of rows) if (row.record.tracking_id && existingIds.has(row.record.tracking_id.toLocaleLowerCase())) row.issues.push("Tracking ID already exists");
  return { rows, validCount: rows.filter(row => !row.issues.length).length, invalidCount: rows.filter(row => row.issues.length).length };
}

router.post("/auth/login", loginLimit, asyncRoute(async (req, res) => {
  const email = text(req.body.email, "email", { max: 254 }).toLowerCase();
  const password = text(req.body.password, "password", { max: 200 });
  const result = await pool.query("SELECT id, email, role, driver_id, password_hash FROM users WHERE email = $1", [email]);
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) throw new HttpError(401, "Email or password is incorrect.");
  delete user.password_hash;
  const token = issueToken(user);
  res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions(req));
  res.json({ data: { token, user } });
}));

router.post("/auth/logout", (req, res) => {
  const cookieOptions = getSessionCookieOptions(req);
  delete cookieOptions.maxAge;
  res.clearCookie(SESSION_COOKIE_NAME, cookieOptions);
  res.status(204).end();
});

router.get("/auth/me", requireAuth, (req, res) => res.json({ data: { user: req.user } }));

router.post("/auth/change-password", requireAuth, asyncRoute(async (req, res) => {
  const currentPassword = text(req.body.currentPassword, "currentPassword", { max: 200 });
  const newPassword = text(req.body.newPassword, "newPassword", { max: 200 });
  if (newPassword.length < 12) throw new HttpError(400, "New password must be at least 12 characters.");
  const result = await pool.query("SELECT password_hash FROM users WHERE id=$1", [req.user.id]);
  if (!result.rowCount || !(await bcrypt.compare(currentPassword, result.rows[0].password_hash))) throw new HttpError(401, "Current password is incorrect.");
  await pool.query("UPDATE users SET password_hash=$2 WHERE id=$1", [req.user.id, await bcrypt.hash(newPassword, 12)]);
  res.json({ data: { changed: true } });
}));

router.get("/users", requireAuth, allowRoles("admin"), asyncRoute(async (req, res) => {
  const result = await pool.query("SELECT id,email,role,driver_id,created_at FROM users ORDER BY email");
  res.json({ data: result.rows });
}));

router.post("/users", requireAuth, allowRoles("admin"), asyncRoute(async (req, res) => {
  const email = text(req.body.email, "email", { max: 254 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "Enter a valid email address.");
  const password = text(req.body.password, "password", { max: 200 });
  if (password.length < 12) throw new HttpError(400, "Password must be at least 12 characters.");
  const role = req.body.role;
  if (!["admin", "dispatcher", "driver", "customer"].includes(role)) throw new HttpError(400, "Choose a supported user role.");
  const driverId = role === "driver" ? text(req.body.driverId, "driverId", { max: 100 }) : null;
  const result = await pool.query("INSERT INTO users(email,password_hash,role,driver_id) VALUES($1,$2,$3,$4) RETURNING id,email,role,driver_id,created_at", [email, await bcrypt.hash(password, 12), role, driverId]);
  res.status(201).json({ data: result.rows[0] });
}));

router.delete("/users/:id", requireAuth, allowRoles("admin"), asyncRoute(async (req, res) => {
  if (req.params.id === req.user.id) throw new HttpError(409, "You cannot delete the account you are currently using.");
  const result = await pool.query("DELETE FROM users WHERE id=$1 RETURNING id", [req.params.id]);
  if (!result.rowCount) throw new HttpError(404, "User account not found.");
  res.status(204).end();
}));

router.get("/parcels", requireAuth, asyncRoute(async (req, res) => {
  const values = [];
  const conditions = [];
  if (req.user.role === "driver") { values.push(req.user.driver_id); conditions.push(`p.driver_id = $${values.length}`); }
  if (req.user.role === "customer") { values.push(req.user.id); conditions.push(`p.customer_user_id = $${values.length}`); }
  if (req.query.status) { if (!statuses.includes(req.query.status)) throw new HttpError(400, "Invalid delivery status."); values.push(req.query.status); conditions.push(`p.status = $${values.length}`); }
  if (req.query.search) { values.push(`%${String(req.query.search).slice(0, 100)}%`); conditions.push(`(p.tracking_id ILIKE $${values.length} OR p.recipient ILIKE $${values.length})`); }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const result = await pool.query(`SELECT p.*, d.name AS driver_name,
    COALESCE((SELECT json_agg(json_build_object(
      'status', CASE WHEN e.event_type='status' THEN e.status::text ELSE 'Parcel Registered' END,
      'time', e.occurred_at, 'isInferred', false) ORDER BY e.occurred_at,e.id)
      FROM parcel_events e WHERE e.parcel_id=p.tracking_id AND e.event_type IN ('created','status')), '[]'::json) AS history
    FROM parcels p LEFT JOIN drivers d ON d.id=p.driver_id ${where} ORDER BY p.updated_at DESC, p.tracking_id`, values);
  const maySeeTrackingLinks = operationalRoles.includes(req.user.role);
  res.json({ data: result.rows.map((row) => parcelRow(row, maySeeTrackingLinks)) });
}));

router.post("/parcels", requireAuth, allowRoles(...operationalRoles), asyncRoute(async (req, res) => {
  const input = parcelInput({ ...req.body, trackingId: createTrackingId(), status: "Pending" });
  const driverId = req.body.driverId == null || req.body.driverId === "" ? null : text(req.body.driverId, "driverId", { max: 100 });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const driver = driverId ? await client.query("SELECT id,name FROM drivers WHERE id=$1", [driverId]) : { rows: [] };
    if (driverId && !driver.rowCount) throw new HttpError(400, "Select an existing driver.");
    const created = await client.query("INSERT INTO parcels(tracking_id,recipient,phone,recipient_email,destination,status,driver_id,customer_user_id,public_tracking_token,estimated_delivery_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *", [input.tracking_id, input.recipient, input.phone, input.recipient_email || null, input.destination, input.status, driverId, input.customer_user_id || null, createPublicTrackingToken(), input.estimated_delivery_at || null]);
    const createdEventId = await addEvent(client, { parcelId: input.tracking_id, type: "created", description: "Parcel registered", userId: req.user.id });
    await addEvent(client, { parcelId: input.tracking_id, type: "status", status: "Pending", description: "Pending", userId: req.user.id });
    await addSimulatedNotification(client, { parcelId: input.tracking_id, eventId: createdEventId, eventType: "created", recipient: input.phone });
    if (driverId) await addEvent(client, { parcelId: input.tracking_id, type: "assignment", driverName: driver.rows[0].name, description: `Assigned to ${driver.rows[0].name}`, userId: req.user.id });
    await client.query("COMMIT");
    res.status(201).json({ data: parcelRow({ ...created.rows[0], driver_name: driver.rows[0]?.name || null, history: [] }, true) });
  } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); }
}));

router.patch("/parcels/:trackingId", requireAuth, allowRoles(...operationalRoles), asyncRoute(async (req, res) => {
  if (Object.hasOwn(req.body, "trackingId") || Object.hasOwn(req.body, "id")) throw new HttpError(400, "Tracking IDs cannot be changed after a parcel is created.");
  if (Object.hasOwn(req.body, "status")) throw new HttpError(403, "Delivery status is updated by the assigned driver in the Driver Portal.");
  const input = parcelInput(req.body, true);
  delete input.tracking_id;
  const changesAssignment = Object.hasOwn(req.body, "driverId");
  const nextDriverId = changesAssignment && req.body.driverId ? text(req.body.driverId, "driverId", { max: 100 }) : null;
  if (changesAssignment) input.driver_id = nextDriverId;
  const allowed = Object.keys(input);
  if (!allowed.length) throw new HttpError(400, "Provide at least one parcel field to update.");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    if (input.customer_user_id) {
      const customer = await client.query("SELECT id FROM users WHERE id=$1 AND role='customer'", [input.customer_user_id]);
      if (!customer.rowCount) throw new HttpError(400, "Link the parcel to an existing Customer account.");
    }
    if (nextDriverId && !(await client.query("SELECT id FROM drivers WHERE id=$1", [nextDriverId])).rowCount) throw new HttpError(400, "Select an existing driver.");
    const before = await client.query("SELECT driver_id FROM parcels WHERE tracking_id=$1 FOR UPDATE", [req.params.trackingId]);
    if (!before.rowCount) throw new HttpError(404, "Parcel not found.");
    const assignments = allowed.map((column, index) => `${column}=$${index + 2}`).join(", ");
    await client.query(`UPDATE parcels SET ${assignments}, updated_at=now() WHERE tracking_id=$1`, [req.params.trackingId, ...allowed.map((key) => input[key])]);
    if (changesAssignment && nextDriverId !== before.rows[0].driver_id) {
      const names = await client.query("SELECT id,name FROM drivers WHERE id=ANY($1::text[])", [[before.rows[0].driver_id, nextDriverId].filter(Boolean)]);
      const oldName = names.rows.find((driver) => driver.id === before.rows[0].driver_id)?.name || "previous driver";
      const nextName = names.rows.find((driver) => driver.id === nextDriverId)?.name;
      const description = nextName ? (before.rows[0].driver_id ? `Reassigned from ${oldName} to ${nextName}` : `Assigned to ${nextName}`) : `Assignment removed from ${oldName}`;
      await addEvent(client, { parcelId: req.params.trackingId, type: "assignment", driverName: nextName || oldName, description, userId: req.user.id });
    }
    const joined = await client.query("SELECT p.*, d.name AS driver_name FROM parcels p LEFT JOIN drivers d ON d.id=p.driver_id WHERE p.tracking_id=$1", [req.params.trackingId]);
    await client.query("COMMIT");
    res.json({ data: parcelRow(joined.rows[0], operationalRoles.includes(req.user.role)) });
  } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); }
}));

router.delete("/parcels/:trackingId", requireAuth, allowRoles("admin"), asyncRoute(async (req, res) => {
  const result = await pool.query("DELETE FROM parcels WHERE tracking_id=$1 RETURNING tracking_id", [req.params.trackingId]);
  if (!result.rowCount) throw new HttpError(404, "Parcel not found.");
  res.status(204).end();
}));

router.post("/parcels/:trackingId/failure", requireAuth, allowRoles(...operationalRoles, "driver"), asyncRoute(async (req, res) => {
  const reason = req.body.reason;
  if (!failureReasons.includes(reason)) throw new HttpError(400, "Choose a supported delivery failure reason.");
  const customerNote = text(req.body.customerNote || "", "customerNote", { required: false, max: 1000 });
  if (req.user.role === "driver" && String(req.body.internalNote || "").trim()) throw new HttpError(403, "Drivers cannot add private internal notes.");
  const internalNote = text(req.body.internalNote || "", "internalNote", { required: false, max: 2000 });
  const proof = decodeProof(req.body.proof);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await client.query("SELECT tracking_id,phone,status,driver_id FROM parcels WHERE tracking_id=$1 FOR UPDATE", [req.params.trackingId]);
    if (!current.rowCount) throw new HttpError(404, "Parcel not found.");
    if (req.user.role === "driver" && current.rows[0].driver_id !== req.user.driver_id) throw new HttpError(404, "This parcel is not assigned to your driver account.");
    if (current.rows[0].status !== "Out for Delivery") throw new HttpError(409, "A failed delivery attempt can only be recorded after the parcel is Out for Delivery.");
    const attempt = await client.query(`UPDATE parcels SET status='Failed',failure_reason=$2,
      failure_customer_note=$3,failure_internal_note=CASE WHEN $5 THEN $4 ELSE failure_internal_note END,
      failed_attempt_at=now(),updated_at=now()
      WHERE tracking_id=$1 RETURNING failed_attempt_at`, [req.params.trackingId, reason, customerNote, internalNote, req.user.role !== "driver"]);
    const eventId = await addEvent(client, { parcelId: req.params.trackingId, type: "status", status: "Failed", description: "Failed", userId: req.user.id });
    await addSimulatedNotification(client, { parcelId: req.params.trackingId, eventId, eventType: "failed", recipient: current.rows[0].phone });
    let proofId = null;
    if (proof) {
      const saved = await client.query("INSERT INTO parcel_proofs(parcel_id,filename,content_type,byte_size,content,created_by) VALUES($1,$2,$3,$4,$5,$6) RETURNING id", [req.params.trackingId, proof.filename, proof.contentType, proof.content.length, proof.content, req.user.id]);
      proofId = saved.rows[0].id;
    }
    await client.query("COMMIT");
    res.status(201).json({ data: { trackingId: req.params.trackingId, status: "Failed", reason, customerNote, failedAttemptAt: attempt.rows[0].failed_attempt_at, proofId } });
  } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); }
}));

router.post("/parcels/:trackingId/redelivery", requireAuth, allowRoles(...operationalRoles, "driver"), asyncRoute(async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await client.query("SELECT tracking_id,phone,status,driver_id FROM parcels WHERE tracking_id=$1 FOR UPDATE", [req.params.trackingId]);
    if (!current.rowCount) throw new HttpError(404, "Parcel not found.");
    if (req.user.role === "driver" && current.rows[0].driver_id !== req.user.driver_id) throw new HttpError(404, "This parcel is not assigned to your driver account.");
    if (current.rows[0].status !== "Failed") throw new HttpError(409, "Only a parcel with a recorded failed delivery can start redelivery.");
    await client.query("UPDATE parcels SET status='In Transit',updated_at=now() WHERE tracking_id=$1", [req.params.trackingId]);
    const eventId = await addEvent(client, { parcelId: req.params.trackingId, type: "status", status: "In Transit", description: "Redelivery started after failed attempt", userId: req.user.id });
    await addSimulatedNotification(client, { parcelId: req.params.trackingId, eventId, eventType: "in_transit", recipient: current.rows[0].phone });
    const joined = await client.query("SELECT p.*,d.name AS driver_name FROM parcels p LEFT JOIN drivers d ON d.id=p.driver_id WHERE p.tracking_id=$1", [req.params.trackingId]);
    await client.query("COMMIT");
    res.json({ data: parcelRow(joined.rows[0], operationalRoles.includes(req.user.role)) });
  } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); }
}));

router.get("/parcels/:trackingId/failure", requireAuth, allowRoles(...operationalRoles), asyncRoute(async (req, res) => {
  const result = await pool.query(`SELECT tracking_id,status,failure_reason,failure_customer_note,failure_internal_note,failed_attempt_at
    FROM parcels WHERE tracking_id=$1`, [req.params.trackingId]);
  if (!result.rowCount) throw new HttpError(404, "Parcel not found.");
  const proofs = await pool.query("SELECT id,filename,content_type,byte_size,created_at FROM parcel_proofs WHERE parcel_id=$1 ORDER BY created_at,id", [req.params.trackingId]);
  res.json({ data: { ...result.rows[0], proofs: proofs.rows.map(proof => ({ ...proof, url: `/api/parcels/${encodeURIComponent(req.params.trackingId)}/proofs/${proof.id}` })) } });
}));

router.get("/parcels/:trackingId/proofs/:proofId", requireAuth, allowRoles(...operationalRoles), asyncRoute(async (req, res) => {
  const result = await pool.query("SELECT filename,content_type,content FROM parcel_proofs WHERE id=$1 AND parcel_id=$2", [req.params.proofId, req.params.trackingId]);
  if (!result.rowCount) throw new HttpError(404, "Proof file not found.");
  const proof = result.rows[0];
  const response = res.set("Cache-Control", "no-store").set("X-Content-Type-Options", "nosniff").type(proof.content_type);
  if (req.query.inline === "1") response.set("Content-Disposition", `inline; filename="${proof.filename.replace(/[\r\n"\\]/g, "_")}"`);
  else response.attachment(proof.filename);
  response.send(proof.content);
}));

router.post("/manifests/preview", requireAuth, allowRoles("admin"), asyncRoute(async (req, res) => {
  res.json({ data: await previewManifest(req.body.csv) });
}));

router.post("/manifests/import", requireAuth, allowRoles("admin"), asyncRoute(async (req, res) => {
  if (req.body.confirmImport !== true) throw new HttpError(400, "Confirm the reviewed manifest before importing.");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("LOCK TABLE parcels IN EXCLUSIVE MODE");
    const preview = await previewManifest(req.body.csv, client, req.body.generatedTrackingIds || {});
    let imported = 0, skipped = 0;
    const rejected = preview.rows.filter(row => row.issues.length).map(row => ({ line: row.line, issues: row.issues }));
    for (const row of preview.rows.filter(item => !item.issues.length)) {
      const { tracking_id: id, recipient, phone, destination, status } = row.record;
      const created = await client.query(`INSERT INTO parcels(tracking_id,recipient,phone,recipient_email,destination,status,public_tracking_token,estimated_delivery_at)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING RETURNING tracking_id`, [id, recipient, phone, row.record.recipient_email || null, destination, status, createPublicTrackingToken(), row.record.estimated_delivery_at ? new Date(row.record.estimated_delivery_at).toISOString() : null]);
      if (!created.rowCount) { skipped += 1; continue; }
      const createdEventId = await addEvent(client, { parcelId: id, type: "created", description: "Manifest parcel registered", userId: req.user.id });
      await addSimulatedNotification(client, { parcelId: id, eventId: createdEventId, eventType: "created", recipient: phone });
      if (status !== "Pending") await addEvent(client, { parcelId: id, type: "note", description: `Manifest imported with current status '${status}'. No status-change timestamp was supplied.`, userId: req.user.id });
      imported += 1;
    }
    await client.query("COMMIT");
    res.status(201).json({ data: { imported, skipped, rejected, validCount: preview.validCount, invalidCount: preview.invalidCount } });
  } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); }
}));

router.get("/notifications", requireAuth, allowRoles(...operationalRoles), asyncRoute(async (req, res) => {
  const result = await pool.query(`SELECT id,parcel_id,event_type,recipient,channel,message,status,created_at
    FROM simulated_notifications ORDER BY created_at DESC,id DESC LIMIT 200`);
  res.json({ data: result.rows });
}));

router.get("/drivers", requireAuth, allowRoles("admin", "dispatcher"), asyncRoute(async (req, res) => {
  const result = await pool.query(`SELECT d.id,d.name,d.phone,d.email,d.address,(d.portrait_content IS NOT NULL) AS portrait_available,d.created_at,
    EXISTS(SELECT 1 FROM users u WHERE u.driver_id=d.id) AS account_linked,
    count(p.tracking_id)::int AS assigned_count,
    count(p.tracking_id) FILTER (WHERE p.status='In Transit')::int AS in_transit,
    count(p.tracking_id) FILTER (WHERE p.status='Out for Delivery')::int AS out_for_delivery,
    count(p.tracking_id) FILTER (WHERE p.status='Delivered')::int AS delivered,
    count(p.tracking_id) FILTER (WHERE p.status='Failed')::int AS failed
    FROM drivers d LEFT JOIN parcels p ON p.driver_id=d.id
    WHERE ($1::text IS NULL OR d.name ILIKE $1 OR d.phone ILIKE $1)
    GROUP BY d.id ORDER BY d.name`, [req.query.search ? `%${String(req.query.search).slice(0,100)}%` : null]);
  res.json({ data: result.rows });
}));

router.get("/ratings", requireAuth, allowRoles(...operationalRoles), asyncRoute(async (req, res) => {
  const result = await pool.query(`SELECT id,parcel_id,driver_id,driver_name_snapshot,value,feedback,submitted_at
    FROM ratings ORDER BY submitted_at DESC,id`);
  res.json({ data: result.rows.map((row) => ({ id: row.id, parcelId: row.parcel_id,
    driverId: row.driver_id, driverName: row.driver_name_snapshot,
    value: row.value, feedback: row.feedback, submittedAt: row.submitted_at })) });
}));

router.post("/drivers", requireAuth, allowRoles("admin"), asyncRoute(async (req, res) => {
  const id = text(req.body.id || require("crypto").randomUUID(), "id", { max: 100 });
  const name = text(req.body.name, "name", { max: 120 });
  const phone = text(req.body.phone, "phone", { max: 40 });
  const address = text(req.body.address, "address", { max: 500 });
  const email = text(req.body.email, "email", { required: false, max: 254 }) || null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "Enter a valid driver email address.");
  if (!/^(?=.*\d)[+0-9().\-\s]{7,30}$/.test(phone)) throw new HttpError(400, "Enter a driver phone number using 7–30 characters and common phone symbols.");
  const portrait = decodeDriverPortrait(req.body.portrait);
  const result = await pool.query("INSERT INTO drivers(id,name,phone,email,address,portrait_content,portrait_content_type) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id,name,phone,email,address,(portrait_content IS NOT NULL) AS portrait_available,created_at", [id, name, phone, email, address, portrait?.content || null, portrait?.contentType || null]);
  res.status(201).json({ data: result.rows[0] });
}));

router.patch("/drivers/:id", requireAuth, allowRoles("admin"), asyncRoute(async (req, res) => {
  const name = text(req.body.name, "name", { max: 120 });
  const phone = text(req.body.phone, "phone", { max: 40 });
  const address = text(req.body.address, "address", { max: 500 });
  const email = text(req.body.email, "email", { required: false, max: 254 }) || null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "Enter a valid driver email address.");
  if (!/^(?=.*\d)[+0-9().\-\s]{7,30}$/.test(phone)) throw new HttpError(400, "Enter a driver phone number using 7–30 characters and common phone symbols.");
  const portrait = decodeDriverPortrait(req.body.portrait);
  const removePortrait = req.body.removePortrait === true;
  const result = await pool.query(`UPDATE drivers SET name=$2,phone=$3,email=$4,address=$5,
    portrait_content=CASE WHEN $6 THEN NULL WHEN $7::bytea IS NOT NULL THEN $7 ELSE portrait_content END,
    portrait_content_type=CASE WHEN $6 THEN NULL WHEN $8::text IS NOT NULL THEN $8 ELSE portrait_content_type END,
    updated_at=now() WHERE id=$1 RETURNING id,name,phone,email,address,(portrait_content IS NOT NULL) AS portrait_available,updated_at`, [req.params.id, name, phone, email, address, removePortrait, portrait?.content || null, portrait?.contentType || null]);
  if (!result.rowCount) throw new HttpError(404, "Driver not found.");
  res.json({ data: result.rows[0] });
}));

router.get("/drivers/:id/portrait", requireAuth, allowRoles("admin", "dispatcher"), asyncRoute(async (req, res) => {
  const result = await pool.query("SELECT portrait_content,portrait_content_type FROM drivers WHERE id=$1", [req.params.id]);
  if (!result.rowCount || !result.rows[0].portrait_content) throw new HttpError(404, "Driver portrait not found.");
  res.set("Cache-Control", "no-store").set("X-Content-Type-Options", "nosniff").type(result.rows[0].portrait_content_type).send(result.rows[0].portrait_content);
}));

router.post("/drivers/:id/retire", requireAuth, allowRoles("admin"), asyncRoute(async (req, res) => {
  const replacementId = req.body.replacementDriverId || null;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const driverResult = await client.query("SELECT id,name FROM drivers WHERE id=$1 FOR UPDATE", [req.params.id]);
    if (!driverResult.rowCount) throw new HttpError(404, "Driver not found.");
    const driver = driverResult.rows[0];
    if ((await client.query("SELECT 1 FROM users WHERE driver_id=$1", [driver.id])).rowCount) {
      throw new HttpError(409, "This driver has a sign-in account. Remove that account before deleting the profile.");
    }
    let replacement = null;
    if (replacementId) {
      const replacementResult = await client.query("SELECT id,name FROM drivers WHERE id=$1 AND id<>$2", [replacementId, driver.id]);
      if (!replacementResult.rowCount) throw new HttpError(400, "Select another existing driver.");
      replacement = replacementResult.rows[0];
    }
    const assigned = await client.query("SELECT tracking_id FROM parcels WHERE driver_id=$1 FOR UPDATE", [driver.id]);
    for (const parcel of assigned.rows) {
      await client.query("UPDATE parcels SET driver_id=$2,updated_at=now() WHERE tracking_id=$1", [parcel.tracking_id, replacement?.id || null]);
      const description = replacement ? `Reassigned from ${driver.name} to ${replacement.name}` : `Assignment removed from ${driver.name}`;
      await addEvent(client, { parcelId: parcel.tracking_id, type: "assignment", driverName: replacement?.name || driver.name, description, userId: req.user.id });
    }
    await client.query("DELETE FROM drivers WHERE id=$1", [driver.id]);
    await client.query("COMMIT");
    res.json({ data: { deletedDriverId: driver.id, affectedParcels: assigned.rowCount, replacementDriverId: replacement?.id || null } });
  } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); }
}));

router.delete("/drivers/:id", requireAuth, allowRoles("admin"), asyncRoute(async (req, res) => {
  const linkedAccount = await pool.query("SELECT id FROM users WHERE driver_id=$1", [req.params.id]);
  if (linkedAccount.rowCount) throw new HttpError(409, "This driver has a sign-in account. Remove that account first, then delete the profile.");
  const assigned = await pool.query("SELECT count(*)::int AS count FROM parcels WHERE driver_id=$1", [req.params.id]);
  if (assigned.rows[0].count) throw new HttpError(409, "This driver still has assigned parcels. Reassign or unassign them before deleting the profile.", { assignedCount: assigned.rows[0].count });
  const result = await pool.query("DELETE FROM drivers WHERE id=$1 RETURNING id", [req.params.id]);
  if (!result.rowCount) throw new HttpError(404, "Driver not found.");
  res.status(204).end();
}));

router.get("/dispatch/overview", requireAuth, allowRoles(...operationalRoles), asyncRoute(async (req, res) => {
  const result = await pool.query(`SELECT count(*)::int total,
    count(*) FILTER(WHERE driver_id IS NULL)::int unassigned,
    count(*) FILTER(WHERE driver_id IS NOT NULL)::int assigned,
    count(*) FILTER(WHERE status='In Transit')::int in_transit,
    count(*) FILTER(WHERE status='Out for Delivery')::int out_for_delivery FROM parcels`);
  res.json({ data: result.rows[0] });
}));

router.patch("/parcels/:trackingId/assignment", requireAuth, allowRoles(...operationalRoles), asyncRoute(async (req, res) => {
  const driverId = req.body.driverId == null || req.body.driverId === "" ? null : text(req.body.driverId, "driverId", { max: 100 });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const parcel = await client.query("SELECT p.driver_id,d.name AS old_driver_name FROM parcels p LEFT JOIN drivers d ON d.id=p.driver_id WHERE p.tracking_id=$1 FOR UPDATE OF p", [req.params.trackingId]);
    if (!parcel.rowCount) throw new HttpError(404, "Parcel not found.");
    if (driverId && !(await client.query("SELECT id FROM drivers WHERE id=$1", [driverId])).rowCount) throw new HttpError(400, "Select an existing driver.");
    if (parcel.rows[0].driver_id === driverId) throw new HttpError(409, "The selected driver is already assigned to this parcel.");
    const driver = driverId ? (await client.query("SELECT name FROM drivers WHERE id=$1", [driverId])).rows[0] : null;
    await client.query("UPDATE parcels SET driver_id=$2,updated_at=now() WHERE tracking_id=$1", [req.params.trackingId, driverId]);
    const assignmentDescription = !driver
      ? `Assignment removed from ${parcel.rows[0].old_driver_name || "previous driver"}`
      : parcel.rows[0].old_driver_name
        ? `Reassigned from ${parcel.rows[0].old_driver_name} to ${driver.name}`
        : `Assigned to ${driver.name}`;
    await addEvent(client, { parcelId: req.params.trackingId, type: "assignment", driverName: driver?.name || parcel.rows[0].old_driver_name || "Not Assigned", description: assignmentDescription, userId: req.user.id });
    const updated = await client.query("SELECT p.*,d.name AS driver_name FROM parcels p LEFT JOIN drivers d ON d.id=p.driver_id WHERE p.tracking_id=$1", [req.params.trackingId]);
    await client.query("COMMIT");
    res.json({ data: parcelRow(updated.rows[0], true) });
  } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); }
}));

router.patch("/driver/parcels/:trackingId/status", requireAuth, allowRoles("driver"), asyncRoute(async (req, res) => {
  const status = req.body.status;
  if (!statuses.includes(status)) throw new HttpError(400, "Status must match one of the supported delivery statuses.");
  if (status === "Failed") throw new HttpError(400, "Ask Admin or Dispatcher to record the failed attempt and reason.");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await client.query("SELECT status,phone FROM parcels WHERE tracking_id=$1 AND driver_id=$2 FOR UPDATE", [req.params.trackingId, req.user.driver_id]);
    if (!current.rowCount) throw new HttpError(404, "This parcel is not assigned to your driver account.");
    if (current.rows[0].status === status) throw new HttpError(409, "The parcel already has this status.");
    if (!canDriverTransition(current.rows[0].status, status)) throw new HttpError(409, "This status change is not valid. Continue only to the next delivery workflow stage.");
    const deliveredAt = status === "Delivered" && current.rows[0].status !== "Delivered" ? new Date() : null;
    await client.query("UPDATE parcels SET status=$2,delivered_at=CASE WHEN $3::timestamptz IS NOT NULL THEN COALESCE(delivered_at,$3) ELSE delivered_at END,updated_at=now() WHERE tracking_id=$1", [req.params.trackingId, status, deliveredAt]);
    const eventId = await addEvent(client, { parcelId: req.params.trackingId, type: "status", status, description: status, userId: req.user.id, ...(deliveredAt ? { occurredAt: deliveredAt } : {}) });
    await addSimulatedNotification(client, { parcelId: req.params.trackingId, eventId, eventType: simulatedNotificationType(status), recipient: current.rows[0].phone });
    const result = await client.query("SELECT p.*,d.name AS driver_name FROM parcels p JOIN drivers d ON d.id=p.driver_id WHERE p.tracking_id=$1", [req.params.trackingId]);
    await client.query("COMMIT");
    res.json({ data: parcelRow(result.rows[0]) });
  } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); }
}));

router.get("/driver/history", requireAuth, allowRoles("driver"), asyncRoute(async (req, res) => {
  const result = await pool.query(`SELECT e.id,e.parcel_id,p.recipient,p.destination,e.status,e.description,e.occurred_at
    FROM parcel_events e JOIN parcels p ON p.tracking_id=e.parcel_id
    WHERE e.created_by=$1 AND e.event_type='status'
    ORDER BY e.occurred_at DESC,e.id DESC LIMIT 200`, [req.user.id]);
  res.json({ data: result.rows });
}));

router.get("/tracking/:trackingId", requireAuth, allowRoles(...operationalRoles), asyncRoute(async (req, res) => {
  const found = await pool.query(`SELECT p.tracking_id,p.recipient,p.destination,p.status,p.updated_at,d.name driver_name
    FROM parcels p LEFT JOIN drivers d ON d.id=p.driver_id WHERE lower(p.tracking_id)=lower($1)`, [req.params.trackingId]);
  if (!found.rowCount) throw new HttpError(404, "No parcel was found with that tracking ID.");
  const events = await pool.query("SELECT event_type,status,driver_name_snapshot,description,occurred_at FROM parcel_events WHERE parcel_id=$1 AND event_type IN ('status','assignment','created') ORDER BY occurred_at,id", [found.rows[0].tracking_id]);
  res.json({ data: { ...found.rows[0], events: events.rows } });
}));

router.get("/public/tracking/:token", publicTrackingLimit, asyncRoute(async (req, res) => {
  const token = req.params.token;
  if (!isValidPublicTrackingToken(token)) throw new HttpError(404, "No parcel was found for this tracking link.");
  const found = await pool.query("SELECT tracking_id,recipient,destination,status,failure_reason,failure_customer_note,failed_attempt_at FROM parcels WHERE public_tracking_token=$1", [token]);
  if (!found.rowCount) throw new HttpError(404, "No parcel was found for this tracking link.");
  const events = await pool.query("SELECT event_type,status,occurred_at FROM parcel_events WHERE parcel_id=$1 AND event_type IN ('status','created') ORDER BY occurred_at,id", [found.rows[0].tracking_id]);
  res.json({ data: publicTrackingProjection(found.rows[0], events.rows) });
}));

router.get("/customer/parcels/:trackingId/rating", requireAuth, allowRoles("customer"), asyncRoute(async (req, res) => {
  const result = await pool.query(`SELECT r.value,r.feedback,r.submitted_at
    FROM parcels p LEFT JOIN ratings r ON r.parcel_id=p.tracking_id AND r.customer_user_id=$2
    WHERE p.tracking_id=$1 AND p.customer_user_id=$2 AND p.status='Delivered'`, [req.params.trackingId, req.user.id]);
  if (!result.rowCount) throw new HttpError(404, "This delivered parcel is not linked to your customer account.");
  const row = result.rows[0];
  res.json({ data: { rating: row.value == null ? null : { value: row.value, feedback: row.feedback, submittedAt: row.submitted_at } } });
}));

router.post("/parcels/:trackingId/ratings", requireAuth, allowRoles("customer"), asyncRoute(async (req, res) => {
  const value = Number(req.body.value);
  if (!Number.isInteger(value) || value < 1 || value > 5) throw new HttpError(400, "Rating must be a whole number from 1 to 5.");
  const feedback = req.body.feedback == null ? "" : text(req.body.feedback, "feedback", { required: false, max: 2000 }) || "";
  const parcel = await pool.query("SELECT tracking_id,status,driver_id FROM parcels WHERE tracking_id=$1 AND customer_user_id=$2", [req.params.trackingId, req.user.id]);
  if (!parcel.rowCount) throw new HttpError(404, "This parcel is not linked to your customer account.");
  if (parcel.rows[0].status !== "Delivered") throw new HttpError(409, "A parcel can be rated after it is delivered.");
  const driver = parcel.rows[0].driver_id ? (await pool.query("SELECT name FROM drivers WHERE id=$1", [parcel.rows[0].driver_id])).rows[0] : null;
  const result = await pool.query("INSERT INTO ratings(id,parcel_id,driver_id,driver_name_snapshot,value,feedback,customer_user_id) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id,parcel_id,driver_id,driver_name_snapshot,value,feedback,submitted_at", [require("crypto").randomUUID(), parcel.rows[0].tracking_id, parcel.rows[0].driver_id, driver?.name || "", value, feedback, req.user.id]);
  res.status(201).json({ data: result.rows[0] });
}));

router.get("/reports/summary", requireAuth, allowRoles("admin", "dispatcher"), asyncRoute(async (req, res) => {
  const result = await pool.query(`SELECT count(*)::int total,
    count(*) FILTER(WHERE status='Pending')::int pending,
    count(*) FILTER(WHERE status='In Transit')::int in_transit,
    count(*) FILTER(WHERE status='Out for Delivery')::int out_for_delivery,
    count(*) FILTER(WHERE status='Delivered')::int delivered,
    count(*) FILTER(WHERE status='Failed')::int failed,
    count(*) FILTER(WHERE status IN ('Delivered','Failed'))::int completed FROM parcels`);
  const row = result.rows[0];
  row.successRate = row.completed ? Math.round((row.delivered / row.completed) * 10000) / 100 : null;
  res.json({ data: row });
}));

router.get("/reports/ratings", requireAuth, allowRoles("admin", "dispatcher"), asyncRoute(async (req, res) => {
  const result = await pool.query(`SELECT driver_id,driver_name_snapshot AS driver_name,
    round(avg(value)::numeric,2) AS average_rating,count(*)::int AS rating_count
    FROM ratings GROUP BY driver_id,driver_name_snapshot ORDER BY driver_name_snapshot`);
  res.json({ data: result.rows });
}));

router.post("/migrations/local-storage/preview", requireAuth, allowRoles("admin"), (req, res) => {
  res.json({ data: inspectLocalStoragePayload(req.body) });
});



router.post("/migrations/local-storage/import", requireAuth, allowRoles("admin"), asyncRoute(async (req, res) => {
  const source = req.body;
  if (req.body.backupConfirmed !== true) throw new HttpError(400, "Export and back up localStorage before confirming the import.");
  if (!source || !Array.isArray(source.parcels) || !Array.isArray(source.drivers)) throw new HttpError(400, "Provide localStorage arrays named parcels and drivers.");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("LOCK TABLE drivers, parcels, ratings IN EXCLUSIVE MODE");
    const counts = await client.query("SELECT (SELECT count(*) FROM drivers)::int drivers,(SELECT count(*) FROM parcels)::int parcels,(SELECT count(*) FROM ratings)::int ratings");
    if (counts.rows[0].drivers || counts.rows[0].parcels || counts.rows[0].ratings) throw new HttpError(409, "Import is allowed only into an empty SmartCourier database.");
    const preview = inspectLocalStoragePayload(source);
    if (!preview?.canImport) throw new HttpError(400, "The local data has validation issues. Run preview and resolve them before importing.", preview?.issues);
    for (const driver of source.drivers) await client.query("INSERT INTO drivers(id,name,phone) VALUES($1,$2,$3)", [text(String(driver.id), "driver id", { max: 100 }), text(driver.name, "driver name", { max: 120 }), text(driver.phone, "driver phone", { required: false, max: 40 })]);
    for (const parcel of source.parcels) {
      const trackingId = text(String(parcel.id), "tracking ID", { max: 100 });
      const driver = source.drivers.find((candidate) => candidate.name === parcel.driver);
      const status = parcel.status || "Pending";
      const importedAt = new Date();
      const history = Array.isArray(parcel.history) ? parcel.history : [];
      const trustedHistory = history.filter(isTrustedHistoryEvent);
      const registeredEvent = trustedHistory.find((item) => item.status === "Parcel Registered");
      const trustedTimes = trustedHistory.map((item) => new Date(item.time)).sort((a, b) => a - b);
      const createdAt = registeredEvent ? new Date(registeredEvent.time) : importedAt;
      const updatedAt = trustedTimes.at(-1) || importedAt;
      await client.query("INSERT INTO parcels(tracking_id,recipient,phone,destination,status,driver_id,created_at,updated_at,public_tracking_token) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)", [trackingId, text(parcel.customer, "recipient", { max: 160 }), text(parcel.phone, "phone", { max: 40 }), text(parcel.destination, "destination", { max: 500 }), status, driver?.id || null, createdAt, updatedAt, createPublicTrackingToken()]);
      if (registeredEvent) {
        await addEvent(client, { parcelId: trackingId, type: "created", description: "Parcel registered (timestamp provenance verified)", occurredAt: createdAt });
      } else {
        await addEvent(client, { parcelId: trackingId, type: "note", description: "Imported parcel; original registration time is unknown.", occurredAt: importedAt });
      }

      for (const item of history) {
        if (!isTrustedHistoryEvent(item)) {
          await addEvent(client, { parcelId: trackingId, type: "note", description: getUnverifiedHistoryDescription(item), occurredAt: importedAt });
          continue;
        }
        if (item.status === "Parcel Registered") continue;
        if (statuses.includes(item.status)) {
          await addEvent(client, { parcelId: trackingId, type: "status", status: item.status, description: item.status, occurredAt: new Date(item.time) });
        } else {
          const assignment = /driver (assigned|reassigned|assignment)/i.test(item.status);
          const namedDriver = source.drivers.find((candidate) => String(item.status).includes(candidate.name));
          await addEvent(client, { parcelId: trackingId, type: assignment ? "assignment" : "note", driverName: namedDriver?.name || null, description: String(item.status).slice(0, 500), occurredAt: new Date(item.time) });
        }
      }

      const chronologicalStatusHistory = trustedHistory.filter((item) => statuses.includes(item.status)).sort((a, b) => new Date(a.time) - new Date(b.time));
      if (chronologicalStatusHistory.at(-1)?.status !== status) {
        await addEvent(client, { parcelId: trackingId, type: "note", description: `Current imported status is ${status}; transition time is unverified.`, occurredAt: importedAt });
      }
      if (driver && !trustedHistory.some((item) => /driver (assigned|reassigned|assignment)/i.test(item.status) && String(item.status).includes(driver.name))) {
        await addEvent(client, { parcelId: trackingId, type: "note", driverName: driver.name, description: `Current driver assignment is ${driver.name}; assignment time is unverified.`, occurredAt: importedAt });
      }
    }
    for (const rating of source.ratings || []) {
      const parcelId = String(rating.parcelId || "");
      const driver = source.drivers.find((candidate) => candidate.id === rating.driverId || candidate.name === rating.driverName);
      await client.query("INSERT INTO ratings(id,parcel_id,driver_id,driver_name_snapshot,value,feedback,submitted_at) VALUES($1,$2,$3,$4,$5,$6,$7)", [text(String(rating.id), "rating id", { max: 100 }), parcelId, driver?.id || null, String(rating.driverName || driver?.name || ""), Number(rating.value), String(rating.feedback || "").slice(0,2000), rating.submittedAt && !Number.isNaN(new Date(rating.submittedAt).valueOf()) ? new Date(rating.submittedAt) : new Date()]);
    }
    await client.query("COMMIT");
    res.status(201).json({ data: { imported: { drivers: source.drivers.length, parcels: source.parcels.length, ratings: (source.ratings || []).length } } });
  } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); }
}));

router.inspectLocalStoragePayload = inspectLocalStoragePayload;
router.isTrustedHistoryEvent = isTrustedHistoryEvent;
router.getUnverifiedHistoryDescription = getUnverifiedHistoryDescription;
router.publicTrackingProjection = publicTrackingProjection;
router.publicDestinationArea = publicDestinationArea;
router.parseCsv = parseCsv;
router.decodeProof = decodeProof;
router.decodeDriverPortrait = decodeDriverPortrait;
router.previewManifest = previewManifest;
router.parcelInput = parcelInput;
router.createTrackingId = createTrackingId;
router.canTransition = canTransition;
router.canDriverTransition = canDriverTransition;
module.exports = router;
