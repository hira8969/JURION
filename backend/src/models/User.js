const mongoose = require("mongoose");
const { ROLES } = require("../constants/roles");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.INDIVIDUAL_USER,
      index: true,
    },
    status: {
      type: String,
      enum: ["active", "suspended", "pending_verification", "deleted"],
      default: "active",
      index: true,
    },
    emailVerified: { type: Boolean, default: false },
    emailVerificationTokenHash: { type: String, select: false },
    emailVerificationExpiresAt: { type: Date, select: false },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpiresAt: { type: Date, select: false },
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", default: null, index: true },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department", default: null },
    allocatedCreditsLimit: { type: Number, default: 0, min: 0 },
    allocatedCreditsUsed: { type: Number, default: 0, min: 0 },
    phone: { type: String, trim: true, default: "" },
    barCouncilId: { type: String, trim: true, default: "" },
    universityName: { type: String, trim: true, default: "" },
    preferences: {
      emailNotifications: { type: Boolean, default: true },
      defaultCourtFilter: { type: String, default: "all" },
    },
    lastLoginAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

userSchema.index({ institutionId: 1, role: 1 });

module.exports = mongoose.model("User", userSchema);

