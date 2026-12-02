const mongoose = require("mongoose");

const assignmentSchema = new mongoose.Schema(
  {
    advocateId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    dueAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ["assigned", "in_progress", "submitted", "revision_requested", "approved"],
      default: "assigned",
      index: true,
    },
    submission: { type: String, trim: true, default: "", maxlength: 10000 },
    feedback: { type: String, trim: true, default: "", maxlength: 5000 },
  },
  { timestamps: true }
);

assignmentSchema.index({ advocateId: 1, updatedAt: -1 });
assignmentSchema.index({ studentId: 1, updatedAt: -1 });

module.exports = mongoose.model("Assignment", assignmentSchema);
