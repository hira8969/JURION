const mongoose = require("mongoose");

const aiMessageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ["user", "assistant", "system"], required: true },
    content: { type: String, required: true },
    citations: [
      {
        title: String,
        documentId: String,
        sourceUrl: String,
        excerpt: String,
        verified: { type: Boolean, default: false },
      },
    ],
    uncertaintyNote: { type: String, default: "" },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const aiConversationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", default: null, index: true },
    title: { type: String, default: "New Legal Research", trim: true },
    mode: {
      type: String,
      enum: ["ask", "judgment_analysis", "document_analysis", "case_comparison", "citation_research"],
      default: "ask",
    },
    messages: [aiMessageSchema],
    totalCreditsUsed: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AIConversation", aiConversationSchema);

