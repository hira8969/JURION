# JURION Development Guide

## Folder Responsibilities
- `backend/src/config/`: Central configuration (`appConfig.js`, `pricingConfig.js`, `creditConfig.js`, `aiConfig.js`, `paymentConfig.js`, `apiConfig.js`).
- `backend/src/models/`: Mongoose schemas.
- `backend/src/services/`: Business logic and database queries.
- `backend/src/controllers/`: HTTP request/response handling.
- `backend/src/integrations/`: Provider adapters (`indianKanoon/`, `ai/`, `payments/`).
- `frontend/src/styles/`: Normal CSS design system (`variables.css`, `global.css`, `typography.css`, `responsive.css`, `components/`).
- `frontend/src/config/`: Central frontend branding, navigation, pricing, and feature toggles.
- `frontend/src/services/`: Axios API clients.

## Common Customisations
- **Modify Pricing or Tariffs**: Use the Super Admin Panel (`/admin/packages`, `/admin/tariffs`) to update MongoDB records without editing code. Default seed values live in `backend/src/config/pricingConfig.js` and `creditConfig.js`.
- **AI Provider Support**: Only `openai` and `sandbox` are currently implemented in `backend/src/integrations/ai/aiProvider.js`. Add and validate a provider adapter before selecting any other value.
- **Enable Live Indian Kanoon**: Obtain written commercial-use approval, then set `INDIANKANOON_API_TOKEN` and `JURION_ENABLE_LEGAL_API=true` in `backend/.env`.

