const paymentService = require("../services/paymentService");
const invoiceService = require("../services/invoiceService");
const { verifyWebhookSignature } = require("../integrations/payments/webhookHandler");
const { sendSuccess, AppError } = require("../utils/apiResponse");
const { assertPaymentsEnabled } = require("../services/paymentAvailability");

async function createOrder(req, res, next) {
  try {
    const result = await paymentService.createOrder({
      user: req.user,
      packageId: req.body.packageId,
      couponCode: req.body.couponCode,
    });
    return sendSuccess(res, { statusCode: 201, message: "Payment order created.", data: result });
  } catch (err) {
    return next(err);
  }
}

async function verifyPayment(req, res, next) {
  try {
    const result = await paymentService.verifyPayment({
      userId: req.user._id,
      orderId: req.body.orderId,
      providerOrderId: req.body.providerOrderId,
      providerPaymentId: req.body.providerPaymentId,
      signature: req.body.signature,
    });
    return sendSuccess(res, { message: "Payment verified and credits added.", data: result });
  } catch (err) {
    return next(err);
  }
}

async function webhook(req, res, next) {
  try {
    assertPaymentsEnabled();
    const sig = req.headers["x-razorpay-signature"] || req.headers["x-jurion-webhook-signature"] || "";
    if (typeof req.rawBody !== "string") {
      throw new AppError("Raw webhook body is unavailable for signature verification.", 400, "missing_webhook_body");
    }
    const rawBody = req.rawBody;
    if (!verifyWebhookSignature(rawBody, sig)) {
      throw new AppError("Invalid webhook signature.", 401, "invalid_webhook_signature");
    }
    const result = await paymentService.handlePaymentWebhook(req.body);
    return sendSuccess(res, { message: "Webhook processed.", data: result });
  } catch (err) {
    return next(err);
  }
}

async function getInvoices(req, res, next) {
  try {
    const invoices = await invoiceService.listUserInvoices(req.user._id);
    return sendSuccess(res, { data: { invoices } });
  } catch (err) {
    return next(err);
  }
}

async function getHistory(req, res, next) {
  try {
    const payments = await paymentService.listUserPaymentHistory(req.user._id);
    return sendSuccess(res, { data: { payments } });
  } catch (err) {
    return next(err);
  }
}

async function requestRefund(req, res, next) {
  try {
    const refund = await paymentService.requestRefund({
      userId: req.user._id,
      paymentId: req.body.paymentId,
      reason: req.body.reason,
    });
    return sendSuccess(res, { statusCode: 201, message: "Refund request submitted.", data: { refund } });
  } catch (err) {
    return next(err);
  }
}

module.exports = { createOrder, verifyPayment, webhook, getInvoices, getHistory, requestRefund };

