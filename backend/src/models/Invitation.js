const mongoose = require("mongoose");
const { INSTITUTION_ROLES } = require("../constants/roles");

const invitationSchema = new mongoose.Schema(
  {
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", required: true, index: true },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department", default: null },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    role: { type: String, enum: INSTITUTION_ROLES, required: true },
    allocatedCreditsLimit: { type: Number, default: 0, min: 0 },
    tokenHash: { type: String, required: true, unique: true },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["pending", "accepted", "revoked", "expired"], default: "pending", index: true },
    expiresAt: { type: Date, required: true },
    acceptedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Invitation", invitationSchema);

