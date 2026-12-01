const User = require("../models/User");
const Institution = require("../models/Institution");
const WalletTransaction = require("../models/WalletTransaction");
const Payment = require("../models/Payment");
const Refund = require("../models/Refund");
const CreditPackage = require("../models/CreditPackage");
const CreditTariff = require("../models/CreditTariff");
const Coupon = require("../models/Coupon");
const SupportTicket = require("../models/SupportTicket");
const AuditLog = require("../models/AuditLog");
const SystemSetting = require("../models/SystemSetting");
const APIUsageLog = require("../models/APIUsageLog");
const AIUsageLog = require("../models/AIUsageLog");
const DemoEnquiry = require("../models/DemoEnquiry");
const { debitWallet } = require("./walletService");
const { recordAudit } = require("./auditService");
const { AppError } = require("../utils/apiResponse");
const { assertPaymentsEnabled } = require("./paymentAvailability");

async function getDashboardStats() {
  const [
    totalUsers,
    totalInstitutions,
    verifiedPayments,
    openTickets,
    apiCosts,
    aiCosts,
  ] = await Promise.all([
    User.countDocuments({ status: { $ne: "deleted" } }),
    Institution.countDocuments(),
    Payment.aggregate([
      { $match: { status: "verified" } },
      { $group: { _id: null, revenuePaise: { $sum: "$amountPaise" }, count: { $sum: 1 } } },
    ]),
    SupportTicket.countDocuments({ status: { $in: ["open", "in_progress"] } }),
    APIUsageLog.aggregate([{ $group: { _id: null, costPaise: { $sum: "$internalCostPaise" }, count: { $sum: 1 } } }]),
    AIUsageLog.aggregate([{ $group: { _id: null, costPaise: { $sum: "$internalCostPaise" }, count: { $sum: 1 } } }]),
  ]);

  const revenuePaise = verifiedPayments[0]?.revenuePaise || 0;
  const apiCostPaise = apiCosts[0]?.costPaise || 0;
  const aiCostPaise = aiCosts[0]?.costPaise || 0;

  return {
    totalUsers,
    totalInstitutions,
    totalRevenuePaise: revenuePaise,
    verifiedPaymentsCount: verifiedPayments[0]?.count || 0,
    openTickets,
    apiCallsCount: apiCosts[0]?.count || 0,
    apiExpenditurePaise: apiCostPaise,
    aiCallsCount: aiCosts[0]?.count || 0,
    aiExpenditurePaise: aiCostPaise,
    grossMarginPaise: revenuePaise - (apiCostPaise + aiCostPaise),
  };
}

async function listUsers({ page = 1, limit = 30, search = "" } = {}) {
  const query = { status: { $ne: "deleted" } };
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
  }
  const skip = (Math.max(1, Number(page)) - 1) * Number(limit);
  const [items, total] = await Promise.all([
    User.find(query).select("-passwordHash").sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).lean(),
    User.countDocuments(query),
  ]);
  return { items, total };
}

async function updateUserRoleOrStatus({ adminUser, targetUserId, role, status }) {
  const updates = {};
  if (role) updates.role = role;
  if (status) updates.status = status;
  const user = await User.findByIdAndUpdate(targetUserId, updates, { new: true }).select("-passwordHash");
  if (!user) throw new AppError("User not found.", 404, "not_found");
  await recordAudit({
    actorId: adminUser._id,
    actorRole: adminUser.role,
    action: "admin.update_user",
    resourceType: "User",
    resourceId: targetUserId,
    details: updates,
  });
  return user;
}

async function upsertCreditPackage({ adminUser, id, payload }) {
  let pkg;
  if (id) {
    pkg = await CreditPackage.findByIdAndUpdate(id, { ...payload, updatedBy: adminUser._id }, { new: true, runValidators: true });
  } else {
    pkg = await CreditPackage.create({ ...payload, updatedBy: adminUser._id });
  }
  await recordAudit({
    actorId: adminUser._id,
    actorRole: adminUser.role,
    action: id ? "admin.update_package" : "admin.create_package",
    resourceType: "CreditPackage",
    resourceId: pkg._id,
    details: payload,
  });
  return pkg;
}

async function upsertCreditTariff({ adminUser, operation, payload }) {
  const tariff = await CreditTariff.findOneAndUpdate(
    { operation },
    { ...payload, operation, editedBy: adminUser._id, effectiveFrom: new Date() },
    { upsert: true, new: true, runValidators: true }
  );
  await recordAudit({
    actorId: adminUser._id,
    actorRole: adminUser.role,
    action: "admin.upsert_tariff",
    resourceType: "CreditTariff",
    resourceId: operation,
    details: payload,
  });
  return tariff;
}

async function processRefund({ adminUser, refundId, status }) {
  assertPaymentsEnabled();
  const mongoose = require("mongoose");
  const session = await mongoose.startSession();
  let refund;
  try {
    await session.withTransaction(async () => {
      refund = await Refund.findById(refundId).session(session);
      if (!refund) throw new AppError("Refund request not found.", 404, "not_found");
      if (refund.status !== "requested") {
        if (refund.status === status) return;
        throw new AppError("Refund has already been processed.", 409, "refund_already_processed");
      }
      if (status === "processed") {
        await debitWallet({
          walletId: refund.walletId,
          actorUserId: adminUser._id,
          type: "refund",
          credits: refund.creditsReversed,
          referenceType: "Refund",
          referenceId: refund.refundNumber,
          idempotencyKey: `refund:${refund.refundNumber}`,
          description: `Refund processed (${refund.reason})`,
          session,
        });
        const paymentUpdate = await Payment.updateOne({ _id: refund.paymentId, status: "verified" }, { status: "refunded" }, { session });
        if (paymentUpdate.modifiedCount !== 1) throw new AppError("Payment is no longer refundable.", 409, "payment_refund_conflict");
      }
      refund.status = status;
      refund.processedBy = adminUser._id;
      refund.processedAt = new Date();
      await refund.save({ session });
    });
  } finally {
    await session.endSession();
  }

  await recordAudit({
    actorId: adminUser._id,
    actorRole: adminUser.role,
    action: "admin.process_refund",
    resourceType: "Refund",
    resourceId: refund.refundNumber,
    details: { status },
  });
  return refund;
}

async function upsertSystemSetting({ adminUser, key, value, category = "general", description = "" }) {
  const setting = await SystemSetting.findOneAndUpdate(
    { key },
    { key, value, category, description, updatedBy: adminUser._id },
    { upsert: true, new: true }
  );
  await recordAudit({
    actorId: adminUser._id,
    actorRole: adminUser.role,
    action: "admin.update_setting",
    resourceType: "SystemSetting",
    resourceId: key,
    details: { value },
  });
  return setting;
}

module.exports = {
  getDashboardStats,
  listUsers,
  updateUserRoleOrStatus,
  upsertCreditPackage,
  upsertCreditTariff,
  processRefund,
  upsertSystemSetting,
  models: {
    Institution,
    WalletTransaction,
    Payment,
    Refund,
    Coupon,
    SupportTicket,
    AuditLog,
    SystemSetting,
    APIUsageLog,
    AIUsageLog,
    DemoEnquiry,
  },
};

