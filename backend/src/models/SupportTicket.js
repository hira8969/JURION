const mongoose = require("mongoose");

const supportTicketSchema = new mongoose.Schema(
  {
    ticketNumber: { type: String, required: true, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", default: null },
    category: {
      type: String,
      enum: ["general", "billing", "technical", "legal_data", "institution", "account_deletion"],
      default: "general",
    },
    priority: { type: String, enum: ["low", "medium", "high", "urgent"], default: "medium" },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, trim: true, maxlength: 4000 },
    status: {
      type: String,
      enum: ["open", "in_progress", "resolved", "closed"],
      default: "open",
      index: true,
    },
    assignedAdminId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    replies: [
      {
        authorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        authorRole: { type: String, required: true },
        message: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("SupportTicket", supportTicketSchema);

