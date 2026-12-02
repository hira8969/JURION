const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");
const User = require("../models/User");
const Session = require("../models/Session");
const Wallet = require("../models/Wallet");
const environment = require("../config/environment");
const { PUBLIC_REGISTRATION_ROLES, ROLES } = require("../constants/roles");
const { AppError } = require("../utils/apiResponse");
const { sha256, randomToken } = require("../utils/crypto");
const { recordAudit } = require("./auditService");
const mongoose = require("mongoose");

function signAccessToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      institutionId: user.institutionId ? String(user.institutionId) : null,
    },
    environment.jwt.accessSecret,
    { expiresIn: environment.jwt.accessExpiresIn }
  );
}

function signRefreshToken(user, familyId) {
  return jwt.sign(
    { sub: String(user._id), familyId, jti: uuidv4() },
    environment.jwt.refreshSecret,
    { expiresIn: environment.jwt.refreshExpiresIn }
  );
}

function sanitizeUser(user) {
  const obj = user.toObject ? user.toObject() : { ...user };
  delete obj.passwordHash;
  delete obj.emailVerificationTokenHash;
  delete obj.emailVerificationExpiresAt;
  delete obj.passwordResetTokenHash;
  delete obj.passwordResetExpiresAt;
  return obj;
}

async function createSessionTokens(user, meta = {}) {
  const familyId = uuidv4();
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user, familyId);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await Session.create({
    userId: user._id,
    refreshTokenHash: sha256(refreshToken),
    accessTokenHash: sha256(accessToken),
    familyId,
    userAgent: meta.userAgent || "",
    ipAddress: meta.ipAddress || "",
    expiresAt,
  });

  return { accessToken, refreshToken };
}

async function registerUser({ name, email, password, role, phone, barCouncilId, universityName }, meta = {}) {
  if (environment.nodeEnv === "production" && !environment.publicSignupEnabled) {
    throw new AppError("Public registration is temporarily unavailable.", 503, "registration_unavailable");
  }
  const normalizedEmail = String(email || "").toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError("An account with this email already exists.", 409, "email_exists");
  }

  const chosenRole = PUBLIC_REGISTRATION_ROLES.includes(role) ? role : ROLES.INDIVIDUAL_USER;
  const passwordHash = await bcrypt.hash(password, 12);
  const verificationToken = randomToken(24);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: chosenRole,
    status: "active",
    emailVerified: false,
    emailVerificationTokenHash: sha256(verificationToken),
    emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    phone: phone || "",
    barCouncilId: barCouncilId || "",
    universityName: universityName || "",
  });

  await Wallet.create({
    ownerType: "user",
    userId: user._id,
    availableCredits: 0,
    reservedCredits: 0,
  });

  const tokens = await createSessionTokens(user, meta);
  await recordAudit({
    actorId: user._id,
    actorRole: user.role,
    action: "auth.register",
    resourceType: "User",
    resourceId: user._id,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  return {
    user: sanitizeUser(user),
    ...tokens,
    ...(environment.nodeEnv !== "production" ? { verificationToken } : {}),
  };
}

async function loginUser({ email, password }, meta = {}) {
  const normalizedEmail = String(email || "").toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");
  if (!user || user.status === "deleted") {
    throw new AppError("Invalid email or password.", 401, "invalid_credentials");
  }
  if (user.status === "suspended") {
    throw new AppError("Your account has been suspended.", 403, "account_suspended");
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new AppError("Invalid email or password.", 401, "invalid_credentials");
  }

  user.lastLoginAt = new Date();
  await user.save();

  const tokens = await createSessionTokens(user, meta);
  await recordAudit({
    actorId: user._id,
    actorRole: user.role,
    institutionId: user.institutionId,
    action: "auth.login",
    resourceType: "User",
    resourceId: user._id,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  return { user: sanitizeUser(user), ...tokens };
}

async function refreshAccessToken(refreshToken, meta = {}) {
  if (!refreshToken) {
    throw new AppError("Refresh token is required.", 400, "missing_refresh_token");
  }

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, environment.jwt.refreshSecret);
  } catch {
    throw new AppError("Invalid or expired refresh token.", 401, "invalid_refresh_token");
  }

  const tokenHash = sha256(refreshToken);
  const session = await Session.findOne({ refreshTokenHash: tokenHash });
  if (!session) {
    throw new AppError("Session not found.", 401, "invalid_session");
  }

  if (session.revokedAt) {
    // Reuse detected: revoke entire token family
    await Session.updateMany({ familyId: session.familyId }, { revokedAt: new Date() });
    throw new AppError("Refresh token reuse detected. Please sign in again.", 401, "token_reuse_detected");
  }

  if (session.expiresAt < new Date()) {
    throw new AppError("Session expired. Please sign in again.", 401, "session_expired");
  }

  const user = await User.findById(decoded.sub);
  if (!user || user.status !== "active") {
    throw new AppError("User account is not active.", 401, "invalid_user");
  }

  const newAccessToken = signAccessToken(user);
  const newRefreshToken = signRefreshToken(user, session.familyId);
  const newHash = sha256(newRefreshToken);
  const now = new Date();
  const rotated = await Session.findOneAndUpdate(
    { _id: session._id, revokedAt: null, expiresAt: { $gt: now } },
    { $set: { revokedAt: now, replacedByHash: newHash } },
    { new: true }
  );
  if (!rotated) {
    await Session.updateMany({ familyId: session.familyId }, { $set: { revokedAt: now } });
    throw new AppError("Refresh token reuse detected. Please sign in again.", 401, "token_reuse_detected");
  }
  try {
    await Session.create({
      userId: user._id,
      refreshTokenHash: newHash,
      accessTokenHash: sha256(newAccessToken),
      familyId: session.familyId,
      userAgent: meta.userAgent || session.userAgent,
      ipAddress: meta.ipAddress || session.ipAddress,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
  } catch (error) {
    await Session.updateOne({ _id: rotated._id, replacedByHash: newHash }, { $set: { revokedAt: null, replacedByHash: null } });
    throw error;
  }

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
}

async function logoutUser(userId, refreshToken) {
  if (refreshToken) {
    await Session.updateOne({ userId, refreshTokenHash: sha256(refreshToken) }, { revokedAt: new Date() });
  } else {
    await Session.updateMany({ userId, revokedAt: null }, { revokedAt: new Date() });
  }
}

async function verifyEmail(token) {
  const user = await User.findOne({
    emailVerificationTokenHash: sha256(token),
    emailVerificationExpiresAt: { $gt: new Date() },
  });
  if (!user) {
    throw new AppError("Invalid or expired verification token.", 400, "invalid_token");
  }
  user.emailVerified = true;
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpiresAt = undefined;
  await user.save();
  return { emailVerified: true };
}

async function requestPasswordReset(email) {
  const user = await User.findOne({ email: String(email || "").toLowerCase().trim() });
  if (!user) {
    return { sent: true };
  }
  const resetToken = randomToken(24);
  user.passwordResetTokenHash = sha256(resetToken);
  user.passwordResetExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();
  return {
    sent: true,
    ...(environment.nodeEnv !== "production" ? { resetToken } : {}),
  };
}

async function resetPassword(token, newPassword) {
  const user = await User.findOne({
    passwordResetTokenHash: sha256(token),
    passwordResetExpiresAt: { $gt: new Date() },
  }).select("+passwordHash");

  if (!user) {
    throw new AppError("Invalid or expired password reset token.", 400, "invalid_token");
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpiresAt = undefined;
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await user.save({ session });
      await Session.updateMany({ userId: user._id, revokedAt: null }, { revokedAt: new Date() }, { session });
    });
  } finally {
    await session.endSession();
  }
  return { reset: true };
}

module.exports = {
  registerUser,
  loginUser,
  refreshAccessToken,
  logoutUser,
  verifyEmail,
  requestPasswordReset,
  resetPassword,
  sanitizeUser,
};

