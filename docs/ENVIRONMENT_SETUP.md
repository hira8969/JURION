# Environment Setup

## Requirements

- Node.js 20 or later and npm
- MongoDB for persistent development data (optional locally; development falls
  back to an ephemeral MongoDB memory server)
- Expo Go or an Android/iOS development environment for mobile work

## Backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm run dev
```

The API listens on `http://localhost:5000/api/v1`. Update `MONGO_URI` in the
local `.env` to persist data. The memory fallback is discarded when the
backend stops.

## Web app

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api/v1` requests to port 5000.

## Mobile app

```powershell
cd mobile
npm install
npm start
```

The mobile client reads the shared API base URL from `mobile/src/services/apiClient.js`.
For a physical device, point it at a backend address reachable from that device;
`localhost` on a phone refers to the phone itself.

## Provider configuration

The backend loads `backend/.env`. Keep credentials server-side. AI defaults to
sandbox mode. To use OpenAI, set `AI_PROVIDER=openai` and `OPENAI_API_KEY`;
`OPENAI_MODEL` is optional and defaults to `gpt-6-luna`. To use Google Gemini,
set `AI_PROVIDER=gemini` and `GEMINI_API_KEY`; `GEMINI_MODEL` is optional and
defaults to `gemini-3.8-flash`. The older `AI_API_KEY` variable is supported
when paired with the matching explicit `AI_PROVIDER`. Never paste API keys into
chat or frontend environment variables. To use Razorpay, set
`PAYMENT_PROVIDER=razorpay` and the three Razorpay credentials listed in
`.env.example`.

Set `AI_PROVIDER=auto` to enable task-based model routing. With both provider
keys configured, document and case-comparison tasks prefer the configured
long-context model, while other legal questions use the alternate model. If
only one key is configured, the router uses that model for every task. Routing
and fallback stay on the backend.

Indian Kanoon access requires an authorized token and verified commercial
permission. To enable legal case search and AI case-law retrieval, configure
`INDIANKANOON_API_TOKEN`, `JURION_ENABLE_LEGAL_API=true`, and set
`JURION_COMMERCIAL_APPROVAL_VERIFIED=true` only after written commercial
approval is confirmed. The connector requires all three settings in every
environment and makes no upstream calls before then. Search results are saved
to research history; AI can cite retrieved cases. Keep the token server-side.
Review licensing, attribution, authentication, shared rate limiting, and
persistent usage accounting before production use.

The case-search integration is configured only on the backend. Set
`ECOURTSINDIA_API_TOKEN` and `ECOURTSINDIA_ENABLED=true` to enable the partner
connection. The backend selects the search source; browser requests and public
health responses use generic legal-search names. The integration uses the
partner's v2 case-search API and Bearer token authentication. Partner API usage
may be billed separately from JURION credits. Keep the token server-side.
