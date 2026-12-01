const { AppError } = require("../utils/apiResponse");

function validateBody(validatorFn) {
  return (req, _res, next) => {
    const errorMessage = validatorFn(req.body || {});
    if (errorMessage) {
      return next(new AppError(errorMessage, 400, "validation_error"));
    }
    return next();
  };
}

function sanitizeNoSql(obj) {
  if (!obj || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(sanitizeNoSql);
  const clean = {};
  for (const [key, value] of Object.entries(obj)) {
    if (key.startsWith("$") || key.includes(".")) continue;
    clean[key] = sanitizeNoSql(value);
  }
  return clean;
}

function sanitizeMiddleware(req, _res, next) {
  if (req.body && typeof req.body === "object") {
    req.body = sanitizeNoSql(req.body);
  }
  if (req.query && typeof req.query === "object") {
    const sanitizedQuery = sanitizeNoSql(req.query);
    req.query = sanitizedQuery;
  }
  next();
}

module.exports = { validateBody, sanitizeMiddleware };

