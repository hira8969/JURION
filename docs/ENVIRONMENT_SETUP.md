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

The backend loads `backend/.env`. Keep credentials server-side. The default AI
and payment adapters are sandbox-only. To use OpenAI, set `AI_PROVIDER=openai`,
`AI_API_KEY`, and `AI_MODEL`. To use Razorpay, set `PAYMENT_PROVIDER=razorpay`
and the three Razorpay credentials listed in `.env.example`.

Indian Kanoon access requires an authorized token and verified commercial
permission. The connector refuses requests when disabled or unconfigured.
Do not enable it in production until licensing, attribution, authentication,
shared rate limiting, and persistent usage accounting have been reviewed.
