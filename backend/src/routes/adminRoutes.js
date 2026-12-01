const express = require("express");
const adminController = require("../controllers/adminController");
const { authenticate } = require("../middleware/authMiddleware");
const { requireRoles } = require("../middleware/roleMiddleware");
const { ROLES } = require("../constants/roles");

const router = express.Router();

router.use(authenticate);
router.use(requireRoles(ROLES.SUPER_ADMIN, ROLES.OPERATIONS_ADMIN, ROLES.FINANCE_ADMIN, ROLES.SUPPORT_ADMIN));

router.get("/dashboard", adminController.getDashboard);
router.get("/users", adminController.getUsers);
router.patch("/users/:id", requireRoles(ROLES.SUPER_ADMIN, ROLES.OPERATIONS_ADMIN), adminController.updateUser);
router.get("/institutions", adminController.getInstitutions);
router.get("/credit-packages", adminController.getCreditPackages);
router.post("/credit-packages", requireRoles(ROLES.SUPER_ADMIN, ROLES.FINANCE_ADMIN), adminController.saveCreditPackage);
router.patch("/credit-packages/:id", requireRoles(ROLES.SUPER_ADMIN, ROLES.FINANCE_ADMIN), adminController.saveCreditPackage);
router.get("/tariffs", adminController.getTariffs);
router.put("/tariffs/:operation", requireRoles(ROLES.SUPER_ADMIN, ROLES.FINANCE_ADMIN), adminController.saveTariff);
router.get("/transactions", requireRoles(ROLES.SUPER_ADMIN, ROLES.FINANCE_ADMIN), adminController.getTransactions);
router.get("/payments", requireRoles(ROLES.SUPER_ADMIN, ROLES.FINANCE_ADMIN), adminController.getPayments);
router.get("/refunds", requireRoles(ROLES.SUPER_ADMIN, ROLES.FINANCE_ADMIN), adminController.getRefunds);
router.patch("/refunds/:id", requireRoles(ROLES.SUPER_ADMIN, ROLES.FINANCE_ADMIN), adminController.handleRefund);
router.get("/monitoring", adminController.getMonitoring);
router.get("/coupons", adminController.getCoupons);
router.post("/coupons", requireRoles(ROLES.SUPER_ADMIN, ROLES.FINANCE_ADMIN), adminController.createCoupon);
router.get("/audit-logs", requireRoles(ROLES.SUPER_ADMIN, ROLES.OPERATIONS_ADMIN), adminController.getAuditLogs);
router.get("/settings", adminController.getSettings);
router.put("/settings", requireRoles(ROLES.SUPER_ADMIN), adminController.updateSetting);
router.get("/enquiries", adminController.getDemoEnquiries);

module.exports = router;

