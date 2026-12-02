const User = require("../models/User");
const Session = require("../models/Session");
const { AppError } = require("../utils/apiResponse");
const { sanitizeUser } = require("./authService");
const { recordAudit } = require("./auditService");

async function getProfile(userId) {
  const user = await User.findById(userId).populate("institutionId", "name productType status");
  if (!user) throw new AppError("User not found.", 404, "not_found");
  return sanitizeUser(user);
}

async function updateProfile(userId, updates) {
  const allowed = ["name", "phone", "barCouncilId", "universityName", "preferences"];
  const payload = {};
  for (const key of allowed) {
    if (updates[key] !== undefined) payload[key] = updates[key];
  }
  const user = await User.findByIdAndUpdate(userId, payload, { new: true, runValidators: true });
  if (!user) throw new AppError("User not found.", 404, "not_found");
  return sanitizeUser(user);
}

async function listSessions(userId, currentSession = {}) {
  const activeSessions = await Session.find({ userId, revokedAt: null, expiresAt: { $gt: new Date() } })
    .select("familyId userAgent ipAddress createdAt updatedAt expiresAt")
    .sort({ createdAt: -1 })
    .lean();

  // Fill missing legacy metadata from the actual authenticated request, without
  // overwriting real values recorded when the session was created.
  const current = activeSessions.find((session) => session.familyId === currentSession.familyId);
  if (current) {
    const update = {};
    if (!current.ipAddress && currentSession.ipAddress) update.ipAddress = currentSession.ipAddress;
    if (!current.userAgent && currentSession.userAgent) update.userAgent = currentSession.userAgent;
    if (Object.keys(update).length) {
      await Session.updateOne({ _id: current._id, revokedAt: null }, { $set: update });
      Object.assign(current, update);
    }
  }
  return activeSessions;
}

async function revokeAllSessions(userId) {
  await Session.updateMany({ userId, revokedAt: null }, { revokedAt: new Date() });
  await recordAudit({
    actorId: userId,
    action: "auth.revoke_all_sessions",
    resourceType: "Session",
    resourceId: userId,
  });
}

async function requestAccountDeletion(userId) {
  const user = await User.findByIdAndUpdate(
    userId,
    { status: "deleted", deletedAt: new Date() },
    { new: true }
  );
  if (!user) throw new AppError("User not found.", 404, "not_found");
  await Session.updateMany({ userId, revokedAt: null }, { revokedAt: new Date() });
  await recordAudit({
    actorId: userId,
    action: "user.account_deleted",
    resourceType: "User",
    resourceId: userId,
  });
  return { deleted: true };
}

module.exports = {
  getProfile,
  updateProfile,
  listSessions,
  revokeAllSessions,
  requestAccountDeletion,
};

