const express = require("express");
const paymentController = require("../controllers/paymentController");
const { authenticate } = require("../middleware/authMiddleware");
const { requirePaymentsEnabled } = require("../services/paymentAvailability");

const router = express.Router();

router.post("/webhook", requirePaymentsEnabled, paymentController.webhook);

router.post("/create-order", requirePaymentsEnabled, authenticate, paymentController.createOrder);
router.post("/verify", requirePaymentsEnabled, authenticate, paymentController.verifyPayment);
router.post("/refunds", requirePaymentsEnabled, authenticate, paymentController.requestRefund);

router.use(authenticate);
router.get("/history", paymentController.getHistory);
router.get("/invoices", paymentController.getInvoices);

module.exports = router;

