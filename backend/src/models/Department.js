const mongoose = require("mongoose");

const departmentSchema = new mongoose.Schema(
  {
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, default: "" },
    headUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    monthlyCreditBudget: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

departmentSchema.index({ institutionId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model("Department", departmentSchema);

