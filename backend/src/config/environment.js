require("dotenv").config();

const nodeEnv = process.env.NODE_ENV || "development";
const aiApiKey = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || "";
const aiProvider = process.env.AI_PROVIDER || (aiApiKey ? "openai" : "sandbox");
const paymentProvider = process.env.PAYMENT_PROVIDER || "sandbox";
const configuredPort = process.env.PORT === undefined ? 5000 : Number(process.env.PORT);
const accessSecret = process.env.JWT_ACCESS_SECRET || "jurion_dev_access_secret_do_not_use_in_prod";
const refreshSecret = process.env.JWT_REFRESH_SECRET || "jurion_dev_refresh_secret_do_not_use_in_prod";
const productionFrontendOrigin = "https://jurion.amplify.app";

function isStrongProductionSecret(value) {
  return value.length >= 32 && new Set(value).size >= 16 && value === value.trim() && !value.includes("do_not_use_in_prod");
}

if (nodeEnv === "production") {
  const problems = [];
  if (!Number.isInteger(configuredPort) || configuredPort < 1 || configuredPort > 65535) {
    problems.push("PORT must be an integer between 1 and 65535.");
  }
  if (!isStrongProductionSecret(accessSecret)) {
    problems.push("JWT_ACCESS_SECRET must be a unique secret of at least 32 characters.");
  }
  if (!isStrongProductionSecret(refreshSecret)) {
    problems.push("JWT_REFRESH_SECRET must be a unique secret of at least 32 characters.");
  }
  if (accessSecret === refreshSecret) {
    problems.push("JWT access and refresh secrets must be different.");
  }
  const productionMongoUri = process.env.MONGO_URI || "";
  if (!productionMongoUri.startsWith("mongodb+srv://") || /localhost|127\.0\.0\.1|<|>/.test(productionMongoUri)) {
    problems.push("MONGO_URI must be a configured MongoDB Atlas SRV connection for production.");
  }
  if (process.env.TRUST_PROXY === "true" && (!Number.isInteger(Number(process.env.TRUST_PROXY_HOPS)) || Number(process.env.TRUST_PROXY_HOPS) < 1)) {
    problems.push("TRUST_PROXY_HOPS must be a positive integer when TRUST_PROXY=true.");
  }
  if ((aiProvider === "openai" || aiProvider === "gemini") && !aiApiKey) {
    problems.push(`AI_API_KEY is required when AI_PROVIDER=${aiProvider}.`);
  }
  if (!new Set(["openai", "gemini", "sandbox"]).has(aiProvider)) {
    problems.push("AI_PROVIDER must be 'openai', 'gemini', or 'sandbox'; other providers are not implemented.");
  }
  if (paymentProvider === "razorpay" && (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET || !process.env.RAZORPAY_WEBHOOK_SECRET)) {
    problems.push("Razorpay key ID, key secret, and webhook secret are required when PAYMENT_PROVIDER=razorpay.");
  }
  if (paymentProvider === "sandbox") {
    problems.push("PAYMENT_PROVIDER=sandbox cannot be used in production.");
  }
  if (!new Set(["razorpay", "sandbox", "disabled"]).has(paymentProvider)) {
    problems.push("PAYMENT_PROVIDER must be 'razorpay', 'sandbox', or 'disabled'.");
  }
  if (paymentProvider === "razorpay" && !process.env.RAZORPAY_KEY_ID.startsWith("rzp_live_")) {
    problems.push("Production must use a live Razorpay key (rzp_live_*).");
  }
  if (paymentProvider === "razorpay" && !process.env.RAZORPAY_WEBHOOK_SECRET) {
    problems.push("RAZORPAY_WEBHOOK_SECRET is required to verify captured-payment webhooks.");
  }
  if (process.env.JURION_ENABLE_LEGAL_API === "true" && !process.env.INDIANKANOON_API_TOKEN) {
    problems.push("INDIANKANOON_API_TOKEN is required when the legal API connector is enabled.");
  }
  if (process.env.JURION_ENABLE_LEGAL_API === "true" && process.env.JURION_COMMERCIAL_APPROVAL_VERIFIED !== "true") {
    problems.push("JURION_COMMERCIAL_APPROVAL_VERIFIED=true is required before enabling the legal API connector.");
  }
  if (process.env.PUBLIC_SIGNUP_ENABLED === "true") {
    problems.push("Public signup cannot be enabled: transactional email delivery is not implemented in this backend.");
  }
  if (problems.length) {
    throw new Error(`Invalid production configuration: ${problems.join(" ")}`);
  }
}

const environment = {
  port: Number.isInteger(configuredPort) && configuredPort >= 1 && configuredPort <= 65535 ? configuredPort : 5000,
  nodeEnv,
  apiPrefix: process.env.API_PREFIX || "/api/v1",
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/jurion",
  mongoDbName: process.env.MONGO_DB_NAME || "jurion",
  devSeedAdmin: process.env.DEV_SEED_ADMIN === "true",
  redisUrl: process.env.REDIS_URL || "",
  jwt: {
    accessSecret,
    refreshSecret,
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  },
  corsOrigins: [...new Set([
    productionFrontendOrigin,
    ...(nodeEnv === "production" ? [] : ["http://localhost:5173", "http://localhost:3000"]),
    ...(process.env.CORS_ORIGINS || "")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  ])],
  indianKanoon: {
    token: process.env.INDIANKANOON_API_TOKEN || "",
    enabled: process.env.JURION_ENABLE_LEGAL_API === "true",
    commercialApprovalVerified: process.env.JURION_COMMERCIAL_APPROVAL_VERIFIED === "true",
  },
  ai: {
    provider: aiProvider,
    apiKey: aiApiKey,
    geminiApiKey: process.env.GEMINI_API_KEY || (!aiApiKey.startsWith("sk-") ? aiApiKey : ""),
    openaiApiKey: process.env.OPENAI_API_KEY || (aiApiKey.startsWith("sk-") ? aiApiKey : ""),
    model: process.env.AI_MODEL || "gpt-4o-mini",
    embeddingModel: process.env.AI_EMBEDDING_MODEL || "text-embedding-3-small",
  },
  payment: {
    provider: paymentProvider,
    enabled: paymentProvider !== "disabled",
    razorpayKeyId: process.env.RAZORPAY_KEY_ID || "",
    razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || "",
    razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || "",
  },
  storage: {
    provider: process.env.STORAGE_PROVIDER || "local",
    maxFileSizeMb: Number(process.env.UPLOAD_MAX_FILE_SIZE_MB) || 15,
  },
  publicSignupEnabled: process.env.PUBLIC_SIGNUP_ENABLED === "true" && nodeEnv !== "production",
  trustProxy: process.env.TRUST_PROXY === "true" ? (Number(process.env.TRUST_PROXY_HOPS) || 1) : false,
};

module.exports = environment;

