const walletService = require("../services/walletService");
const creditService = require("../services/creditService");
const { sendSuccess } = require("../utils/apiResponse");

async function getWallet(req, res, next) {
  try {
    const summary = await walletService.getWalletSummary(req.user);
    return sendSuccess(res, { data: summary });
  } catch (err) {
    return next(err);
  }
}

async function getTransactions(req, res, next) {
  try {
    const data = await walletService.listTransactions(req.user, req.query);
    return sendSuccess(res, { data });
  } catch (err) {
    return next(err);
  }
}

async function getPackagesAndTariffs(req, res, next) {
  try {
    const [packages, tariffs] = await Promise.all([
      creditService.listActivePackages(),
      creditService.listActiveTariffs(),
    ]);
    return sendSuccess(res, { data: { packages, tariffs } });
  } catch (err) {
    return next(err);
  }
}

async function createReservation(req, res, next) {
  try {
    const tariff = await creditService.getTariffForOperation(req.body.operation);
    if (!Number.isSafeInteger(Number(tariff?.credits)) || Number(tariff.credits) < 1) {
      const { AppError } = require("../utils/apiResponse");
      throw new AppError("Credit tariff is unavailable for this operation.", 503, "tariff_unavailable");
    }
    const reservation = await walletService.reserveCredits({
      user: req.user,
      operation: req.body.operation,
      credits: tariff.credits,
      idempotencyKey: req.headers["x-idempotency-key"] || req.body.idempotencyKey,
    });
    return sendSuccess(res, { statusCode: reservation.duplicate ? 200 : 201, message: "Credits reserved.", data: { reservation } });
  } catch (err) {
    return next(err);
  }
}

async function settleReservation(req, res, next) {
  try {
    const reservation = await walletService.settleReservation(req.params.id, undefined, req.user);
    if (!reservation) return sendSuccess(res, { message: "Reservation already released or expired.", data: { reservation: null } });
    return sendSuccess(res, { message: "Reservation settled.", data: { reservation } });
  } catch (err) {
    return next(err);
  }
}

async function releaseReservation(req, res, next) {
  try {
    const reservation = await walletService.releaseReservation(req.params.id, req.body.reason, req.user);
    return sendSuccess(res, { message: "Reservation released.", data: { reservation } });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getWallet,
  getTransactions,
  getPackagesAndTariffs,
  createReservation,
  settleReservation,
  releaseReservation,
};

