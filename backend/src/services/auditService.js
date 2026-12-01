const AuditLog = require("../models/AuditLog");
const logger = require("../utils/logger");

async function recordAudit({
  actorId = null,
  actorRole = "system",
  institutionId = null,
  action,
  resourceType,
  resourceId = "",
  ipAddress = "",
  userAgent = "",
  details = {},
}) {
  try {
    await AuditLog.create({
      actorId,
      actorRole,
      institutionId,
      action,
      resourceType,
      resourceId: String(resourceId || ""),
      ipAddress,
      userAgent,
      details,
    });
  } catch (err) {
    logger.warn("audit_log_write_failed", { action, error: err.message });
  }
}

module.exports = { recordAudit };

