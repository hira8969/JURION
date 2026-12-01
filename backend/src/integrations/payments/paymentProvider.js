const environment = require("../../config/environment");
const { verifyHmacSha256 } = require("../../utils/crypto");
const { AppError } = require("../../utils/apiResponse");
const { assertPaymentsEnabled } = require("../../services/paymentAvailability");

async function createGatewayOrder({ orderId, amountPaise, currency = "INR", notes = {} }) {
  assertPaymentsEnabled();
  if (environment.payment.provider === "razorpay") {
    if (!environment.payment.razorpayKeyId || !environment.payment.razorpayKeySecret) {
      throw new AppError("Razorpay is not configured for payments.", 503, "payment_provider_unavailable");
    }
    const auth = Buffer.from(`${environment.payment.razorpayKeyId}:${environment.payment.razorpayKeySecret}`).toString("base64");
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency,
        receipt: orderId,
        notes,
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) {
      throw new AppError("Failed to create payment gateway order.", 502, "payment_gateway_error");
    }
    const data = await response.json();
    return {
      provider: "razorpay",
      providerOrderId: data.id,
      keyId: environment.payment.razorpayKeyId,
      amountPaise: data.amount,
      currency: data.currency,
    };
  }

  if (environment.payment.provider === "sandbox") {
    return {
      provider: "sandbox",
      providerOrderId: `sandbox_order_${orderId}`,
      keyId: "sandbox_key",
      amountPaise,
      currency,
    };
  }
  throw new AppError("No payment provider is available.", 503, "payment_provider_unavailable");
}

function verifyPaymentSignature({ provider, providerOrderId, providerPaymentId, signature }) {
  if (provider === "razorpay") {
    const payload = `${providerOrderId}|${providerPaymentId}`;
    return verifyHmacSha256(payload, signature, environment.payment.razorpayKeySecret);
  }
  // In sandbox mode, require explicit sandbox signature format
  if (provider === "sandbox") {
    return environment.nodeEnv !== "production" && signature === `sandbox_sig_${providerOrderId}`;
  }
  return false;
}

module.exports = { createGatewayOrder, verifyPaymentSignature };

