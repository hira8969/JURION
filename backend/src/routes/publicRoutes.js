const express = require("express");
const publicController = require("../controllers/publicController");
const { validateBody } = require("../middleware/validationMiddleware");
const { validateDemoEnquiry } = require("../validators/authValidators");

const router = express.Router();

router.get("/health", publicController.health);
router.get("/ready", publicController.readiness);
router.get("/public/pricing", publicController.getPricing);
router.post("/public/demo-enquiry", validateBody(validateDemoEnquiry), publicController.submitDemoEnquiry);

router.get("/docs", (_req, res) => {
  res.json({
    openapi: "3.0.3",
    info: {
      title: "JURION LegalTech Platform API",
      version: "1.0.0",
      description: "Central REST API for JURION Web, Institutional Portal, Super Admin, and Mobile clients.",
    },
    servers: [{ url: "/api/v1" }],
    paths: {
      "/ready": { get: { summary: "Dependency readiness for load balancers" } },
      "/health": { get: { summary: "API health & integration status" } },
      "/auth/register": { post: { summary: "Register individual, advocate, or law student account" } },
      "/auth/login": { post: { summary: "Authenticate and issue JWT access + refresh tokens" } },
      "/auth/refresh": { post: { summary: "Rotate refresh token and issue new access token" } },
      "/users/me": { get: { summary: "Get current user profile" }, patch: { summary: "Update profile" } },
      "/research/search": { post: { summary: "Search Indian case law through JURION legal search" } },
      "/ai/ask": { post: { summary: "Ask source-grounded JURION AI legal question" } },
      "/ai/analyse-document": { post: { summary: "Analyse uploaded legal document with RAG" } },
      "/ai/compare-cases": { post: { summary: "Compare two judgments" } },
      "/practice/clients": {
        get: { summary: "List advocate-owned clients" },
        post: { summary: "Create a client record for an advocate" },
      },
      "/practice/clients/{id}": { patch: { summary: "Update an advocate-owned client" } },
      "/practice/matters": {
        get: { summary: "List advocate-owned matters" },
        post: { summary: "Create a matter linked to an advocate-owned client" },
      },
      "/practice/matters/{id}": { patch: { summary: "Update an advocate-owned matter" } },
      "/practice/assignments": {
        get: { summary: "List assignments for the authenticated advocate or law student" },
        post: { summary: "Assign work to an active law student" },
      },
      "/practice/assignments/{id}/progress": { patch: { summary: "Mark an assigned task in progress" } },
      "/practice/assignments/{id}/submission": { patch: { summary: "Submit student work for review" } },
      "/practice/assignments/{id}/review": { patch: { summary: "Approve a submission or request revisions" } },
      "/wallet": { get: { summary: "Get wallet balance and recent transactions" } },
      "/payments/create-order": { post: { summary: "Create payment gateway order for credit pack" } },
      "/payments/verify": { post: { summary: "Verify payment signature and credit wallet" } },
      "/institutions": { post: { summary: "Register institutional organization (TEAMS/CAMPUS/ENTERPRISE)" } },
      "/admin/dashboard": { get: { summary: "Super Admin KPI & expenditure analytics" } },
    },
  });
});

module.exports = router;

