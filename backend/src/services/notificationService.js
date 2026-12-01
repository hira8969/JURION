const Notification = require("../models/Notification");

async function createNotification({ userId, title, message, type = "info", link = "" }) {
  return Notification.create({ userId, title, message, type, link });
}

async function listUserNotifications(userId, limit = 30) {
  return Notification.find({ userId }).sort({ createdAt: -1 }).limit(limit).lean();
}

async function markNotificationRead(userId, notificationId) {
  return Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { read: true },
    { new: true }
  );
}

module.exports = { createNotification, listUserNotifications, markNotificationRead };

