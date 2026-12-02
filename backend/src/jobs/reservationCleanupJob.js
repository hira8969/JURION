const CreditReservation = require("../models/CreditReservation");
const Wallet = require("../models/Wallet");
const { releaseReservation } = require("../services/walletService");
const { expireWalletCredits } = require("../services/walletService");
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

async function expireWalletBalances() {
  const expired = await Wallet.find({ expiresAt: { $lte: new Date() }, availableCredits: { $gt: 0 }, reservedCredits: 0 }).limit(100);
  for (const wallet of expired) {
    try {
      await expireWalletCredits(wallet);
    } catch (err) {
      logger.warn("wallet_credit_expiry_failed", { walletId: String(wallet._id), error: err.message });
    }
  }
  return expired.length;
}

function startReservationCleanupJob(intervalMs = 5 * 60 * 1000) {
  const timer = setInterval(() => {
    Promise.all([releaseExpiredReservations(), expireWalletBalances()]).catch((err) => {
      logger.warn("credit_cleanup_job_error", { error: err.message });
    });
  }, intervalMs);
  if (timer.unref) timer.unref();
  return timer;
}

function stopReservationCleanupJob(timer) {
  if (timer) clearInterval(timer);
}

module.exports = { releaseExpiredReservations, expireWalletBalances, startReservationCleanupJob, stopReservationCleanupJob };

