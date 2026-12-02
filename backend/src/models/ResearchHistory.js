const mongoose = require("mongoose");

const researchHistorySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", default: null, index: true },
    type: {
      type: String,
      enum: ["legal_search", "judgment_view", "ai_ask", "judgment_analysis", "document_analysis", "case_comparison", "citation_research"],
      required: true,
      index: true,
    },
    query: { type: String, required: true, trim: true, maxlength: 1000 },
    filters: { type: mongoose.Schema.Types.Mixed, default: {} },
    resultCount: { type: Number, default: 0 },
    documentId: { type: String, default: "" },
    conversationId: { type: mongoose.Schema.Types.ObjectId, ref: "AIConversation", default: null },
    idempotencyKey: { type: String, default: null },
    summary: { type: String, default: "" },
    cachedData: { type: mongoose.Schema.Types.Mixed, default: null },
    creditsCharged: { type: Number, default: 0 },
    status: { type: String, enum: ["completed", "failed", "unavailable"], default: "completed" },
  },
  { timestamps: true }
);

researchHistorySchema.index({ userId: 1, createdAt: -1 });
researchHistorySchema.index(
  { userId: 1, type: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: "string" } } }
);

module.exports = mongoose.model("ResearchHistory", researchHistorySchema);

