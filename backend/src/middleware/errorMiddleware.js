const { sendError } = require("../utils/apiResponse");
const logger = require("../utils/logger");

function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: 404,
    code: "not_found",
    message: `Route ${req.method} ${req.originalUrl} not found.`,
  });
}

function errorMiddleware(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err.name === "ValidationError") {
    const details = Object.values(err.errors || {}).map((e) => e.message);
    return sendError(res, {
      statusCode: 400,
      code: "validation_error",
      message: "Invalid request data.",
      details,
    });
  }

  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern || {});
    return sendError(res, {
      statusCode: 409,
      code: "duplicate_resource",
      message: `A record with this ${fields.join(", ") || "value"} already exists.`,
    });
  }

  if (err.name === "MulterError") {
    return sendError(res, {
      statusCode: 400,
      code: "upload_error",
      message: err.message || "File upload failed.",
    });
  }

  const statusCode = err.statusCode || 500;
  const code = err.code || "internal_error";

  const expectedUnavailable = err.name === "AppError" && statusCode === 503;
  if (expectedUnavailable) {
    logger.warn("service_unavailable", {
      requestId: res.locals.requestId,
      path: req.originalUrl,
      method: req.method,
      code,
    });
  } else if (statusCode >= 500) {
    logger.error("unhandled_server_error", {
      requestId: res.locals.requestId,
      path: req.originalUrl,
      method: req.method,
      errorName: err.name,
      message: err.message,
    });
  }

  return sendError(res, {
    statusCode,
    code,
    message: statusCode >= 500 && !expectedUnavailable ? "An internal server error occurred." : err.message,
    details: err.details,
  });
}

module.exports = { notFoundHandler, errorMiddleware };

