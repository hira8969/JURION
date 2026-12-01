const environment = require("../config/environment");
const { AppError } = require("../utils/apiResponse");

function assertPaymentsEnabled() {
  if (!environment.payment.enabled) {
    throw new AppError("Payments are disabled for this deployment.", 503, "payments_disabled");
  }
}

function requirePaymentsEnabled(_req, _res, next) {
  try {
    assertPaymentsEnabled();
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = { assertPaymentsEnabled, requirePaymentsEnabled };
