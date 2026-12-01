const express = require("express");
const walletController = require("../controllers/walletController");
const { authenticate } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authenticate);

router.get("/", walletController.getWallet);
router.get("/transactions", walletController.getTransactions);
router.get("/packages", walletController.getPackagesAndTariffs);
router.post("/reservations", walletController.createReservation);
router.post("/reservations/:id/settle", walletController.settleReservation);
router.post("/reservations/:id/release", walletController.releaseReservation);

module.exports = router;

