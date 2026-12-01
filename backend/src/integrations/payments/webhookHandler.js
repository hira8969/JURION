const environment = require("../../config/environment");
const { verifyHmacSha256 } = require("../../utils/crypto");

function verifyWebhookSignature(rawBody, signatureHeader) {
  if (environment.payment.provider === "razorpay") {
    return verifyHmacSha256(rawBody, signatureHeader, environment.payment.razorpayWebhookSecret);
  }
  if (environment.payment.provider === "sandbox" && environment.nodeEnv !== "production") {
    return Boolean(signatureHeader && signatureHeader === "sandbox_webhook_verified");
  }
  return false;
}

module.exports = { verifyWebhookSignature };

