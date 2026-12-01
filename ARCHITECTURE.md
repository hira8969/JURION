# JURION Foundation Plan

## System architecture

```text
Next.js web (public site + authenticated workspace)
          │ same-origin, authenticated JSON APIs
          ▼
Application service boundary (Next.js route handlers in this foundation)
  ├─ JURION Indian Kanoon Connector ── HTTPS ── Indian Kanoon API
  ├─ Credit ledger / payment-provider adapter (not enabled in this foundation)
  ├─ AI provider + retrieval adapter (not enabled in this foundation)
  └─ Audit, metering, rate-limit and tenant authorization boundaries
          │
          ▼
PostgreSQL (source of truth) · Redis (rate limits/cache/jobs) · private object storage
```

The web, Android, and iOS clients must call the same versioned backend API. This
initial web foundation keeps an explicit service boundary and server-only
Indian Kanoon connector; PostgreSQL, Redis, payment, AI, and mobile deployment
remain separate milestones, not simulated production capabilities.

The current connector is disabled by default and is permitted only for local
development credential tests. Its rate limiter and cost estimates are
in-process and non-persistent; production enablement is explicitly blocked
until authentication, a shared Redis limiter, persistent usage ledger,
monitoring, and written commercial-use approval exist.

## Data model

Use UUID primary keys, UTC timestamps, foreign keys, and tenant-scoped access
checks. Store money as integer paise and credits as integer units.

| Entity | Important fields / constraints |
| --- | --- |
| users | id, email (unique), password_hash, name, status |
| organizations | id, name, type, status |
| memberships | organization_id, user_id, role, department_id; unique organization/user |
| departments | id, organization_id, name |
| wallets | id, owner_user_id XOR owner_organization_id, balance; one per owner |
| credit_packages | id, name, price_paise, credits, bonus_credits, active |
| credit_tariffs | id, operation, credits, effective_from, edited_by |
| wallet_transactions | id, wallet_id, type, credits, reference, idempotency_key; append-only |
| credit_reservations | id, wallet_id, operation_id, reserved_credits, status |
| payments | id, wallet_id, provider_reference, amount_paise, status |
| refunds | id, payment_id, amount_paise, status, reason |
| research_events | id, user_id, organization_id, operation, provider, status, cost_paise, request_id |
| saved_documents | user_id, provider, document_id, title, created_at |
| research_workspaces | id, owner_id, organization_id, name |
| support_tickets | id, user_id, organization_id, subject, status |
| audit_logs | id, actor_id, organization_id, action, resource, created_at |

Never store payment-card data. Keep provider rupee cost records separate from
customer credit ledger entries. Legal document contents and uploads are
confidential, access-controlled, and retained only under an explicit policy.

## API architecture

Version public endpoints under `/api/v1`; all production operations require
authentication, authorization, input validation, rate limiting, request IDs,
and structured audit/metering. The initial connector route is a clearly marked
credential-dependent foundation, not a claim of a verified live integration.

| Method and route | Purpose |
| --- | --- |
| GET `/api/v1/health` | Readiness without exposing configuration or secrets |
| GET `/api/v1/legal/search?q=&page=` | Search, pass page number through to upstream |
| GET `/api/v1/legal/documents/{id}` | Retrieve a judgment |
| GET `/api/v1/legal/documents/{id}/original` | Retrieve upstream original document |
| GET `/api/v1/legal/documents/{id}/fragments?q=` | Retrieve matching fragments |
| GET `/api/v1/legal/documents/{id}/metadata` | Retrieve document metadata |
| GET `/api/v1/wallet` | Wallet balance and recent ledger entries |
| POST `/api/v1/wallet/reservations` | Atomically reserve estimated credits with idempotency key |
| POST `/api/v1/wallet/reservations/{id}/settle` | Settle actual charge only after success, release remainder |
| POST `/api/v1/wallet/reservations/{id}/release` | Release reservation after failure/cancellation |

Connector requests use the official `Authorization: Token …` header on the
server, bounded timeouts, limited retries for transient errors, upstream
`Retry-After` handling, pagination, and cost/latency/status logging. Do not cache
unless the applicable API licence permits it. Preserve required source
attribution and link users to the upstream source. Commercial-use permission
must be confirmed in writing before launch.

## Credit calculation and safety

Package price and credit quantity are editable records, never frontend
constants in production. Initial proposals: Mini ₹99/750; Starter ₹199/1,600;
Professional ₹499/4,400; Advanced ₹999/9,500; Power ₹1,999/20,000.
Convert rupees to integer paise. Show the operation tariff and estimated
customer-credit charge before execution. Reserve credits atomically; settle
only after verified operation success; release the entire reservation on
failure or cancellation. Payment crediting occurs only after a signed,
server-verified provider event and idempotent ledger write. Refunds use a
separate audited compensating transaction. No frontend callback can confirm
payment or fabricate a successful operation.

## Screen-by-screen UI plan

| Surface | Screens |
| --- | --- |
| Public web | Home, About, Legal Research, JURION AI, Features, Advocates, Students, Law Firms, Universities, Institutional Solutions, Pricing, Demo, Contact, Blog, Help, FAQ, Privacy, Terms, Refund, Disclaimer |
| Account | Sign in, registration, recovery, profile, settings, support |
| Research workspace | Overview, legal search/results, judgment viewer, AI assistant, judgment/document analysis, case comparison, citation research, saved judgments, workspace, history |
| Wallet | Balance, packages, estimate/confirmation, transactions, invoices |
| Institution | Organization overview, users/invitations, departments/roles, allocation, analytics, invoices, top-ups |
| Administration | Users/organizations, packages/tariffs, transactions/payments/refunds, provider monitoring, AI spend, revenue/profitability, coupons, support, CMS, audit, settings |
| Mobile (shared API) | Splash/onboarding, auth, home, search/results/viewer, AI, document analysis, saved cases, wallet/packages/transactions, notifications, profile/settings |

The first web deliverable is a responsive branded public landing page and
working dashboard shell with explicit unavailable-service states. It is not a
substitute for the complete account, institutional, payment, AI, or mobile
milestones.

## Milestones

1. Brand system, responsive website, navigation, pricing and legal-content shell.
2. Authentication, authorization, user dashboard and tenant-aware backend.
3. Indian Kanoon connector, usage metering, source attribution and credential-backed tests.
4. Retrieval, AI-provider abstraction, citations and legal-answer verification.
5. Append-only wallet ledger, reservations, payment verification and refunds.
6. Institutional organizations, roles, allocations, reporting and enquiries.
7. Android/iOS clients, secure storage, biometric auth and store-compliant payments.
8. Admin portal, configurable tariffs/packages and financial/provider analytics.
9. Security review, privacy/deletion, resilience, backups, load tests and production deployment.

Each milestone has its own acceptance tests. Indian Kanoon integration is not
complete until tested with valid authorized credentials; without them, show
the integration as unavailable and never return fabricated legal results.
