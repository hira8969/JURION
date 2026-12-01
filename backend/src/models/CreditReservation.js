const mongoose = require("mongoose");

const creditReservationSchema = new mongoose.Schema(
  {
    reservationId: { type: String, required: true, unique: true, index: true },
    walletId: { type: mongoose.Schema.Types.ObjectId, ref: "Wallet", required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", default: null },
    operation: { type: String, required: true },
    reservedCredits: { type: Number, required: true, min: 0 },
    settledCredits: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ["reserved", "settled", "released", "expired"],
      default: "reserved",
      index: true,
    },
    idempotencyKey: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    settledAt: { type: Date, default: null },
    releasedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CreditReservation", creditReservationSchema);

