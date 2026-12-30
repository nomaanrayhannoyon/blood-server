# VitalDrop Server

Express.js + MongoDB/Mongoose API for the VitalDrop Blood Donation Application.

## Requirements

- Node.js 18+
- MongoDB running on `mongodb://localhost:27017/vitaldrop` (or a remote `MONGODB_URI`)

## Setup

```bash
cd server
npm install
cp .env.example .env   # fill in your own values
npm run dev            # http://localhost:5000
```

Production build:

```bash
npm run build          # emits dist/
npm start              # node dist/app.js
npm run lint
npm run typecheck      # tsc --noEmit
npm test               # integration tests (requires server + MongoDB running)
```

## Environment Variables

| Variable | Description |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign httpOnly auth cookies |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `PORT` | Server port (default `5000`) |
| `CORS_ORIGIN` | Allowed frontend origin (default `http://localhost:3000`) |
| `STRIPE_SECRET_KEY` | Real Stripe secret key (`sk_test_...`) — required for checkout |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret (`whsec_...`) |
| `STRIPE_SUCCESS_URL` | Redirect after successful payment |
| `STRIPE_CANCEL_URL` | Redirect after cancelled payment |
| `BETTER_AUTH_SECRET` | Secret for Better Auth session API |
| `BETTER_AUTH_URL` | Base URL for Better Auth |
| `OPENAI_API_KEY` | Optional: enables OpenAI answers in the chatbot (falls back to built-in knowledge base) |

> Never commit `.env` or real credentials. Placeholder Stripe keys will cause
> `/api/payments/checkout` to return `503` with a clear configuration message.

## Authentication

- Registration (`POST /api/auth/register`) hashes passwords with bcrypt and creates a `donor` account.
- Login (`POST /api/auth/login`) validates with bcrypt and sets an `httpOnly`, `SameSite=Lax` `auth_token` JWT cookie.
- `GET /api/auth/me`, `POST /api/auth/logout`.
- Every protected middleware checks the current user in MongoDB so role changes and account blocks take effect immediately.
- Better Auth's official MongoDB adapter is also mounted at `/api/better-auth/*`.

## API Overview

| Method & Path | Access | Description |
| --- | --- | --- |
| `GET /api/health` | Public | Server + MongoDB status |
| `POST /api/auth/register`, `/login`, `/logout` | Public | Authentication |
| `GET /api/auth/me` | Auth | Current user |
| `GET /api/donation-requests`, `/:id` | Public | Filter (`status`, `bloodGroup`, `district`, `upazila`, `mine`) + pagination |
| `POST /api/donation-requests` | Donor/Volunteer/Admin | Create request |
| `PATCH /api/donation-requests/:id` | Auth + ownership/role | Edit details or transition status |
| `DELETE /api/donation-requests/:id` | Owner/Admin | Delete request |
| `GET /api/donors`, `/api/donors/search`, `/:id` | Public | Donor search with pagination |
| `GET /api/funding` | Public | Funding records |
| `POST /api/funding` | Admin | Create funding campaign |
| `POST /api/payments/checkout` | Auth | Create Stripe Checkout Session |
| `GET /api/payments/verify/:sessionId` | Auth | Verify session directly with Stripe |
| `GET /api/payments/history` | Auth | Caller's payment records |
| `POST /api/payments/webhook` | Public (Stripe signed) | Idempotent payment status + funding record creation |
| `GET /api/users` | Admin | Paginated user list |
| `PATCH /api/users/:id/block`, `/:id/role` | Admin | Block/unblock and role management |
| `PATCH /api/users/profile` | Auth | Self profile updates |
| `GET /api/statistics` | Admin | Aggregated platform stats |
| `POST /api/chatbot/message`, `GET /api/chatbot/history` | Public | AI blood donation assistant |

## Stripe Webhook (local testing)

```bash
stripe listen --forward-to localhost:5000/api/payments/webhook
```

Copy the printed `whsec_...` into `STRIPE_WEBHOOK_SECRET`. Payment confirmation is
never trusted from the browser; status is verified via the webhook and server-side
session retrieval. Duplicate sessions are protected by a unique index on
`stripePaymentId` and idempotent funding record upserts.

## Promoting the first admin

Register normally, then promote a user from an existing admin via
`POST /api/admin/promote` with `{"userId": "<id>"}`, or set `role: "admin"` directly
in MongoDB for the initial bootstrap user.
