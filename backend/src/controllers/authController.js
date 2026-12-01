const authService = require("../services/authService");
const { sendSuccess } = require("../utils/apiResponse");

async function register(req, res, next) {
  try {
    const result = await authService.registerUser(req.body, {
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });
    return sendSuccess(res, { statusCode: 201, message: "Account registered successfully.", data: result });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const result = await authService.loginUser(req.body, {
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });
    return sendSuccess(res, { message: "Signed in successfully.", data: result });
  } catch (err) {
    return next(err);
  }
}

async function refresh(req, res, next) {
  try {
    const result = await authService.refreshAccessToken(req.body.refreshToken, {
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });
    return sendSuccess(res, { message: "Token refreshed.", data: result });
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res, next) {
  try {
    await authService.logoutUser(req.user._id, req.body?.refreshToken);
    return sendSuccess(res, { message: "Signed out successfully." });
  } catch (err) {
    return next(err);
  }
}

async function verifyEmail(req, res, next) {
  try {
    const result = await authService.verifyEmail(req.body.token);
    return sendSuccess(res, { message: "Email verified.", data: result });
  } catch (err) {
    return next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const result = await authService.requestPasswordReset(req.body.email);
    return sendSuccess(res, { message: "If an account exists, reset instructions have been issued.", data: result });
  } catch (err) {
    return next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const result = await authService.resetPassword(req.body.token, req.body.newPassword);
    return sendSuccess(res, { message: "Password updated successfully.", data: result });
  } catch (err) {
    return next(err);
  }
}

module.exports = { register, login, refresh, logout, verifyEmail, forgotPassword, resetPassword };

