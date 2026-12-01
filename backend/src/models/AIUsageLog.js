const mongoose = require("mongoose");

const aiUsageLogSchema = new mongoose.Schema(
  {
    requestId: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", default: null, index: true },
    operation: { type: String, required: true },
    provider: { type: String, required: true },
    model: { type: String, required: true },
    inputTokens: { type: Number, default: 0 },
    outputTokens: { type: Number, default: 0 },
    internalCostPaise: { type: Number, default: 0 },
    creditsCharged: { type: Number, default: 0 },
    durationMs: { type: Number, default: 0 },
    status: { type: String, enum: ["success", "failed", "sandbox"], default: "success", index: true },
    errorCode: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AIUsageLog", aiUsageLogSchema);

