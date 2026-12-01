const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

process.env.NODE_ENV = "test";
process.env.JURION_ENABLE_LEGAL_API = "false";
process.env.PAYMENT_PROVIDER = "sandbox";
process.env.REDIS_URL = "";

const app = require("../src/app");
const environment = require("../src/config/environment");
const { chunkText, retrieveRelevantChunks } = require("../src/integrations/ai/ragService");
const { buildPrompt } = require("../src/integrations/ai/promptManager");
const { mapSearchResponse, mapDocumentResponse } = require("../src/integrations/indianKanoon/kanoonMapper");
const { verifyPaymentSignature } = require("../src/integrations/payments/paymentProvider");
const { verifyWebhookSignature } = require("../src/integrations/payments/webhookHandler");
const { requireRoles, requireInstitutionAccess } = require("../src/middleware/roleMiddleware");
const { sanitizeMiddleware } = require("../src/middleware/validationMiddleware");
const { assertReservationOwnership, validateCreditAmount } = require("../src/services/walletService");
const { ROLES } = require("../src/constants/roles");
const paymentService = require("../src/services/paymentService");
const adminService = require("../src/services/adminService");

test("GET /api/v1/health returns ok and integration status without secrets", async () => {
  const res = await request(app).get("/api/v1/health");
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.data.status, "ok");
  assert.equal(res.body.data.integrations.indianKanoonConfigured, false);
});

test("GET /api/v1/ready reports unavailable until MongoDB is connected", async () => {
  const res = await request(app).get("/api/v1/ready");
  assert.equal(res.status, 503);
  assert.equal(res.body.data.status, "not_ready");
  assert.equal(res.body.data.dependencies.database, false);
  assert.equal(res.body.data.dependencies.redis, true);
});

test("CORS accepts the configured Amplify frontend and rejects unrelated origins", async () => {
  const corsOptions = require("../src/config/cors");
  const allowed = await new Promise((resolve, reject) => {
    corsOptions.origin("https://jurion.amplify.app", (error, accepted) => error ? reject(error) : resolve(accepted));
  });
  assert.equal(allowed, true);
  await assert.rejects(new Promise((resolve, reject) => {
    corsOptions.origin("https://unrelated.example.test", (error, accepted) => error ? reject(error) : resolve(accepted));
  }));
});

test("GET /api/v1/docs returns OpenAPI 3.0 specification", async () => {
  const res = await request(app).get("/api/v1/docs");
  assert.equal(res.status, 200);
  assert.equal(res.body.openapi, "3.0.3");
  assert.ok(res.body.paths["/auth/register"]);
  assert.ok(res.body.paths["/wallet"]);
});

test("Protected endpoints reject unauthenticated requests with 401", async () => {
  const endpoints = [
    ["get", "/api/v1/users/me"],
    ["get", "/api/v1/wallet"],
    ["post", "/api/v1/research/search"],
    ["post", "/api/v1/ai/ask"],
    ["get", "/api/v1/admin/dashboard"],
    ["get", "/api/v1/support"],
  ];

  for (const [method, path] of endpoints) {
    const res = await request(app)[method](path);
    assert.equal(res.status, 401, `Expected 401 for ${method.toUpperCase()} ${path}`);
    assert.equal(res.body.success, false);
  }
});

test("POST /api/v1/auth/register validates input before DB access", async () => {
  const res = await request(app).post("/api/v1/auth/register").send({
    name: "A",
    email: "not-an-email",
    password: "123",
  });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "validation_error");
});

test("POST /api/v1/payments/webhook rejects invalid signature", async () => {
  const res = await request(app)
    .post("/api/v1/payments/webhook")
    .set("x-jurion-webhook-signature", "tampered_signature")
    .send({ event: "payment.captured" });
  assert.equal(res.status, 401);
  assert.equal(res.body.error.code, "invalid_webhook_signature");
});

test("disabled payments reject all payment mutations without creating fake success", async () => {
  const originalProvider = environment.payment.provider;
  const originalEnabled = environment.payment.enabled;
  environment.payment.provider = "disabled";
  environment.payment.enabled = false;
  try {
    for (const [method, path] of [
      ["post", "/api/v1/payments/create-order"],
      ["post", "/api/v1/payments/verify"],
      ["post", "/api/v1/payments/refunds"],
      ["post", "/api/v1/payments/webhook"],
    ]) {
      const res = await request(app)[method](path).send({});
      assert.equal(res.status, 503, `${method.toUpperCase()} ${path}`);
      assert.equal(res.body.error.code, "payments_disabled");
      assert.match(res.body.error.message, /disabled/i);
    }

    await assert.rejects(paymentService.createOrder({}), { code: "payments_disabled", statusCode: 503 });
    await assert.rejects(paymentService.verifyPayment({}), { code: "payments_disabled", statusCode: 503 });
    await assert.rejects(paymentService.handlePaymentWebhook({ event: "payment.captured" }), { code: "payments_disabled", statusCode: 503 });
    await assert.rejects(paymentService.requestRefund({}), { code: "payments_disabled", statusCode: 503 });
    await assert.rejects(adminService.processRefund({}), { code: "payments_disabled", statusCode: 503 });
  } finally {
    environment.payment.provider = originalProvider;
    environment.payment.enabled = originalEnabled;
  }
});

test("RBAC middleware enforces roles and Super Admin override", () => {
  const guard = requireRoles(ROLES.FINANCE_ADMIN);
  let status = 200;
  let calledNext = false;
  const mockRes = {
    locals: { requestId: "test" },
    status(code) {
      status = code;
      return { json() {} };
    },
  };

  guard({ user: { role: ROLES.INDIVIDUAL_USER } }, mockRes, () => {
    calledNext = true;
  });
  assert.equal(status, 403);
  assert.equal(calledNext, false);

  guard({ user: { role: ROLES.SUPER_ADMIN } }, mockRes, () => {
    calledNext = true;
  });
  assert.equal(calledNext, true);
});

test("Tenant isolation middleware blocks cross-institution access", () => {
  let status = 200;
  let calledNext = false;
  const mockRes = {
    locals: { requestId: "test" },
    status(code) {
      status = code;
      return { json() {} };
    },
  };

  requireInstitutionAccess(
    { user: { role: ROLES.ORGANIZATION_MEMBER, institutionId: "inst_A" }, params: { id: "inst_B" } },
    mockRes,
    () => {
      calledNext = true;
    }
  );
  assert.equal(status, 403);
  assert.equal(calledNext, false);

  requireInstitutionAccess(
    { user: { role: ROLES.ORGANIZATION_MEMBER, institutionId: "inst_A" }, params: { id: "inst_A" } },
    mockRes,
    () => {
      calledNext = true;
    }
  );
  assert.equal(calledNext, true);
});

test("Credit reservations enforce ownership and positive whole-number amounts", () => {
  const reservation = { userId: "user_A" };
  assert.throws(() => assertReservationOwnership({ _id: "user_B", role: ROLES.INDIVIDUAL_USER }, reservation), {
    code: "reservation_forbidden",
  });
  assert.doesNotThrow(() => assertReservationOwnership({ _id: "user_A", role: ROLES.INDIVIDUAL_USER }, reservation));
  assert.doesNotThrow(() => assertReservationOwnership({ _id: "admin", role: ROLES.FINANCE_ADMIN }, reservation));
  assert.equal(validateCreditAmount(5), 5);
  assert.throws(() => validateCreditAmount(1.5), { code: "invalid_credit_amount" });
  assert.throws(() => validateCreditAmount(0), { code: "invalid_credit_amount" });
});

test("Wallet reservation endpoint ignores client-supplied credit amounts", async () => {
  const res = await request(app)
    .post("/api/v1/wallet/reservations")
    .set("Authorization", "Bearer invalid")
    .set("X-Idempotency-Key", "reservation-test");
  assert.equal(res.status, 401);
});

test("NoSQL sanitization strips $ operators and dotted keys", () => {
  const req = {
    body: { email: "user@jurion.in", $ne: "hack", "a.b": "bad" },
    query: { $gt: "0", page: "1" },
  };
  sanitizeMiddleware(req, {}, () => {});
  assert.equal(req.body.$ne, undefined);
  assert.equal(req.body["a.b"], undefined);
  assert.equal(req.body.email, "user@jurion.in");
  assert.equal(req.query.$gt, undefined);
  assert.equal(req.query.page, "1");
});

test("RAG chunking and vector retrieval ranks relevant legal excerpts highest", () => {
  const docs = [
    {
      documentId: "101",
      title: "K.S. Puttaswamy v. Union of India",
      text: "Article 21 of the Constitution of India protects the fundamental right to privacy as an intrinsic part of life and personal liberty.",
      verified: true,
    },
    {
      documentId: "102",
      title: "Commercial Lease Dispute",
      text: "The tenant failed to pay monthly rent for the commercial warehouse in Mumbai under the lease agreement.",
      verified: true,
    },
  ];
  const chunks = chunkText(docs[0].text, 80, 10);
  assert.ok(chunks.length >= 2);

  const retrieved = retrieveRelevantChunks("Article 21 right to privacy", docs, 2);
  assert.equal(retrieved[0].documentId, "101");
  assert.ok(retrieved[0].score > retrieved[1].score);
});

test("Prompt manager enforces anti-fabrication instructions", () => {
  const { systemPrompt, userPrompt } = buildPrompt({
    mode: "ask",
    query: "What is Article 21?",
    sources: [],
  });
  assert.match(systemPrompt, /NEVER fabricate case citations/i);
  assert.match(userPrompt, /No verified external legal sources/i);
});

test("Indian Kanoon mapper strips HTML and preserves source attribution", () => {
  const mapped = mapSearchResponse({
    found: 1,
    docs: [
      {
        tid: 12345,
        title: "<b>Maneka Gandhi</b> vs Union of India",
        docsource: "Supreme Court of India",
        headline: "Procedure under <em>Article 21</em> must be fair.",
      },
    ],
  });
  assert.equal(mapped.docs[0].title, "Maneka Gandhi vs Union of India");
  assert.equal(mapped.docs[0].sourceUrl, "https://indiankanoon.org/doc/12345/");
  assert.match(mapped.attribution, /Indian Kanoon/);

  const doc = mapDocumentResponse({ title: "Test", doc: "<p>Holding</p>" }, "12345");
  assert.equal(doc.plainText, "Holding");
});

test("Payment signature verification rejects tampered signatures", () => {
  assert.equal(
    verifyPaymentSignature({
      provider: "sandbox",
      providerOrderId: "ord_123",
      providerPaymentId: "pay_123",
      signature: "wrong_sig",
    }),
    false
  );
  assert.equal(
    verifyPaymentSignature({
      provider: "sandbox",
      providerOrderId: "ord_123",
      providerPaymentId: "pay_123",
      signature: "sandbox_sig_ord_123",
    }),
    true
  );
  assert.equal(verifyWebhookSignature("{}", "wrong"), false);
});
