const mongoose = require("mongoose");

const savedJudgmentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", default: null, index: true },
    documentId: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    court: { type: String, default: "" },
    citation: { type: String, default: "" },
    sourceUrl: { type: String, default: "" },
    folderName: { type: String, default: "General Research", trim: true },
    notes: { type: String, default: "" },
    tags: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

savedJudgmentSchema.index({ userId: 1, documentId: 1 }, { unique: true });

module.exports = mongoose.model("SavedJudgment", savedJudgmentSchema);

