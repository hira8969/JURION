const mongoose = require("mongoose");

const walletTransactionSchema = new mongoose.Schema(
  {
    transactionId: { type: String, required: true, unique: true, index: true },
    walletId: { type: mongoose.Schema.Types.ObjectId, ref: "Wallet", required: true, index: true },
    actorUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", default: null, index: true },
    type: {
      type: String,
      enum: ["purchase", "bonus", "reserve", "settle", "release", "refund", "admin_adjustment", "expiry"],
      required: true,
      index: true,
    },
    creditsDelta: { type: Number, required: true },
    balanceAfter: { type: Number, required: true, min: 0 },
    operation: { type: String, default: "" },
    referenceType: { type: String, default: "" },
    referenceId: { type: String, default: "" },
    idempotencyKey: { type: String, required: true, unique: true, index: true },
    description: { type: String, default: "" },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

walletTransactionSchema.index({ walletId: 1, createdAt: -1 });

module.exports = mongoose.model("WalletTransaction", walletTransactionSchema);

