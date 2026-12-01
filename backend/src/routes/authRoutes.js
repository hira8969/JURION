const express = require("express");
const authController = require("../controllers/authController");
const { authenticate } = require("../middleware/authMiddleware");
const { authLimiter } = require("../middleware/rateLimitMiddleware");
const { validateBody } = require("../middleware/validationMiddleware");
const { validateRegister, validateLogin } = require("../validators/authValidators");

const router = express.Router();

router.post("/register", authLimiter, validateBody(validateRegister), authController.register);
router.post("/login", authLimiter, validateBody(validateLogin), authController.login);
router.post("/refresh", authLimiter, authController.refresh);
router.post("/logout", authenticate, authController.logout);
router.post("/verify-email", authController.verifyEmail);
router.post("/forgot-password", authLimiter, authController.forgotPassword);
router.post("/reset-password", authLimiter, authController.resetPassword);

module.exports = router;

