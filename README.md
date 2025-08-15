# MTN MoMo Mini App (Sandbox)

A full-stack demo app that integrates with **MTN Mobile Money (MoMo) Sandbox** to:
- **Request a payment** (Collection API)
- **Send a payment** (Disbursement API)
- **View transaction history** (locally stored)
- **Check transaction status**

This is sized for a **junior software engineering** interview demo: clear code, secure config, and a 5-minute walkthrough.

---

## Architecture

- **Frontend:** Vanilla HTML/CSS/JS (fetch API) – simple and lightweight for easy demo.
- **Backend:** Node.js + Express + Axios
- **Storage:** SQLite (file-based) via `sqlite3` – stores users and transactions locally.
- **Auth (demo):** Minimal mock login (email+password stored hashed) for demo only.
- **MTN MoMo:** Uses **Sandbox** endpoints with API User & API Key + Subscription Keys.
  - Implements **Collection** (request-to-pay) and **Disbursement** (transfer) flows.

> ⚠️ Do **NOT** use this code in production without a full security review (proper auth, HTTPS, secrets management, validation, rate limiting, etc.).

---

## Quick Start

### 0) Prerequisites
- Node.js 18+ and npm
- (Optional) Docker if you want to run with Docker Compose
- MTN MoMo **Sandbox** credentials (free): create an account at momodeveloper.mtn.com

### 1) Clone & Install
```bash
cd backend
npm install
```

### 2) Configure Environment
Copy `.env.example` to `.env` and fill in your credentials:
```
cp .env.example .env
```

| Variable | Description |
|---|---|
| `PORT` | Backend port (default 4000) |
| `CORS_ORIGIN` | Frontend origin, e.g. `http://localhost:5500` |
| `MOMO_ENVIRONMENT` | `sandbox` |
| `MOMO_TARGET_ENV` | `sandbox` or `production` when you switch |
| `MOMO_BASE_URL` | `https://sandbox.momodeveloper.mtn.com` |
| `MOMO_COLLECTION_SUB_KEY` | Subscription key for **Collection** |
| `MOMO_DISBURSE_SUB_KEY` | Subscription key for **Disbursement** |
| `MOMO_API_USER` | API User (UUID) |
| `MOMO_API_KEY` | API Key (password-like) |
| `MOMO_CURRENCY` | e.g. `ZAR` or `UGX` depending on your market |
| `CALLBACK_HOST` | Your backend public URL for callbacks (use `http://localhost:4000` for demo) |

### 3) Run the Backend
```bash
npm run dev
```
This starts the API at `http://localhost:4000`.

### 4) Open the Frontend
You can open `frontend/index.html` directly in your browser or serve it with a simple server:
```bash
# from project root
python3 -m http.server 5500
# then visit http://localhost:5500/frontend/
```
If you use a different port, update `CORS_ORIGIN` in `.env`.

---

## API Endpoints (Backend)

Base URL: `http://localhost:4000/api`

- `POST /auth/register` → create demo user: `{email, password}`
- `POST /auth/login` → authenticate: `{email, password}`
- `GET  /token/:service` → get MTN token; `service` in `collection|disbursement`
- `POST /pay/request` → **Collection** RequestToPay: `{amount, currency, payer}`
- `POST /pay/send` → **Disbursement** Transfer: `{amount, currency, payee}`
- `GET  /transactions` → list local transactions
- `GET  /status/:referenceId` → fetch transaction status from MoMo

> For Sandbox, you usually need to **whitelist** your callback host or use polling. This demo **polls** status via `GET /status/:referenceId` for simplicity.

---

## Demo Flow (5 minutes)

1. Register and login (demo user).
2. Send a **Request to Pay** (Collection) to a mock MSISDN (e.g., `256774290781` for sandbox examples).
3. Check status; see it in **Transactions**.
4. Try a **Send Payment** (Disbursement) to a mock MSISDN.
5. Explain how you'd harden security and move to production.

---

## Run with Docker (optional)

```bash
docker compose up --build
```

---

## Notes for Interview

- You understand **OAuth-style token** retrieval and **secure headers** (subscription key + Basic auth).
- You handled **CORS**, **.env secrets**, and **error paths**.
- You separated **MoMo service logic** from **route handlers** for testability.
- You used **SQLite** for a quick, portable demo DB.

---

## License

MIT
