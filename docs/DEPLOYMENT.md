# JURION Deployment Guide

## Production Checklist
1. Set `NODE_ENV=production` in `backend/.env`.
2. Configure distinct, strong 64+ character `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`.
3. Configure `MONGO_URI` for a persistent MongoDB Atlas or managed replica set; production startup requires a replica set because wallet/payment updates use transactions.
4. Set `CORS_ORIGINS` to your production frontend domain(s).
5. Configure `PAYMENT_PROVIDER=razorpay` with live `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`.
6. Configure `AI_PROVIDER=openai` with `OPENAI_API_KEY`, or `AI_PROVIDER=gemini` with `GEMINI_API_KEY`. Keep keys in the server-side secret manager.
7. Verify written commercial-use approval for Indian Kanoon before setting `JURION_ENABLE_LEGAL_API=true` and `JURION_COMMERCIAL_APPROVAL_VERIFIED=true`.
8. Production signup is currently unavailable because transactional email delivery is not implemented. Do not set `PUBLIC_SIGNUP_ENABLED=true`; startup rejects that configuration until a delivery adapter is added.
9. Set `TRUST_PROXY=true` and `TRUST_PROXY_HOPS` to the exact number of trusted reverse proxies in front of Node when deployed behind a load balancer; leave proxy trust disabled for direct exposure.
10. Configure Redis for shared rate-limit and cache state when running multiple application instances. `/api/v1/health` is liveness; `/api/v1/ready` checks MongoDB and configured Redis connectivity.

Production startup rejects sandbox payments, weak/default JWT secrets, missing
MongoDB configuration, and incomplete enabled-provider credentials. This
configuration gate does not replace a security, licensing, or operational
readiness review.

## Current Backend Release Gates
- Production registration is disabled because email verification and password-reset messages do not yet have a delivery adapter. Startup rejects `PUBLIC_SIGNUP_ENABLED=true` until delivery code is implemented.
- MongoDB transactions for wallet, payment, and refund changes require a replica set. Local standalone MongoDB is suitable only for non-transactional development paths.
- Redis is optional for one instance. The current Express rate limiters use process memory; configure an external shared rate-limit store before horizontally scaling.
- Document uploads currently support plain text on local disk with a size limit. Object storage, malware scanning, retention automation, and OCR/PDF/Word extraction require follow-up implementation before storing client case files in production.
- The Indian Kanoon connector stays disabled until its token and documented commercial permission are supplied. OpenAI, Razorpay, Redis, and production MongoDB credentials must be configured in the deployment secret manager, not committed files.
- Refund processing currently reverses credits and records payment state. A live gateway refund call/reconciliation adapter is still required before treating an in-app refund as money returned to the customer.

## Build & Run
- **Frontend**: `cd frontend && npm run build` -> serve `frontend/dist` behind Nginx/CDN or static host.
- **Backend**: `cd backend && npm start` behind PM2, Docker, or a managed Node.js service.
