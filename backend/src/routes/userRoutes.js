const express = require("express");
const userController = require("../controllers/userController");
const { authenticate } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authenticate);

router.get("/me", userController.getMe);
router.patch("/me", userController.updateMe);
router.delete("/me", userController.deleteAccount);
router.get("/me/sessions", userController.getSessions);
router.post("/me/sessions/revoke-all", userController.revokeSessions);
router.get("/me/notifications", userController.getNotifications);
router.patch("/me/notifications/:id/read", userController.markNotificationRead);

module.exports = router;

