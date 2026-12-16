class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function errorHandler(error, req, res, next) { // eslint-disable-line no-unused-vars
  if (res.headersSent) return next(error);
  if (error.code === "22P02" && /enum\s+parcel_status/i.test(error.message || "")) {
    return res.status(503).json({ error: {
      code: "SCHEMA_MIGRATION_REQUIRED",
      message: "The database delivery-status schema is behind the application. Apply the matching database migration, then retry."
    } });
  }
  if (error.code === "23505") {
    return res.status(409).json({ error: { code: "CONFLICT", message: "A record with that unique value already exists." } });
  }
  if (error.code === "23503") {
    return res.status(409).json({ error: { code: "REFERENCE_CONFLICT", message: "This record is still referenced by another record." } });
  }
  if (error.code === "23514" || error.code === "22P02") {
    return res.status(400).json({ error: { code: "INVALID_DATA", message: "One or more values are invalid." } });
  }
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  return res.status(status).json({
    error: {
      code: error.codeName || (status === 500 ? "INTERNAL_ERROR" : "REQUEST_ERROR"),
      message: status === 500 ? "An unexpected server error occurred." : error.message,
      ...(error.details ? { details: error.details } : {})
    }
  });
}

module.exports = { HttpError, asyncRoute, errorHandler };
