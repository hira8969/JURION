# JURION Database Architecture (MongoDB & Mongoose)

All collections use Mongoose timestamps (`createdAt`, `updatedAt`), strict schema validation, and explicit indexes.

## Core Collections
- **users**: Account identity, hashed password (`select: false`), RBAC `role`, `institutionId`, `departmentId`, institutional credit limits, verification/reset token hashes.
- **sessions**: Refresh token hashes, `familyId` for token rotation & reuse detection, IP/User-Agent, revocation timestamps.
- **institutions**: Organisation profile (`JURION_TEAMS`, `JURION_CAMPUS`, `JURION_ENTERPRISE`), `ownerId`, `gstin`, `seatLimit`.
- **departments**: Tenant-scoped departments with `monthlyCreditBudget`.
- **invitations**: Hashed invite tokens, target role, and expiry.
- **wallets**: One wallet per individual user (`ownerType: "user"`) or institution (`ownerType: "institution"`). Tracks `availableCredits`, `reservedCredits`, `bonusCredits`, and lifetime totals.
- **wallettransactions**: Append-only credit ledger with unique `transactionId` and `idempotencyKey`.
- **creditreservations**: Atomic pre-execution reservations (`reserved` -> `settled` or `released`).
- **creditpackages** & **credittariffs**: Database-driven pricing and operation credit charges editable via Super Admin.
- **payments**, **refunds**, **invoices**, **coupons**: Payment gateway orders, signature verification records, GST invoices, and audited refunds.
- **researchhistory**, **savedjudgments**, **aiconversations**: User research state and bookmarks.
- **aiusagelogs** & **apiusagelogs**: Internal INR paise expenditure ledger separate from customer credit ledger.
- **supporttickets**, **notifications**, **auditlogs**, **systemsettings**, **demoenquiries**: Operations, governance, and CMS/settings.

