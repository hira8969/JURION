const adminService = require("../services/adminService");
const creditService = require("../services/creditService");
const { sendSuccess } = require("../utils/apiResponse");

async function getDashboard(req, res, next) {
  try {
    const stats = await adminService.getDashboardStats();
    return sendSuccess(res, { data: stats });
  } catch (err) {
    return next(err);
  }
}

async function getUsers(req, res, next) {
  try {
    const data = await adminService.listUsers(req.query);
    return sendSuccess(res, { data });
  } catch (err) {
    return next(err);
  }
}

async function updateUser(req, res, next) {
  try {
    const user = await adminService.updateUserRoleOrStatus({
      adminUser: req.user,
      targetUserId: req.params.id,
      role: req.body.role,
      status: req.body.status,
    });
    return sendSuccess(res, { message: "User updated.", data: { user } });
  } catch (err) {
    return next(err);
  }
}

async function getInstitutions(req, res, next) {
  try {
    const institutions = await adminService.models.Institution.find().sort({ createdAt: -1 }).lean();
    return sendSuccess(res, { data: { institutions } });
  } catch (err) {
    return next(err);
  }
}

async function getCreditPackages(req, res, next) {
  try {
    const packages = await creditService.listActivePackages();
    return sendSuccess(res, { data: { packages } });
  } catch (err) {
    return next(err);
  }
}

async function saveCreditPackage(req, res, next) {
  try {
    const pkg = await adminService.upsertCreditPackage({
      adminUser: req.user,
      id: req.params.id,
      payload: req.body,
    });
    return sendSuccess(res, { statusCode: req.params.id ? 200 : 201, message: "Credit package saved.", data: { package: pkg } });
  } catch (err) {
    return next(err);
  }
}

async function getTariffs(req, res, next) {
  try {
    const tariffs = await creditService.listActiveTariffs();
    return sendSuccess(res, { data: { tariffs } });
  } catch (err) {
    return next(err);
  }
}

async function saveTariff(req, res, next) {
  try {
    const tariff = await adminService.upsertCreditTariff({
      adminUser: req.user,
      operation: req.params.operation || req.body.operation,
      payload: req.body,
    });
    return sendSuccess(res, { message: "Tariff updated.", data: { tariff } });
  } catch (err) {
    return next(err);
  }
}

async function getTransactions(req, res, next) {
  try {
    const transactions = await adminService.models.WalletTransaction.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    return sendSuccess(res, { data: { transactions } });
  } catch (err) {
    return next(err);
  }
}

async function getPayments(req, res, next) {
  try {
    const payments = await adminService.models.Payment.find().sort({ createdAt: -1 }).limit(100).lean();
    return sendSuccess(res, { data: { payments } });
  } catch (err) {
    return next(err);
  }
}

async function getRefunds(req, res, next) {
  try {
    const refunds = await adminService.models.Refund.find().sort({ createdAt: -1 }).limit(100).lean();
    return sendSuccess(res, { data: { refunds } });
  } catch (err) {
    return next(err);
  }
}

async function handleRefund(req, res, next) {
  try {
    const refund = await adminService.processRefund({
      adminUser: req.user,
      refundId: req.params.id,
      status: req.body.status,
    });
    return sendSuccess(res, { message: "Refund updated.", data: { refund } });
  } catch (err) {
    return next(err);
  }
}

async function getMonitoring(req, res, next) {
  try {
    const [apiLogs, aiLogs] = await Promise.all([
      adminService.models.APIUsageLog.find().sort({ createdAt: -1 }).limit(50).lean(),
      adminService.models.AIUsageLog.find().sort({ createdAt: -1 }).limit(50).lean(),
    ]);
    return sendSuccess(res, { data: { apiLogs, aiLogs } });
  } catch (err) {
    return next(err);
  }
}

async function getCoupons(req, res, next) {
  try {
    const coupons = await adminService.models.Coupon.find().sort({ createdAt: -1 }).lean();
    return sendSuccess(res, { data: { coupons } });
  } catch (err) {
    return next(err);
  }
}

async function createCoupon(req, res, next) {
  try {
    const coupon = await adminService.models.Coupon.create({ ...req.body, createdBy: req.user._id });
    return sendSuccess(res, { statusCode: 201, message: "Coupon created.", data: { coupon } });
  } catch (err) {
    return next(err);
  }
}

async function getAuditLogs(req, res, next) {
  try {
    const logs = await adminService.models.AuditLog.find().sort({ createdAt: -1 }).limit(100).lean();
    return sendSuccess(res, { data: { logs } });
  } catch (err) {
    return next(err);
  }
}

async function getSettings(req, res, next) {
  try {
    const settings = await adminService.models.SystemSetting.find().sort({ key: 1 }).lean();
    return sendSuccess(res, { data: { settings } });
  } catch (err) {
    return next(err);
  }
}

async function updateSetting(req, res, next) {
  try {
    const setting = await adminService.upsertSystemSetting({
      adminUser: req.user,
      ...req.body,
    });
    return sendSuccess(res, { message: "Setting saved.", data: { setting } });
  } catch (err) {
    return next(err);
  }
}

async function getDemoEnquiries(req, res, next) {
  try {
    const enquiries = await adminService.models.DemoEnquiry.find().sort({ createdAt: -1 }).lean();
    return sendSuccess(res, { data: { enquiries } });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDashboard,
  getUsers,
  updateUser,
  getInstitutions,
  getCreditPackages,
  saveCreditPackage,
  getTariffs,
  saveTariff,
  getTransactions,
  getPayments,
  getRefunds,
  handleRefund,
  getMonitoring,
  getCoupons,
  createCoupon,
  getAuditLogs,
  getSettings,
  updateSetting,
  getDemoEnquiries,
};

