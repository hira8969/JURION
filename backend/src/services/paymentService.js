const { v4: uuidv4 } = require("uuid");
const CreditPackage = require("../models/CreditPackage");
const Coupon = require("../models/Coupon");
const Payment = require("../models/Payment");
const Refund = require("../models/Refund");
const User = require("../models/User");
const { createGatewayOrder, verifyPaymentSignature } = require("../integrations/payments/paymentProvider");
const { getOrCreateWalletForUser, creditWallet } = require("./walletService");
const { generateInvoice } = require("./invoiceService");
const { createNotification } = require("./notificationService");
const { recordAudit } = require("./auditService");
const { AppError } = require("../utils/apiResponse");
const mongoose = require("mongoose");
const { assertPaymentsEnabled } = require("./paymentAvailability");

async function createOrder({ user, packageId, couponCode = "" }) {
  assertPaymentsEnabled();
  const pkg = await CreditPackage.findOne({ _id: packageId, active: true });
  if (!pkg) {
    throw new AppError("Selected credit package is not available.", 404, "package_not_found");
  }

  let discountPaise = 0;
  let bonusFromCoupon = 0;
  let appliedCoupon = "";

  if (couponCode) {
    const coupon = await Coupon.findOne({ code: couponCode.toUpperCase().trim(), active: true });
    if (!coupon) {
      throw new AppError("Invalid coupon code.", 400, "invalid_coupon");
    }
    if (coupon.expiresAt && coupon.expiresAt < new Date()) {
      throw new AppError("Coupon has expired.", 400, "coupon_expired");
    }
    if (coupon.usedCount >= coupon.maxUses) {
      throw new AppError("Coupon usage limit reached.", 400, "coupon_exhausted");
    }
    if (pkg.pricePaise < coupon.minPurchasePaise) {
      throw new AppError("Package price does not meet coupon minimum.", 400, "coupon_min_not_met");
    }

    appliedCoupon = coupon.code;
    if (coupon.discountType === "percentage") {
      discountPaise = Math.floor((pkg.pricePaise * coupon.discountValue) / 100);
    } else if (coupon.discountType === "flat_paise") {
      discountPaise = Math.min(pkg.pricePaise - 100, coupon.discountValue);
    } else if (coupon.discountType === "bonus_credits") {
      bonusFromCoupon = coupon.discountValue;
    }
  }

  const wallet = await getOrCreateWalletForUser(user);
  const subtotalPaise = pkg.pricePaise;
  const amountPaise = Math.max(100, subtotalPaise - discountPaise);
  const creditsToGrant = pkg.credits + (pkg.bonusCredits || 0) + bonusFromCoupon;
  const orderId = `ORD-${uuidv4().slice(0, 12).toUpperCase()}`;

  const gatewayOrder = await createGatewayOrder({
    orderId,
    amountPaise,
    currency: "INR",
    notes: { userId: String(user._id), packageCode: pkg.code },
  });

  const payment = await Payment.create({
    orderId,
    provider: gatewayOrder.provider,
    providerOrderId: gatewayOrder.providerOrderId,
    walletId: wallet._id,
    userId: user._id,
    institutionId: user.institutionId || null,
    packageId: pkg._id,
    couponCode: appliedCoupon,
    subtotalPaise,
    discountPaise,
    taxPaise: 0,
    amountPaise,
    creditsToGrant,
    status: "created",
  });

  return {
    payment,
    gateway: gatewayOrder,
  };
}

async function settleVerifiedPayment(payment, { providerPaymentId, verifiedVia }) {
  if (payment.status === "verified") {
    const [user, pkg, invoice] = await Promise.all([
      User.findById(payment.userId),
      CreditPackage.findById(payment.packageId),
      require("../models/Invoice").findOne({ paymentId: payment._id }),
    ]);
    const repairedInvoice = invoice || (user ? await generateInvoice({ payment, user, pkg: pkg || { name: "Credit Pack" } }) : null);
    return { payment, invoice: repairedInvoice, alreadyVerified: true };
  }

  const user = await User.findById(payment.userId);
  const pkg = await CreditPackage.findById(payment.packageId);
  if (!user) throw new AppError("Payment account no longer exists.", 409, "payment_user_missing");
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const claim = await Payment.findOneAndUpdate(
        { _id: payment._id, status: { $in: ["created", "pending"] }, amountPaise: payment.amountPaise },
        { $set: { status: "verified", providerPaymentId, verifiedVia, verifiedAt: new Date() } },
        { new: true, session }
      );
      if (!claim) {
        const current = await Payment.findById(payment._id).session(session);
        if (current?.status === "verified") return;
        throw new AppError("Payment cannot be settled in its current state.", 409, "invalid_payment_state");
      }
      await creditWallet({
        walletId: payment.walletId,
        actorUserId: payment.userId,
        institutionId: payment.institutionId,
        type: "purchase",
        credits: payment.creditsToGrant,
        referenceType: "Payment",
        referenceId: payment.orderId,
        idempotencyKey: `payment:${payment.orderId}`,
        description: `Purchased ${pkg ? pkg.name : "Credit"} Pack (${payment.creditsToGrant} credits)`,
        session,
      });
      if (payment.couponCode) {
        const coupon = await Coupon.findOne({ code: payment.couponCode }).session(session);
        const couponUpdate = coupon
          ? await Coupon.updateOne(
              { _id: coupon._id, active: true, usedCount: { $lt: coupon.maxUses } },
              { $inc: { usedCount: 1 } },
              { session }
            )
          : { modifiedCount: 0 };
        if (couponUpdate.modifiedCount !== 1) throw new AppError("Coupon usage limit reached.", 409, "coupon_exhausted");
      }
    });
  } finally {
    await session.endSession();
  }
  payment.status = "verified";
  payment.providerPaymentId = providerPaymentId;
  payment.verifiedVia = verifiedVia;
  payment.verifiedAt = payment.verifiedAt || new Date();

  const invoice = await generateInvoice({ payment, user, pkg: pkg || { name: "Credit Pack" } });

  await createNotification({
    userId: payment.userId,
    title: "Credits Added to Wallet",
    message: `${payment.creditsToGrant} credits have been credited to your wallet (Order ${payment.orderId}).`,
    type: "billing",
    link: "/app/wallet",
  });

  await recordAudit({
    actorId: payment.userId,
    action: "payment.verified",
    resourceType: "Payment",
    resourceId: payment.orderId,
    details: { amountPaise: payment.amountPaise, credits: payment.creditsToGrant, verifiedVia },
  });

  return { payment, invoice, alreadyVerified: false };
}

async function verifyPayment({ userId, orderId, providerOrderId, providerPaymentId, signature }) {
  assertPaymentsEnabled();
  const payment = await Payment.findOne({ orderId, userId });
  if (!payment) {
    throw new AppError("Payment order not found.", 404, "payment_not_found");
  }
  if (payment.status === "verified") {
    return settleVerifiedPayment(payment, { providerPaymentId: payment.providerPaymentId, verifiedVia: payment.verifiedVia });
  }

  const valid = verifyPaymentSignature({
    provider: payment.provider,
    providerOrderId: providerOrderId || payment.providerOrderId,
    providerPaymentId,
    signature,
  });

  if (payment.providerOrderId !== (providerOrderId || payment.providerOrderId)) {
    throw new AppError("Payment order does not match the stored order.", 400, "payment_order_mismatch");
  }

  if (!valid) {
    payment.status = "failed";
    payment.failureReason = "Invalid payment signature";
    await payment.save();
    throw new AppError("Payment signature verification failed.", 400, "invalid_signature");
  }

  return settleVerifiedPayment(payment, {
    providerPaymentId,
    verifiedVia: payment.provider === "sandbox" ? "sandbox" : "verify_endpoint",
  });
}

async function handlePaymentWebhook(payload) {
  assertPaymentsEnabled();
  const event = payload?.event;
  const entity = payload?.payload?.payment?.entity;
  if (event === "payment.captured" && entity?.order_id) {
    const payment = await Payment.findOne({ providerOrderId: entity.order_id });
    if (payment) {
      if (Number(entity.amount) !== payment.amountPaise || (entity.currency && entity.currency !== payment.currency)) {
        throw new AppError("Webhook payment amount or currency does not match the order.", 400, "payment_amount_mismatch");
      }
      return settleVerifiedPayment(payment, {
        providerPaymentId: entity.id || `wh_${Date.now()}`,
        verifiedVia: "webhook",
      });
    }
  }
  return { handled: true };
}

async function listUserPaymentHistory(userId) {
  return Payment.find({ userId, status: "verified" })
    .populate("packageId", "name")
    .sort({ verifiedAt: -1, createdAt: -1 })
    .limit(100)
    .lean();
}

async function requestRefund({ userId, paymentId, reason }) {
  assertPaymentsEnabled();
  const payment = await Payment.findOne({ _id: paymentId, userId, status: "verified" });
  if (!payment) {
    throw new AppError("Verified payment record not found.", 404, "payment_not_found");
  }
  const refund = await Refund.create({
    refundNumber: `REF-${uuidv4().slice(0, 10).toUpperCase()}`,
    paymentId: payment._id,
    walletId: payment.walletId,
    userId,
    amountPaise: payment.amountPaise,
    creditsReversed: payment.creditsToGrant,
    reason,
    status: "requested",
  });
  return refund;
}

module.exports = {
  createOrder,
  verifyPayment,
  handlePaymentWebhook,
  listUserPaymentHistory,
  requestRefund,
};

