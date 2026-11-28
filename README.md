# SpendSense AI — AI-powered personal expense tracker

Next.js 14 (App Router) · MongoDB · Pollinations AI (free, no key) · Recharts · jsPDF. Deploys to Vercel as-is.

## Features
- Email/password login (JWT cookie for web, Bearer token for the Android app)
- Add income/expenses manually or in plain English ("Dinner 1200 with Aarav and Meera split equally")
- **Splits:** equally / by percentage / by shares / exact amounts, by person or number of guests; "who paid" support
- **People:** add family & friends, track money given/received, split balances, one-tap settle up
- **Calendar & autopays:** daily/weekly/monthly/yearly schedules post automatically (on app open + daily Vercel cron)
- **Budgets** with month-end projection
- **Dashboard:** donut by category, daily spend, income vs spend, upcoming autopays, AI insights
- **AI chat:** "What was my last month spend?" answered from your own data (Pollinations; falls back to a local engine if the AI is unreachable)
- **ML (pure JS, runs on Vercel):** Random Forest, Ridge regression, exponential smoothing, weekday-seasonal; backtested on the last 14 days, best two averaged into a 30-day forecast; robust (MAD) anomaly detection
- **AI-written statements:** bank-statement layout (header, customer ID, masked account no., running balance, footer, page numbers), unique per user, downloadable as PDF / CSV / JSON
- Light/dark theme, responsive (sidebar on desktop, bottom tabs on mobile), installable PWA
- **Mobile hook:** `POST /api/ingest` parses bank SMS/notification text ("Rs.2,000 debited…") into transactions, with de-duplication

## Run locally
```bash
npm install
cp .env.example .env.local     # optional: without MONGODB_URI it runs in in-memory preview mode
npm run dev                    # http://localhost:3000
npm test                       # offline logic self-test
```
Settings → "Load sample data" fills charts and forecasts.

## Deploy (GitHub → Vercel)
1. Create a free MongoDB Atlas M0 cluster, add a DB user, allow network access `0.0.0.0/0`, copy the connection string.
2. Push this folder to GitHub, import it in Vercel.
3. Add env vars: `MONGODB_URI`, `AUTH_SECRET` (long random string). Optional: `POLLINATIONS_API_KEY`, `OPENAI_COMPAT_*` (second free router), `CRON_SECRET`.
4. Deploy. Check `/api/health` — it should say `database: mongodb`.

## API for the Android app
- `POST /api/auth/login {email,password}` → `{token}` (or Settings → *Generate device token*, valid 1 year)
- Send `Authorization: Bearer <token>` on every call
- `POST /api/ingest {"text": "<sms or notification text>", "timestamp": ms}` → 201 created / 200 duplicate / 422 not a transaction
- `GET /api/bootstrap` returns everything for the signed-in user; CRUD at `/api/expenses`, `/api/people`, `/api/ledger`, `/api/recurring`, `/api/budgets`
