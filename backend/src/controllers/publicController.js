const creditService = require("../services/creditService");
const DemoEnquiry = require("../models/DemoEnquiry");
const { isConnectorConfigured } = require("../integrations/indianKanoon/kanoonClient");
const environment = require("../config/environment");
const { sendSuccess } = require("../utils/apiResponse");
const mongoose = require("mongoose");
const { getRedisClient } = require("../utils/redisClient");
const { isUsingMemoryDatabase } = require("../config/database");

async function withTimeout(promise, timeoutMs) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((resolve) => { timer = setTimeout(() => resolve(false), timeoutMs); }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

function health(req, res) {
  res.setHeader("Cache-Control", "no-store");
  return sendSuccess(res, {
    message: "JURION API is operational.",
    data: {
      status: "ok",
      databaseMode: isUsingMemoryDatabase() ? "ephemeral_memory" : "persistent",
      integrations: {
        indianKanoonConfigured: isConnectorConfigured(),
        aiProvider: environment.ai.provider,
        paymentProvider: environment.payment.provider,
      },
    },
  });
}

async function readiness(_req, res) {
  res.setHeader("Cache-Control", "no-store");
  let dbReady = mongoose.connection.readyState === 1 &&
    (environment.nodeEnv !== "production" || !isUsingMemoryDatabase());
  if (dbReady) {
    try {
      const pingResult = await withTimeout(mongoose.connection.db.admin().ping(), 2000);
      dbReady = pingResult !== false;
    } catch {
      dbReady = false;
    }
  }
  let redisReady = true;
  const redis = getRedisClient();
  if (redis) {
    try {
      redisReady = await withTimeout(redis.ping().then((value) => value === "PONG"), 2000);
    } catch { redisReady = false; }
  }
  const ready = dbReady && redisReady;
  return sendSuccess(res, {
    statusCode: ready ? 200 : 503,
    message: ready ? "JURION API is ready." : "JURION API dependencies are unavailable.",
    data: { status: ready ? "ready" : "not_ready", dependencies: { database: dbReady, redis: redisReady } },
  });
}

async function getPricing(req, res, next) {
  try {
    const [packages, tariffs] = await Promise.all([
      creditService.listActivePackages(),
      creditService.listActiveTariffs(),
    ]);
    return sendSuccess(res, { data: { packages, tariffs } });
  } catch (err) {
    return next(err);
  }
}

async function submitDemoEnquiry(req, res, next) {
  try {
    const enquiry = await DemoEnquiry.create({
      name: req.body.name,
      email: req.body.email,
      phone: req.body.phone || "",
      organizationName: req.body.organizationName,
      productInterest: req.body.productInterest || "GENERAL",
      teamSize: req.body.teamSize || "",
      message: req.body.message || "",
    });
    return sendSuccess(res, {
      statusCode: 201,
      message: "Thank you. Your institutional enquiry has been recorded.",
      data: { enquiryId: enquiry._id },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { health, readiness, getPricing, submitDemoEnquiry };

