const jwt = require("jsonwebtoken");
const pool = require("../db/pool");
const { HttpError, asyncRoute } = require("./errors");

const SESSION_COOKIE_NAME = "smartcourier_session";

function readCookie(req, cookieName = SESSION_COOKIE_NAME) {
  const header = req.get("cookie") || "";
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0 || part.slice(0, separator).trim() !== cookieName) continue;
    return part.slice(separator + 1).trim();
  }
  return "";
}

function getSessionCookieOptions(req) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" || Boolean(req.secure),
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 1000
  };
}

function isSameOriginRequest(req) {
  const origin = req.get("origin");
  const host = req.get("host");
  if (!origin || !host) return false;
  try {
    const parsedOrigin = new URL(origin);
    // Render terminates HTTPS before forwarding the request to Express, so
    // req.protocol can be "http" even when the browser origin is HTTPS.
    const expectedProtocol = process.env.NODE_ENV === "production" ? "https:" : `${req.protocol}:`;
    return parsedOrigin.protocol === expectedProtocol && parsedOrigin.host.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}

async function getUserForToken(token) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new HttpError(500, "JWT_SECRET must contain at least 32 characters.");
  }
  let claims;
  try {
    claims = jwt.verify(token, process.env.JWT_SECRET, { issuer: "smartcourier-local-api", audience: "smartcourier-client" });
  } catch {
    return null;
  }
  const result = await pool.query("SELECT id, email, role, driver_id FROM users WHERE id = $1", [claims.sub]);
  return result.rows[0] || null;
}

async function getSessionUser(req) {
  const token = readCookie(req);
  return token ? getUserForToken(token) : null;
}

function issueToken(user) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new HttpError(500, "JWT_SECRET must contain at least 32 characters.");
  }
  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "1h", issuer: "smartcourier-local-api", audience: "smartcourier-client" });
}

const requireAuth = asyncRoute(async (req, res, next) => {
  const authorization = req.get("authorization") || "";
  const [scheme, token] = authorization.split(" ");
  const bearerToken = scheme === "Bearer" ? token : "";
  const cookieToken = bearerToken ? "" : readCookie(req);
  const sessionToken = bearerToken || cookieToken;
  if (!sessionToken) throw new HttpError(401, "Sign in to continue.");
  if (cookieToken && !["GET", "HEAD", "OPTIONS"].includes(req.method) && !isSameOriginRequest(req)) {
    throw new HttpError(403, "This request must come from the same site.");
  }
  const user = await getUserForToken(sessionToken);
  if (!user) throw new HttpError(401, "Your session is invalid, expired, or no longer available.");
  req.user = user;
  next();
});

function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return next(new HttpError(403, "You do not have permission to perform this action."));
    next();
  };
}

module.exports = { issueToken, requireAuth, allowRoles, SESSION_COOKIE_NAME, readCookie, getSessionCookieOptions, getUserForToken, getSessionUser };
