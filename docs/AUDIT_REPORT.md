# JURION Project Audit Report

## 1. Current Folder Structure (Pre-Migration)
```text
d:\JURION\
├── .env.example
├── .gitignore
├── AGENTS.md
├── ARCHITECTURE.md
├── README.md
├── eslint.config.mjs
├── next-env.d.ts
├── next.config.ts
├── package.json
├── package-lock.json
├── tsconfig.json
├── public/
│   ├── file.svg
│   ├── globe.svg
│   ├── logo-inverse.png
│   ├── logo.PNG
│   ├── next.svg
│   ├── supreme-court-india.png
│   ├── vercel.svg
│   └── window.svg
└── src/
    ├── app/
    │   ├── favicon.ico
    │   ├── globals.css
    │   ├── layout.tsx
    │   ├── page.tsx
    │   ├── workspace/page.tsx
    │   └── api/v1/
    │       ├── health/route.ts
    │       └── legal/
    │           ├── search/route.ts
    │           └── documents/[id]/
    │               ├── route.ts
    │               ├── fragments/route.ts
    │               ├── metadata/route.ts
    │               └── original/route.ts
    ├── components/
    │   └── search-panel.tsx
    └── lib/
        └── indian-kanoon.ts
```

## 2. Existing Frontend Architecture
- **Framework**: Next.js `16.4.6` (App Router) with React `19.3.0` and TypeScript `^5`.
- **Styling**: Single monolithic `src/app/globals.css` (1,945 lines) with `@import "tailwindcss";` at the top, followed by custom CSS variables (`--navy: #082653`, `--deep-navy: #061a38`, `--red: #d51f2a`, `--ink: #17243a`, `--paper: #f5f7fa`, `--white: #fff`) and custom class selectors.
- **Pages**: Only `/` (`src/app/page.tsx`) and `/workspace` (`src/app/workspace/page.tsx`) exist.

## 3. Existing Backend Architecture
- **Runtime**: Next.js Route Handlers under `src/app/api/v1/`.
- **Endpoints**: `GET /api/v1/health`, `GET /api/v1/legal/search`, and `GET /api/v1/legal/documents/[id]{,/original,/fragments,/metadata}`.
- **Connector**: `src/lib/indian-kanoon.ts` implements server-side token forwarding, 12s timeout, 3 retries with `Retry-After` support, in-process IP rate limiting (20 req/min), and structured JSON logging with INR cost estimates. Disabled by default (`JURION_ENABLE_LEGAL_API=false`).
- **Database / Auth / Payments / AI**: None implemented.

## 4. Existing Dependencies
- `next`: `16.4.6`
- `react`: `19.3.0`
- `react-dom`: `19.3.0`
- Dev: `tailwindcss` `4.3.3`, `@tailwindcss/turbopack` `4.3.3`, `typescript` `^5`, `eslint` `^9`, `eslint-config-next` `16.4.6`.

## 5. Existing UI Components
- `Header` & `Footer` & `Brand` (inline in `src/app/page.tsx`)
- `SearchPanel` (`src/components/search-panel.tsx`) — query input, suggestion chips, loading/error states, result cards linking to `indiankanoon.org/doc/{id}/`.
- Approved landing sections: Hero (with `supreme-court-india.png`), Case Law Search strip, 6-card Feature Grid, Dark AI Preview card, 5-tier Credit Pricing grid, Institutional Solutions dark banner, FAQ accordion, Closing CTA.

## 6. Missing Modules
1. Separate `backend/` Express + MongoDB/Mongoose REST API server.
2. Separate `frontend/` React (JavaScript ES6+) + React Router + Axios + Normal CSS application.
3. Authentication & RBAC (JWT access + refresh token rotation, email verification, password reset, 11 roles).
4. MongoDB schemas (Users, Institutions, Departments, Invitations, Wallets, WalletTransactions, CreditPackages, CreditTariffs, CreditReservations, Payments, Refunds, Invoices, ResearchHistory, SavedJudgments, AIConversations, AIUsageLogs, APIUsageLogs, Coupons, SupportTickets, Notifications, AuditLogs, SystemSettings, DemoEnquiries).
5. Dual-ledger Credit Wallet & Payment Gateway abstraction (with atomic reservations, settlement, release, webhook verification).
6. JURION AI & RAG engine (chunking, embeddings/vector retrieval, prompt management, source verification, token/cost tracking).
7. Full Public Website (20 pages), User Application (16 modules), Institutional Portal (TEAMS/CAMPUS/ENTERPRISE), Super Admin Panel (22 modules).
8. React Native mobile app (`mobile/`) sharing the `/api/v1` backend.
9. Automated test suites and full documentation suite.

## 7. Required Refactoring
- Preserve the existing root Next.js foundation untouched so current imports and working files are not broken.
- Extract the approved UI and `globals.css` design system into `frontend/src/styles/` (`variables.css`, `global.css`, `typography.css`, `responsive.css`, component CSS) removing `@import "tailwindcss";` and converting `.tsx` components to modular `.jsx` components.
- Migrate the Indian Kanoon connector logic from `src/lib/indian-kanoon.ts` into `backend/src/integrations/indianKanoon/` in pure JavaScript (ES Modules/CommonJS) backed by MongoDB usage logging and Redis/in-memory rate limiting.

## 8. Development Sequence
1. Monorepo structure & documentation setup.
2. Backend core: config, MongoDB connection, Mongoose schemas, middleware, auth & RBAC.
3. Backend integrations: Indian Kanoon connector, AI/RAG engine, Payment gateway & dual-ledger Wallet.
4. Backend domain APIs: Research, Institutions, Admin, Support, Public, Swagger/OpenAPI.
5. Frontend design system, config, services, layouts, and reusable components.
6. Frontend Public, Auth, User, Institutional, and Admin pages.
7. React Native mobile application (`mobile/`).
8. Automated testing, build verification, and final documentation.

