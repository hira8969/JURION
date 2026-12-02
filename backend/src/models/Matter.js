const mongoose = require("mongoose");

const matterSchema = new mongoose.Schema(
  {
    advocateId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: "Client", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    caseNumber: { type: String, trim: true, default: "", maxlength: 80 },
    court: { type: String, trim: true, default: "", maxlength: 120 },
    status: { type: String, enum: ["active", "pending", "closed"], default: "active" },
    nextHearingAt: { type: Date, default: null },
    notes: { type: String, trim: true, default: "", maxlength: 3000 },
  },
  { timestamps: true }
);

matterSchema.index({ advocateId: 1, nextHearingAt: 1 });

module.exports = mongoose.model("Matter", matterSchema);
