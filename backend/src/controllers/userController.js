const userService = require("../services/userService");
const notificationService = require("../services/notificationService");
const { sendSuccess } = require("../utils/apiResponse");

async function getMe(req, res, next) {
  try {
    const user = await userService.getProfile(req.user._id);
    return sendSuccess(res, { data: { user } });
  } catch (err) {
    return next(err);
  }
}

async function updateMe(req, res, next) {
  try {
    const user = await userService.updateProfile(req.user._id, req.body);
    return sendSuccess(res, { message: "Profile updated.", data: { user } });
  } catch (err) {
    return next(err);
  }
}

async function getSessions(req, res, next) {
  try {
    const sessions = await userService.listSessions(req.user._id, {
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"] || "",
      familyId: req.authSessionFamilyId || "",
    });
    return sendSuccess(res, { data: { sessions } });
  } catch (err) {
    return next(err);
  }
}

async function revokeSessions(req, res, next) {
  try {
    await userService.revokeAllSessions(req.user._id);
    return sendSuccess(res, { message: "All active sessions revoked." });
  } catch (err) {
    return next(err);
  }
}

async function deleteAccount(req, res, next) {
  try {
    const result = await userService.requestAccountDeletion(req.user._id);
    return sendSuccess(res, { message: "Account deleted.", data: result });
  } catch (err) {
    return next(err);
  }
}

async function getNotifications(req, res, next) {
  try {
    const notifications = await notificationService.listUserNotifications(req.user._id);
    return sendSuccess(res, { data: { notifications } });
  } catch (err) {
    return next(err);
  }
}

async function markNotificationRead(req, res, next) {
  try {
    const notification = await notificationService.markNotificationRead(req.user._id, req.params.id);
    return sendSuccess(res, { data: { notification } });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getMe,
  updateMe,
  getSessions,
  revokeSessions,
  deleteAccount,
  getNotifications,
  markNotificationRead,
};

