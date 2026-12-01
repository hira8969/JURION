const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true, index: true },
    provider: { type: String, required: true, default: "sandbox" },
    providerOrderId: { type: String, index: true, default: "" },
    providerPaymentId: { type: String, index: true, default: "" },
    walletId: { type: mongoose.Schema.Types.ObjectId, ref: "Wallet", required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", default: null },
    packageId: { type: mongoose.Schema.Types.ObjectId, ref: "CreditPackage", required: true },
    couponCode: { type: String, default: "" },
    subtotalPaise: { type: Number, required: true, min: 0 },
    discountPaise: { type: Number, default: 0, min: 0 },
    taxPaise: { type: Number, default: 0, min: 0 },
    amountPaise: { type: Number, required: true, min: 0 },
    creditsToGrant: { type: Number, required: true, min: 1 },
    currency: { type: String, default: "INR" },
    status: {
      type: String,
      enum: ["created", "pending", "verified", "failed", "refunded", "partially_refunded"],
      default: "created",
      index: true,
    },
    verifiedVia: { type: String, enum: ["", "verify_endpoint", "webhook", "sandbox"], default: "" },
    verifiedAt: { type: Date, default: null },
    failureReason: { type: String, default: "" },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Payment", paymentSchema);

