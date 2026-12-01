const mongoose = require("mongoose");

const walletSchema = new mongoose.Schema(
  {
    ownerType: { type: String, enum: ["user", "institution"], required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", default: null },
    availableCredits: { type: Number, default: 0, min: 0 },
    reservedCredits: { type: Number, default: 0, min: 0 },
    bonusCredits: { type: Number, default: 0, min: 0 },
    lifetimePurchasedCredits: { type: Number, default: 0, min: 0 },
    lifetimeConsumedCredits: { type: Number, default: 0, min: 0 },
    expiresAt: { type: Date, default: null },
    status: { type: String, enum: ["active", "frozen"], default: "active" },
  },
  { timestamps: true }
);

walletSchema.index(
  { userId: 1 },
  { unique: true, partialFilterExpression: { ownerType: "user", userId: { $type: "objectId" } } }
);
walletSchema.index(
  { institutionId: 1 },
  { unique: true, partialFilterExpression: { ownerType: "institution", institutionId: { $type: "objectId" } } }
);

module.exports = mongoose.model("Wallet", walletSchema);
