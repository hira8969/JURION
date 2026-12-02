const { v4: uuidv4 } = require("uuid");
const Wallet = require("../models/Wallet");
const WalletTransaction = require("../models/WalletTransaction");
const CreditReservation = require("../models/CreditReservation");
const mongoose = require("mongoose");
const creditConfig = require("../config/creditConfig");
const { ROLES } = require("../constants/roles");
const { AppError } = require("../utils/apiResponse");

function canManageReservation(actorUser, reservation) {
  if (!actorUser) return true;
  if (String(reservation.userId) === String(actorUser._id)) return true;
  return [ROLES.SUPER_ADMIN, ROLES.FINANCE_ADMIN, ROLES.OPERATIONS_ADMIN].includes(actorUser.role);
}

function assertReservationOwnership(actorUser, reservation) {
  if (!canManageReservation(actorUser, reservation)) {
    throw new AppError("Reservation does not belong to this account.", 403, "reservation_forbidden");
  }
}

function validateCreditAmount(value, { allowZero = false } = {}) {
  const amount = Number(value);
  if (!Number.isSafeInteger(amount) || amount < (allowZero ? 0 : 1)) {
    throw new AppError("Credit amount must be a whole number in the allowed range.", 400, "invalid_credit_amount");
  }
  return amount;
}

async function getOrCreateWalletForUser(user) {
  if (user.institutionId) {
    let instWallet = await Wallet.findOne({ ownerType: "institution", institutionId: user.institutionId });
    if (!instWallet) {
      instWallet = await Wallet.create({
        ownerType: "institution",
        institutionId: user.institutionId,
        availableCredits: 0,
        reservedCredits: 0,
      });
    }
    return instWallet;
  }

  let wallet = await Wallet.findOne({ ownerType: "user", userId: user._id });
  if (!wallet) {
    wallet = await Wallet.create({
      ownerType: "user",
      userId: user._id,
      availableCredits: 0,
      reservedCredits: 0,
    });
  }
  return wallet;
}

async function expireWalletCredits(wallet) {
  if (!wallet?.expiresAt || wallet.expiresAt > new Date() || wallet.availableCredits < 1 || wallet.reservedCredits > 0) return wallet;
  const expiredCredits = wallet.availableCredits;
  const updatedWallet = await Wallet.findOneAndUpdate(
    { _id: wallet._id, expiresAt: { $lte: new Date() }, availableCredits: { $gte: expiredCredits }, reservedCredits: 0 },
    { $set: { availableCredits: 0, expiresAt: null } },
    { new: true }
  );
  if (!updatedWallet) return Wallet.findById(wallet._id);
  await WalletTransaction.create({
    transactionId: `TXN-${uuidv4().slice(0, 12).toUpperCase()}`,
    walletId: updatedWallet._id,
    type: "expiry",
    creditsDelta: -expiredCredits,
    balanceAfter: updatedWallet.availableCredits,
    referenceType: "Wallet",
    referenceId: String(updatedWallet._id),
    idempotencyKey: `wallet-expiry:${updatedWallet._id}:${wallet.expiresAt.getTime()}`,
    description: `Expired ${expiredCredits} unused credits after 24 hours`,
  }).catch(async (error) => {
    if (error.code !== 11000) throw error;
  });
  return updatedWallet;
}

async function getWalletSummary(user) {
  const wallet = await expireWalletCredits(await getOrCreateWalletForUser(user));
  const recentTransactions = await WalletTransaction.find({ walletId: wallet._id })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();
  return { wallet, recentTransactions };
}

async function listTransactions(user, { page = 1, limit = 20 } = {}) {
  const wallet = await expireWalletCredits(await getOrCreateWalletForUser(user));
  const skip = (Math.max(1, Number(page)) - 1) * Math.min(100, Number(limit));
  const [items, total] = await Promise.all([
    WalletTransaction.find({ walletId: wallet._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Math.min(100, Number(limit)))
      .lean(),
    WalletTransaction.countDocuments({ walletId: wallet._id }),
  ]);
  return { items, total, page: Number(page), limit: Number(limit) };
}

async function reserveCredits({ user, operation, credits, idempotencyKey }) {
  const key = String(idempotencyKey || "").trim();
  if (!key || key.length > 128) {
    throw new AppError("A valid idempotency key (1–128 characters) is required.", 400, "idempotency_key_required");
  }
  const amount = validateCreditAmount(credits);
  const existing = await CreditReservation.findOne({ idempotencyKey: key });
  if (existing) {
    if (String(existing.userId) !== String(user._id) || existing.operation !== operation || existing.reservedCredits !== amount) {
      throw new AppError("Idempotency key was already used for a different credit operation.", 409, "idempotency_conflict");
    }
    return { ...existing.toObject(), duplicate: true };
  }

  const wallet = await expireWalletCredits(await getOrCreateWalletForUser(user));

  if (wallet.status === "frozen") {
    throw new AppError("Wallet is currently frozen.", 403, "wallet_frozen");
  }

  // Enforce institutional member allocation limit if set
  if (user.institutionId && user.allocatedCreditsLimit > 0) {
    if (user.allocatedCreditsUsed + amount > user.allocatedCreditsLimit) {
      throw new AppError("Institutional member credit allocation exceeded.", 402, "allocation_exceeded");
    }
  }

  const session = await mongoose.startSession();
  try {
    let reservation;
    await session.withTransaction(async () => {
      const updatedWallet = await Wallet.findOneAndUpdate(
        { _id: wallet._id, availableCredits: { $gte: amount }, status: "active" },
        { $inc: { availableCredits: -amount, reservedCredits: amount } },
        { new: true, session }
      );
      if (!updatedWallet) {
        throw new AppError(`Insufficient credits. This operation requires ${amount} credits.`, 402, "insufficient_credits");
      }
      [reservation] = await CreditReservation.create([{
        reservationId: `RES-${uuidv4().slice(0, 12).toUpperCase()}`,
        walletId: updatedWallet._id,
        userId: user._id,
        institutionId: user.institutionId || null,
        operation,
        reservedCredits: amount,
        status: "reserved",
        idempotencyKey: key,
        expiresAt: new Date(Date.now() + creditConfig.reservationTtlMinutes * 60 * 1000),
      }], { session });
      await WalletTransaction.create([{
        transactionId: `TXN-${uuidv4().slice(0, 12).toUpperCase()}`,
        walletId: updatedWallet._id,
        actorUserId: user._id,
        institutionId: user.institutionId || null,
        type: "reserve",
        creditsDelta: -amount,
        balanceAfter: updatedWallet.availableCredits,
        operation,
        referenceType: "CreditReservation",
        referenceId: reservation.reservationId,
        idempotencyKey: `${key}:reserve`,
        description: `Reserved ${amount} credits for ${operation}`,
      }], { session });
    });
    return { ...reservation.toObject(), duplicate: false };
  } catch (error) {
    if (error.code === 11000) {
      const duplicate = await CreditReservation.findOne({ idempotencyKey: key });
      if (duplicate) {
        if (String(duplicate.userId) !== String(user._id) || duplicate.operation !== operation || duplicate.reservedCredits !== amount) {
          throw new AppError("Idempotency key was already used for a different credit operation.", 409, "idempotency_conflict");
        }
        return { ...duplicate.toObject(), duplicate: true };
      }
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

async function settleReservation(reservationId, actualCredits, actorUser = null) {
  const session = await mongoose.startSession();
  try {
  let reservation;
  await session.withTransaction(async () => {
  reservation = await CreditReservation.findOne({ reservationId }).session(session);
  if (!reservation) {
    throw new AppError("Credit reservation not found.", 404, "reservation_not_found");
  }
  assertReservationOwnership(actorUser, reservation);
  if (reservation.status === "settled") {
    return;
  }
  if (reservation.status !== "reserved") {
    throw new AppError(`Reservation cannot be settled in status: ${reservation.status}`, 409, "invalid_reservation_state");
  }

  const requestedAmount = actualCredits !== undefined ? Number(actualCredits) : reservation.reservedCredits;
  if (!Number.isSafeInteger(requestedAmount) || requestedAmount < 0) {
    throw new AppError("Settled credits must be a non-negative whole number.", 400, "invalid_credit_amount");
  }
  if (requestedAmount !== reservation.reservedCredits) {
    throw new AppError("Settlement must match the amount reserved by the server.", 400, "settlement_amount_mismatch");
  }
  const settledAmount = reservation.reservedCredits;
  const refundRemainder = reservation.reservedCredits - settledAmount;

  const claimed = await CreditReservation.findOneAndUpdate(
    { _id: reservation._id, status: "reserved" },
    { $set: { status: "settled", settledCredits: settledAmount, settledAt: new Date() } },
    { new: true, session }
  );
  if (!claimed) {
    reservation = await CreditReservation.findById(reservation._id).session(session);
    return;
  }
  const updatedWallet = await Wallet.findByIdAndUpdate(
    reservation.walletId,
    {
      $inc: {
        reservedCredits: -reservation.reservedCredits,
        availableCredits: refundRemainder,
        lifetimeConsumedCredits: settledAmount,
      },
    },
    { new: true, session }
  );

  await WalletTransaction.create([{
    transactionId: `TXN-${uuidv4().slice(0, 12).toUpperCase()}`,
    walletId: reservation.walletId,
    actorUserId: reservation.userId,
    institutionId: reservation.institutionId,
    type: "settle",
    creditsDelta: refundRemainder,
    balanceAfter: updatedWallet.availableCredits,
    operation: reservation.operation,
    referenceType: "CreditReservation",
    referenceId: reservation.reservationId,
    idempotencyKey: `${reservation.idempotencyKey}:settle`,
    description: `Settled ${settledAmount} credits for ${reservation.operation}`,
  }], { session });
  reservation = claimed;
  });
  return reservation;
  } finally { await session.endSession(); }
}

async function releaseReservation(reservationId, reason = "operation_failed", actorUser = null) {
  const session = await mongoose.startSession();
  try {
  let reservation;
  await session.withTransaction(async () => {
  reservation = await CreditReservation.findOne({ reservationId }).session(session);
  if (!reservation || reservation.status !== "reserved") {
    return;
  }
  assertReservationOwnership(actorUser, reservation);

  const claimed = await CreditReservation.findOneAndUpdate(
    { _id: reservation._id, status: "reserved" },
    { $set: { status: "released", releasedAt: new Date() } },
    { new: true, session }
  );
  if (!claimed) return;

  const updatedWallet = await Wallet.findByIdAndUpdate(
    reservation.walletId,
    {
      $inc: {
        reservedCredits: -reservation.reservedCredits,
        availableCredits: reservation.reservedCredits,
      },
    },
    { new: true, session }
  );
  await WalletTransaction.create([{
    transactionId: `TXN-${uuidv4().slice(0, 12).toUpperCase()}`,
    walletId: reservation.walletId,
    actorUserId: reservation.userId,
    institutionId: reservation.institutionId,
    type: "release",
    creditsDelta: reservation.reservedCredits,
    balanceAfter: updatedWallet.availableCredits,
    operation: reservation.operation,
    referenceType: "CreditReservation",
    referenceId: reservation.reservationId,
    idempotencyKey: `${reservation.idempotencyKey}:release`,
    description: `Released ${reservation.reservedCredits} reserved credits (${reason})`,
  }], { session });
  reservation = claimed;
  });
  return reservation;
  } finally { await session.endSession(); }
}

async function creditWallet({ walletId, actorUserId, institutionId = null, type, credits, referenceType, referenceId, idempotencyKey, description, session: transactionSession }) {
  if (!idempotencyKey) throw new AppError("An idempotency key is required.", 400, "idempotency_key_required");
  const existingTxn = transactionSession ? null : await WalletTransaction.findOne({ idempotencyKey });
  if (existingTxn) {
    const wallet = await Wallet.findById(walletId);
    return { wallet, transaction: existingTxn, duplicate: true };
  }

  const amount = Number(credits);
  if (!Number.isSafeInteger(amount) || amount < 1) {
    throw new AppError("Credit amount must be a positive whole number.", 400, "invalid_credit_amount");
  }
  if (type === "refund") {
    throw new AppError("Credit reversals must use the dedicated debit operation.", 400, "invalid_credit_type");
  }
  const incFields = { availableCredits: amount };
  const setFields = {};
  if (type === "purchase") {
    incFields.lifetimePurchasedCredits = amount;
    setFields.expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  }
  if (type === "bonus") incFields.bonusCredits = amount;

  const session = transactionSession || await mongoose.startSession();
  const ownsSession = !transactionSession;
  try {
  let result;
  const mutate = async () => {
  const duplicate = await WalletTransaction.findOne({ idempotencyKey }).session(session);
  if (duplicate) {
    result = { wallet: await Wallet.findById(walletId).session(session), transaction: duplicate, duplicate: true };
    return;
  }
  const update = { $inc: incFields };
  if (Object.keys(setFields).length) update.$set = setFields;
  const updatedWallet = await Wallet.findByIdAndUpdate(walletId, update, { new: true, session });
  if (!updatedWallet) {
    throw new AppError("Wallet not found.", 404, "wallet_not_found");
  }

  const [transaction] = await WalletTransaction.create([{
    transactionId: `TXN-${uuidv4().slice(0, 12).toUpperCase()}`,
    walletId,
    actorUserId,
    institutionId,
    type,
    creditsDelta: amount,
    balanceAfter: updatedWallet.availableCredits,
    referenceType,
    referenceId,
    idempotencyKey,
    description,
  }], { session });
  result = { wallet: updatedWallet, transaction, duplicate: false };
  };
  if (ownsSession) await session.withTransaction(mutate);
  else await mutate();
  return result;
  } catch (error) {
    if (error.code === 11000) {
      const transaction = await WalletTransaction.findOne({ idempotencyKey });
      if (transaction) return { wallet: await Wallet.findById(walletId), transaction, duplicate: true };
    }
    throw error;
  } finally { if (ownsSession) await session.endSession(); }
}

module.exports = {
  getOrCreateWalletForUser,
  expireWalletCredits,
  getWalletSummary,
  listTransactions,
  reserveCredits,
  settleReservation,
  releaseReservation,
  creditWallet,
  debitWallet: async function debitWallet({ walletId, actorUserId, institutionId = null, type = "refund", credits, referenceType, referenceId, idempotencyKey, description, session: transactionSession }) {
    if (!idempotencyKey) throw new AppError("An idempotency key is required.", 400, "idempotency_key_required");
    const amount = Number(credits);
    if (!Number.isSafeInteger(amount) || amount < 1) throw new AppError("Credit amount must be a positive whole number.", 400, "invalid_credit_amount");
    const session = transactionSession || await mongoose.startSession();
    const ownsSession = !transactionSession;
    try {
      let result;
      const mutate = async () => {
        const existing = await WalletTransaction.findOne({ idempotencyKey }).session(session);
        if (existing) {
          result = { wallet: await Wallet.findById(walletId).session(session), transaction: existing, duplicate: true };
          return;
        }
        const wallet = await Wallet.findOneAndUpdate(
          { _id: walletId, availableCredits: { $gte: amount }, status: "active" },
          { $inc: { availableCredits: -amount } },
          { new: true, session }
        );
        if (!wallet) throw new AppError("Refund credits exceed the wallet balance or the wallet is frozen.", 409, "refund_balance_conflict");
        const [transaction] = await WalletTransaction.create([{
          transactionId: `TXN-${uuidv4().slice(0, 12).toUpperCase()}`,
          walletId, actorUserId, institutionId, type, creditsDelta: -amount,
          balanceAfter: wallet.availableCredits, referenceType, referenceId, idempotencyKey, description,
        }], { session });
        result = { wallet, transaction, duplicate: false };
      };
      if (ownsSession) await session.withTransaction(mutate); else await mutate();
      return result;
    } finally { if (ownsSession) await session.endSession(); }
  },
  assertReservationOwnership,
  validateCreditAmount,
};

