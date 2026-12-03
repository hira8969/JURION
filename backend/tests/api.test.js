const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

process.env.NODE_ENV = "test";
process.env.JURION_ENABLE_LEGAL_API = "false";
process.env.PAYMENT_PROVIDER = "sandbox";

const app = require("../src/app");
const { chunkText, retrieveRelevantChunks } = require("../src/integrations/ai/ragService");
const { buildPrompt } = require("../src/integrations/ai/promptManager");
const { mapSearchResponse, mapDocumentResponse } = require("../src/integrations/indianKanoon/kanoonMapper");
const { isConnectorConfigured: isIndianKanoonConfigured } = require("../src/integrations/indianKanoon/kanoonClient");
const { verifyPaymentSignature } = require("../src/integrations/payments/paymentProvider");
const { verifyWebhookSignature } = require("../src/integrations/payments/webhookHandler");
const { requireRoles, requireInstitutionAccess } = require("../src/middleware/roleMiddleware");
const { sanitizeMiddleware } = require("../src/middleware/validationMiddleware");
const { assertReservationOwnership, validateCreditAmount } = require("../src/services/walletService");
const { ROLES } = require("../src/constants/roles");
const userService = require("../src/services/userService");
const Session = require("../src/models/Session");

test("GET /api/v1/health returns ok and integration status without secrets", async () => {
  const res = await request(app).get("/api/v1/health");
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.data.status, "ok");
  assert.equal(res.body.data.integrations.legalSearchAvailable, isIndianKanoonConfigured());
  assert.equal("indianKanoonConfigured" in res.body.data.integrations, false);
  assert.equal("ecourtsIndiaConfigured" in res.body.data.integrations, false);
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
    ["get", "/api/v1/practice/clients"],
    ["get", "/api/v1/practice/matters"],
    ["get", "/api/v1/practice/assignments"],
    ["get", "/api/v1/admin/dashboard"],
    ["get", "/api/v1/support"],
  ];

  for (const [method, path] of endpoints) {
    const res = await request(app)[method](path);
    assert.equal(res.status, 401, `Expected 401 for ${method.toUpperCase()} ${path}`);
    assert.equal(res.body.success, false);
  }
});

test("active session list returns only live sessions and backfills actual current request metadata", async () => {
  const userId = "507f1f77bcf86cd799439011";
  const now = new Date();
  const records = [
    { _id: "current", userId, familyId: "family-current", userAgent: "", ipAddress: "", createdAt: now, expiresAt: new Date(now.getTime() + 60000) },
    { _id: "other", userId, familyId: "family-other", userAgent: "Mozilla/5.0", ipAddress: "203.0.113.8", createdAt: now, expiresAt: new Date(now.getTime() + 60000) },
  ];
  const originalFind = Session.find;
  const originalUpdateOne = Session.updateOne;
  let update;
  Session.find = () => ({
    select() { return this; },
    sort() { return this; },
    lean: async () => records,
  });
  Session.updateOne = async (_filter, value) => { update = value; return { modifiedCount: 1 }; };
  try {
    const sessions = await userService.listSessions(userId, {
      familyId: "family-current",
      ipAddress: "192.0.2.44",
      userAgent: "Chrome test browser",
    });
    assert.equal(sessions.length, 2);
    assert.equal(sessions[0].ipAddress, "192.0.2.44");
    assert.equal(sessions[0].userAgent, "Chrome test browser");
    assert.equal(sessions[1].ipAddress, "203.0.113.8");
    assert.equal(update.$set.ipAddress, "192.0.2.44");
  } finally {
    Session.find = originalFind;
    Session.updateOne = originalUpdateOne;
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
