const mongoose = require("mongoose");

const apiUsageLogSchema = new mongoose.Schema(
  {
    requestId: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", default: null, index: true },
    provider: { type: String, default: "indian_kanoon" },
    operation: { type: String, required: true, index: true },
    endpoint: { type: String, required: true },
    httpStatus: { type: Number, default: 0 },
    attempts: { type: Number, default: 1 },
    internalCostPaise: { type: Number, default: 0 },
    creditsCharged: { type: Number, default: 0 },
    durationMs: { type: Number, default: 0 },
    status: { type: String, enum: ["success", "error", "unavailable", "rate_limited"], required: true, index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("APIUsageLog", apiUsageLogSchema);

