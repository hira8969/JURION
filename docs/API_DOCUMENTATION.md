# JURION REST API Documentation (`/api/v1`)

Interactive OpenAPI 3.0 JSON specification is served at `GET /api/v1/docs`.

## Response Envelope
All responses follow:
```json
{
  "success": true,
  "message": "...",
  "data": {},
  "requestId": "uuid"
}
```

## Endpoint Groups
- **Public**: `GET /health`, `GET /public/pricing`, `POST /public/demo-enquiry`, `GET /docs`
- **Auth**: `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/verify-email`, `POST /auth/forgot-password`, `POST /auth/reset-password`
- **Users**: `GET /users/me`, `PATCH /users/me`, `DELETE /users/me`, `GET /users/me/sessions`, `POST /users/me/sessions/revoke-all`, `GET /users/me/notifications`
- **Research (Indian Kanoon)**: `POST /research/search`, `GET /research/history`, `GET /research/saved`, `POST /research/saved`, `DELETE /research/saved/:id`, `GET /research/documents/:id{,/original,/fragments,/metadata}`
- **JURION AI**: `POST /ai/ask`, `POST /ai/analyse-document` (multipart/form-data or JSON), `POST /ai/compare-cases`, `GET /ai/conversations`
- **Practice management (Advocates & Law Students)**: `GET/POST /practice/clients`, `PATCH /practice/clients/:id`, `GET/POST /practice/matters`, `PATCH /practice/matters/:id`, `GET/POST /practice/assignments`, `PATCH /practice/assignments/:id/progress`, `PATCH /practice/assignments/:id/submission`, `PATCH /practice/assignments/:id/review`. Client and matter records are scoped to their advocate. Assignments are visible to their advocate and assigned student.
- **Wallet**: `GET /wallet`, `GET /wallet/transactions`, `GET /wallet/packages`, `POST /wallet/reservations`, `POST /wallet/reservations/:id/settle`, `POST /wallet/reservations/:id/release`
- **Payments**: `POST /payments/create-order`, `POST /payments/verify`, `POST /payments/webhook`, `GET /payments/invoices`, `POST /payments/refunds`
- **Institutions**: `POST /institutions`, `POST /institutions/invitations/accept`, `GET /institutions/:id`, `GET /institutions/:id/members`, `POST /institutions/:id/invitations`, `PATCH /institutions/:id/members/:memberId`, `GET /institutions/:id/departments`, `POST /institutions/:id/departments`, `GET /institutions/:id/analytics`
- **Super Admin**: `GET /admin/dashboard`, `GET /admin/users`, `PATCH /admin/users/:id`, `GET /admin/institutions`, `GET/POST/PATCH /admin/credit-packages`, `GET /admin/tariffs`, `PUT /admin/tariffs/:operation`, `GET /admin/transactions`, `GET /admin/payments`, `GET /admin/refunds`, `PATCH /admin/refunds/:id`, `GET /admin/monitoring`, `GET/POST /admin/coupons`, `GET /admin/audit-logs`, `GET/PUT /admin/settings`, `GET /admin/enquiries`
- **Support**: `GET /support`, `POST /support`, `POST /support/:id/reply`

