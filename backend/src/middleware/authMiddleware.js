const jwt = require("jsonwebtoken");
const environment = require("../config/environment");
const User = require("../models/User");
const Session = require("../models/Session");
const { sha256 } = require("../utils/crypto");
const { sendError } = require("../utils/apiResponse");

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return sendError(res, {
        statusCode: 401,
        code: "unauthorized",
        message: "Authentication token is required.",
      });
    }

    const decoded = jwt.verify(token, environment.jwt.accessSecret);
    const authSession = await Session.findOne({
      userId: decoded.sub,
      accessTokenHash: sha256(token),
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    }).select("familyId").lean();
    const user = await User.findById(decoded.sub).select("-passwordHash");
    if (!user || user.status === "deleted") {
      return sendError(res, {
        statusCode: 401,
        code: "invalid_token",
        message: "User account is not available.",
      });
    }
    if (user.status === "suspended") {
      return sendError(res, {
        statusCode: 403,
        code: "account_suspended",
        message: "Your account is currently suspended. Contact support.",
      });
    }

    req.user = user;
    req.authSessionFamilyId = authSession?.familyId || "";
    next();
  } catch (err) {
    return sendError(res, {
      statusCode: 401,
      code: "invalid_token",
      message: err.name === "TokenExpiredError" ? "Access token expired." : "Invalid authentication token.",
    });
  }
}

module.exports = { authenticate };

