const mongoose = require("mongoose");

const creditTariffSchema = new mongoose.Schema(
  {
    operation: { type: String, required: true, unique: true, trim: true, index: true },
    label: { type: String, required: true, trim: true },
    credits: { type: Number, required: true, min: 0 },
    estimatedInternalCostPaise: { type: Number, default: 0, min: 0 },
    active: { type: Boolean, default: true },
    effectiveFrom: { type: Date, default: Date.now },
    editedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CreditTariff", creditTariffSchema);

