const express = require("express");
const paymentController = require("../controllers/paymentController");
const { authenticate } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/webhook", paymentController.webhook);

router.use(authenticate);
router.post("/create-order", paymentController.createOrder);
router.post("/verify", paymentController.verifyPayment);
router.get("/history", paymentController.getHistory);
router.get("/invoices", paymentController.getInvoices);
router.post("/refunds", paymentController.requestRefund);

module.exports = router;

