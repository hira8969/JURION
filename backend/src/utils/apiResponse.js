function sendSuccess(res, { statusCode = 200, message = "Success", data = null, meta = undefined } = {}) {
  const payload = {
    success: true,
    message,
    data,
    requestId: res.locals.requestId || null,
  };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
}

function sendError(res, { statusCode = 500, code = "internal_error", message = "An unexpected error occurred.", details = undefined } = {}) {
  const payload = {
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
    requestId: res.locals.requestId || null,
  };
  return res.status(statusCode).json(payload);
}

class AppError extends Error {
  constructor(message, statusCode = 400, code = "bad_request", details = undefined) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

module.exports = { sendSuccess, sendError, AppError };

