const environment = require("./environment");

const paymentConfig = {
  provider: environment.payment.provider,
  currency: "INR",
  gstRatePercent: 18,
  invoicePrefix: "JUR-INV-",
};

module.exports = paymentConfig;

