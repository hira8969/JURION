require("dotenv").config();

const nodeEnv = process.env.NODE_ENV || "development";
const requestedAiProvider = String(process.env.AI_PROVIDER || "").trim().toLowerCase();
const legacyAiApiKey = String(process.env.AI_API_KEY || "").trim();
const dedicatedOpenaiApiKey = String(process.env.OPENAI_API_KEY || "").trim();
const dedicatedGeminiApiKey = String(process.env.GEMINI_API_KEY || "").trim();
const legacyKeyLooksLikeGemini = legacyAiApiKey.startsWith("AIza") || legacyAiApiKey.startsWith("AQ.");
const aiProvider = requestedAiProvider || (dedicatedGeminiApiKey && !dedicatedOpenaiApiKey && !legacyAiApiKey
  ? "gemini"
  : (dedicatedOpenaiApiKey || (legacyAiApiKey && !legacyKeyLooksLikeGemini)
    ? "openai"
    : (legacyKeyLooksLikeGemini ? "gemini" : "sandbox")));
const openaiApiKey = dedicatedOpenaiApiKey || ((aiProvider === "openai" || aiProvider === "auto") && !legacyKeyLooksLikeGemini ? legacyAiApiKey : "");
const geminiApiKey = dedicatedGeminiApiKey || ((aiProvider === "gemini" || aiProvider === "auto") && legacyKeyLooksLikeGemini ? legacyAiApiKey : "");
const selectedAiApiKey = aiProvider === "gemini" ? geminiApiKey : (aiProvider === "openai" ? openaiApiKey : "");
const ecourtsIndiaToken = String(
  process.env.ECOURTSINDIA_API_TOKEN ||
  process.env.ECOURTSINDIA_API_KEY ||
  process.env.ECOURTS_INDIA_API_TOKEN ||
  process.env.ECOURTS_INDIA_API_KEY ||
  ""
).trim();
const ecourtsIndiaEnabled = process.env.ECOURTSINDIA_ENABLED === "true" ||
  (process.env.ECOURTSINDIA_ENABLED === undefined && Boolean(ecourtsIndiaToken));
const paymentProvider = process.env.PAYMENT_PROVIDER || "sandbox";
const accessSecret = process.env.JWT_ACCESS_SECRET || "jurion_dev_access_secret_do_not_use_in_prod";
const refreshSecret = process.env.JWT_REFRESH_SECRET || "jurion_dev_refresh_secret_do_not_use_in_prod";

if (nodeEnv === "production") {
  const problems = [];
  if (accessSecret.length < 32 || accessSecret.includes("do_not_use_in_prod")) {
    problems.push("JWT_ACCESS_SECRET must be a unique secret of at least 32 characters.");
  }
  if (refreshSecret.length < 32 || refreshSecret.includes("do_not_use_in_prod")) {
    problems.push("JWT_REFRESH_SECRET must be a unique secret of at least 32 characters.");
  }
  if (accessSecret === refreshSecret) {
    problems.push("JWT access and refresh secrets must be different.");
  }
  const productionMongoUri = process.env.MONGO_URI || "";
  if (!productionMongoUri || /localhost|127\.0\.0\.1/.test(productionMongoUri)) {
    problems.push("MONGO_URI must point to a persistent production MongoDB deployment.");
  }
  if (!productionMongoUri.includes("replicaSet=") && !productionMongoUri.startsWith("mongodb+srv://")) {
    problems.push("Production MONGO_URI must use a replica set so wallet and payment transactions are supported.");
  }
  if (process.env.TRUST_PROXY === "true" && (!Number.isInteger(Number(process.env.TRUST_PROXY_HOPS)) || Number(process.env.TRUST_PROXY_HOPS) < 1)) {
    problems.push("TRUST_PROXY_HOPS must be a positive integer when TRUST_PROXY=true.");
  }
  if (aiProvider === "openai" && !openaiApiKey) {
    problems.push("OPENAI_API_KEY (or AI_API_KEY with AI_PROVIDER=openai) is required when AI_PROVIDER=openai.");
  }
  if (aiProvider === "gemini" && !geminiApiKey) {
    problems.push("GEMINI_API_KEY (or AI_API_KEY with AI_PROVIDER=gemini) is required when AI_PROVIDER=gemini.");
  }
  if (aiProvider === "auto" && !openaiApiKey && !geminiApiKey) {
    problems.push("AI_PROVIDER=auto requires OPENAI_API_KEY or GEMINI_API_KEY.");
  }
  if (!new Set(["openai", "gemini", "auto", "sandbox"]).has(aiProvider)) {
    problems.push("AI_PROVIDER must be 'openai', 'gemini', 'auto', or 'sandbox'.");
  }
  if (paymentProvider === "razorpay" && (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET || !process.env.RAZORPAY_WEBHOOK_SECRET)) {
    problems.push("Razorpay key ID, key secret, and webhook secret are required when PAYMENT_PROVIDER=razorpay.");
  }
  if (paymentProvider === "sandbox") {
    problems.push("PAYMENT_PROVIDER=sandbox cannot be used in production.");
  }
  if (paymentProvider !== "razorpay" && paymentProvider !== "sandbox") {
    problems.push("PAYMENT_PROVIDER must be 'razorpay' or 'sandbox'; other providers are not implemented.");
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
  if (ecourtsIndiaEnabled && !ecourtsIndiaToken) {
    problems.push("ECOURTSINDIA_API_TOKEN is required when the eCourtsIndia connector is enabled.");
  }
  if (process.env.PUBLIC_SIGNUP_ENABLED === "true") {
    problems.push("Public signup cannot be enabled: transactional email delivery is not implemented in this backend.");
  }
  if (problems.length) {
    throw new Error(`Invalid production configuration: ${problems.join(" ")}`);
  }
}

const environment = {
  port: Number(process.env.PORT) || 5000,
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
  corsOrigins: (process.env.CORS_ORIGINS || "http://localhost:5173,http://localhost:3000")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  indianKanoon: {
    token: process.env.INDIANKANOON_API_TOKEN || "",
    enabled: process.env.JURION_ENABLE_LEGAL_API === "true",
    commercialApprovalVerified: process.env.JURION_COMMERCIAL_APPROVAL_VERIFIED === "true",
  },
  ecourtsIndia: {
    enabled: ecourtsIndiaEnabled,
    token: ecourtsIndiaToken,
    baseUrl: "https://webapi.ecourtsindia.com",
  },
  aiLegalSearchProvider: "ecourts_india",
  ai: {
    provider: aiProvider,
    apiKey: selectedAiApiKey,
    geminiApiKey,
    openaiApiKey,
    model: process.env.AI_MODEL || (aiProvider === "gemini"
      ? (process.env.GEMINI_MODEL || "gemini-3.8-flash")
      : (process.env.OPENAI_MODEL || "gpt-6-luna")),
    geminiModel: process.env.GEMINI_MODEL || (process.env.AI_MODEL && process.env.AI_MODEL.startsWith("gemini-") ? process.env.AI_MODEL : "gemini-3.8-flash"),
    openaiModel: process.env.OPENAI_MODEL || (process.env.AI_MODEL && !process.env.AI_MODEL.startsWith("gemini-") ? process.env.AI_MODEL : "gpt-6-luna"),
    embeddingModel: process.env.AI_EMBEDDING_MODEL || "text-embedding-3-small",
  },
  payment: {
    provider: paymentProvider,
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

