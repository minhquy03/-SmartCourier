const crypto = require("node:crypto");

const PUBLIC_TRACKING_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function createPublicTrackingToken() {
  return crypto.randomBytes(32).toString("base64url");
}

function isValidPublicTrackingToken(token) {
  return typeof token === "string" && PUBLIC_TRACKING_TOKEN_PATTERN.test(token);
}

module.exports = { createPublicTrackingToken, isValidPublicTrackingToken };
