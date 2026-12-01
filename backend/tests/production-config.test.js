const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const crypto = require("node:crypto");

const backendDir = path.resolve(__dirname, "..");
const strongAccessSecret = crypto.randomBytes(48).toString("base64url");
const strongRefreshSecret = crypto.randomBytes(48).toString("base64url");

function loadProductionConfig(overrides = {}) {
  const env = {
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
    NODE_ENV: "production",
    PORT: "8081",
    MONGO_URI: "mongodb+srv://deployment.invalid/jurion",
    MONGO_DB_NAME: "jurion",
    JWT_ACCESS_SECRET: strongAccessSecret,
    JWT_REFRESH_SECRET: strongRefreshSecret,
    PAYMENT_PROVIDER: "disabled",
    AI_PROVIDER: "sandbox",
    PUBLIC_SIGNUP_ENABLED: "false",
    JURION_ENABLE_LEGAL_API: "false",
    INDIANKANOON_API_TOKEN: "",
    JURION_COMMERCIAL_APPROVAL_VERIFIED: "false",
    CORS_ORIGINS: "https://additional.example.test",
    TRUST_PROXY: "false",
    TRUST_PROXY_HOPS: "1",
    AI_API_KEY: "",
    OPENAI_API_KEY: "",
    GEMINI_API_KEY: "",
    RAZORPAY_KEY_ID: "",
    RAZORPAY_KEY_SECRET: "",
    RAZORPAY_WEBHOOK_SECRET: "",
    ...overrides,
  };
  const child = spawnSync(process.execPath, ["-e", "const e=require('./src/config/environment'); process.stdout.write(JSON.stringify({port:e.port,provider:e.payment.provider,enabled:e.payment.enabled,cors:e.corsOrigins}));"], {
    cwd: backendDir,
    env,
    encoding: "utf8",
  });
  return child;
}

test("production config supports payment-disabled mode, EB PORT, Atlas, and production CORS", () => {
  const result = loadProductionConfig();
  assert.equal(result.status, 0, result.stderr);
  const config = JSON.parse(result.stdout);
  assert.equal(config.port, 8081);
  assert.equal(config.provider, "disabled");
  assert.equal(config.enabled, false);
  assert.ok(config.cors.includes("https://jurion.amplify.app"));
  assert.ok(config.cors.includes("https://additional.example.test"));
});

test("production config rejects weak, duplicate JWT secrets, non-Atlas Mongo, and sandbox payments", () => {
  const cases = [
    [{ JWT_ACCESS_SECRET: "weak" }, /JWT_ACCESS_SECRET/],
    [{ JWT_REFRESH_SECRET: strongAccessSecret }, /must be different/],
    [{ MONGO_URI: "mongodb://localhost/jurion" }, /MongoDB Atlas SRV/],
    [{ PAYMENT_PROVIDER: "sandbox" }, /cannot be used in production/],
    [{ PORT: "not-a-port" }, /PORT must be an integer/],
    [{ PUBLIC_SIGNUP_ENABLED: "true" }, /Public signup cannot be enabled/],
    [{ JURION_ENABLE_LEGAL_API: "true", JURION_COMMERCIAL_APPROVAL_VERIFIED: "false" }, /INDIANKANOON_API_TOKEN/],
  ];
  for (const [overrides, expected] of cases) {
    const result = loadProductionConfig(overrides);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, expected);
  }
});
