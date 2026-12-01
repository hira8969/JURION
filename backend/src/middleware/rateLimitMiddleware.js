const rateLimit = require("express-rate-limit");
const apiConfig = require("../config/apiConfig");

const generalLimiter = rateLimit({
  windowMs: apiConfig.rateLimiting.windowMs,
  max: apiConfig.rateLimiting.maxRequestsPerMinute,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: {
    success: false,
    error: {
      code: "rate_limited",
      message: "Too many requests. Please slow down and try again shortly.",
    },
  },
});

const authLimiter = rateLimit({
  windowMs: 60000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test" || process.env.NODE_ENV === "development",
  message: {
    success: false,
    error: {
      code: "rate_limited",
      message: "Too many authentication attempts. Please wait a minute.",
    },
  },
});

const legalApiLimiter = rateLimit({
  windowMs: apiConfig.rateLimiting.windowMs,
  max: apiConfig.rateLimiting.legalSearchMaxPerMinute,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: {
    success: false,
    error: {
      code: "rate_limited",
      message: "Legal research rate limit reached. Please try again shortly.",
    },
  },
});

module.exports = { generalLimiter, authLimiter, legalApiLimiter };

