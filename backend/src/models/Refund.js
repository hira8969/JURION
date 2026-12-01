const mongoose = require("mongoose");

const refundSchema = new mongoose.Schema(
  {
    refundNumber: { type: String, required: true, unique: true },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: "Payment", required: true, index: true },
    walletId: { type: mongoose.Schema.Types.ObjectId, ref: "Wallet", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    amountPaise: { type: Number, required: true, min: 1 },
    creditsReversed: { type: Number, default: 0, min: 0 },
    reason: { type: String, required: true, trim: true },
    providerRefundId: { type: String, default: "" },
    status: {
      type: String,
      enum: ["requested", "approved", "processed", "rejected", "failed"],
      default: "requested",
      index: true,
    },
    processedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    processedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Refund", refundSchema);

