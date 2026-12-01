const CreditReservation = require("../models/CreditReservation");
const { releaseReservation } = require("../services/walletService");
const logger = require("../utils/logger");

async function releaseExpiredReservations() {
  const now = new Date();
  const expired = await CreditReservation.find({
    status: "reserved",
    expiresAt: { $lt: now },
  }).limit(100);

  let releasedCount = 0;
  for (const res of expired) {
    try {
      await releaseReservation(res.reservationId, "reservation_expired");
      releasedCount += 1;
    } catch (err) {
      logger.warn("reservation_expiry_release_failed", {
        reservationId: res.reservationId,
        error: err.message,
      });
    }
  }
  return releasedCount;
}

function startReservationCleanupJob(intervalMs = 5 * 60 * 1000) {
  const timer = setInterval(() => {
    releaseExpiredReservations().catch((err) => {
      logger.warn("reservation_cleanup_job_error", { error: err.message });
    });
  }, intervalMs);
  if (timer.unref) timer.unref();
  return timer;
}

function stopReservationCleanupJob(timer) {
  if (timer) clearInterval(timer);
}

module.exports = { releaseExpiredReservations, startReservationCleanupJob, stopReservationCleanupJob };

