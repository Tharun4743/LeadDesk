# LeadDesk CRM

[![Live Demo](https://img.shields.io/badge/Live%20Demo-leaddeskk.vercel.app-E51D3F?style=flat-square&logo=vercel)](https://leaddeskk.vercel.app/)
![Part 1 Core](https://img.shields.io/badge/Part%201-Core%20Build-E51D3F?style=flat-square)
![Part 2 Tests](https://img.shields.io/badge/Part%202-Tests%2014%2F14%20Passing-21804A?style=flat-square)
![Part 3 Bug Hunt](https://img.shields.io/badge/Part%203-Bug%20Hunt-2861B5?style=flat-square)
![Part 4 Scalability](https://img.shields.io/badge/Part%204-50k%2Fday%20Design-8B6BD6?style=flat-square)
![Part 5 README](https://img.shields.io/badge/Part%205-Setup%20%26%20AI%20Disclosure-159FAD?style=flat-square)
![Part X1 SOP-07](https://img.shields.io/badge/Part%20X1-SOP--07-986313?style=flat-square)
![Part X2 Automation](https://img.shields.io/badge/Part%20X2-Automation%20Flowchart-A15BC7?style=flat-square)
![Part X3 Ops](https://img.shields.io/badge/Part%20X3-Webhook%20%26%20Cron-E51D3F?style=flat-square)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=next.js)
![Neon PostgreSQL](https://img.shields.io/badge/Neon-PostgreSQL-00E599?style=flat-square&logo=postgresql&logoColor=000)

Centralized Lead Management & CRM web application built for the Cybersync Technologies Software Development assessment. LeadDesk captures public enquiries, enforces validation, 24-hour duplicate protection, honeypot and persistent IP rate limiting, auto-assigns leads via round-robin, supports role-scoped Admin and Employee workspaces, provides direct customer enquiry tracking, and runs automated follow-up/webhook/daily summary workflows.

## Features
- **Public Enquiry Form (`/`)** — Name, email, Indian 10-digit phone number, company, service, budget dropdown (server allowlist), and message.
- **Validation & Duplicate Protection** — Independent browser and server validation; rolling 24-hour email OR phone matching updates the existing lead instead of creating a duplicate.
- **Spam Protection** — Hidden honeypot field and persistent PostgreSQL IP rate limiting (`5` submissions per rolling hour via `rate_limit_records`).
- **Direct Customer Tracking (`/track-enquiry`)** — Public lookup by Enquiry ID (e.g. `LD-0005`) or registered email returning only safe public status and timeline events (no login or OTP required).
- **Admin & Employee Workspace (`/admin`, `/login`)** — `bcryptjs` password hashing, HMAC-SHA256 signed DB-backed sessions (`HttpOnly`, `SameSite=lax`, `Secure` in production), role-scoped navigation (`Users & Roles` and `Settings` restricted to Admin), search, filters, pagination, status history, notes, follow-ups, calendar, analytics, notifications, and CSV export API (`GET /api/leads/export` with formula-injection neutralization).
- **Auto-Assignment** — Round-robin assignment across `teams` / `team_members` / `assignment_rules` with `assignment_history` audit logging.
- **Automation & Operations** — Durable qualified-lead webhook outbox (`webhook_deliveries`) with retries, protected daily summary cron endpoint (`GET /api/cron/daily` with `CRON_SECRET`), and non-developer operations guide (`OPERATIONS.md`).
- **Global Theme Switcher** — Centralized `ThemeProvider` + `GlobalThemeSwitcher` with persistent Light/Dark mode (`localStorage`).

## Technology Stack
- **Frontend:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Lucide React
- **Backend:** Next.js Route Handlers (`src/app/api/**`)
- **Database:** Neon PostgreSQL (`@neondatabase/serverless`) — 53 base tables in `public` schema
- **Security:** `bcryptjs`, HMAC-SHA256 signed cookies, DB-backed sessions, persistent rate limiting
- **Testing:** Vitest (`v5.1.2`)
- **Integrations:** Outbound webhook (`LEAD_QUALIFIED_WEBHOOK_URL`), Telegram Bot API, Brevo Free Tier

## How to Run Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your values.
3. **Run database schema & migrations:**
   Apply `db/schema.sql` and migrations in `db/migrations/` to your Neon PostgreSQL database.
4. **Start the development server:**
   ```bash
   npm run dev
   ```
5. **Open the app:**
   - Public enquiry: `http://localhost:3000`
   - Public tracking: `http://localhost:3000/track-enquiry`
   - Login / Admin & Employee workspace: `http://localhost:3000/login`

## Scripts
- `npm run dev` — Start development server
- `npm run build` — Production build + TypeScript check
- `npm test` — Run Vitest automated test suite

## Environment Variables (Names Only)
```env
DATABASE_URL=
ADMIN_SESSION_SECRET=
CRON_SECRET=
LEAD_QUALIFIED_WEBHOOK_URL=
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
BREVO_API_KEY=
BREVO_SENDER_EMAIL=
BREVO_SENDER_NAME=
NODE_ENV=
```

## Telegram Bot Integration
- **Bot:** [@LeadDesk_Connect_Bot](https://t.me/LeadDesk_Connect_Bot)
- **Account Linking:** Users can generate a 15-minute one-time deep link from **Profile Settings** (`POST /api/telegram/link-token`) that opens `https://t.me/<TELEGRAM_BOT_USERNAME>?start=<token>`.
- **Alerts & Follow-ups:** Sends lead notifications and due follow-up reminders via the Telegram Bot API and processes incoming updates through `/api/telegram/webhook`.
- **Environment Variables:** `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `TELEGRAM_BOT_USERNAME` (optional, defaults to `LeadDesk_Connect_Bot`).

## Testing
Run the automated suite with:
```bash
npm test
```
Latest verified result: **6 test files passed, 14 tests passed** (`579ms`). See `TESTING.md` for details.

## What breaks first at 50,000 leads per day and 20 staff?

At 50,000 leads per day (~0.6 writes/sec average, much higher in bursts), database connection limits, duplicate-check queries, and unindexed searches break first. Without load testing, we should not claim the current setup handles this volume reliably.

- **Database & connections:** Serverless functions opening direct connections can exhaust Neon limits. Use connection pooling and tune pool size.
- **Duplicate checks & search:** Rolling 24-hour email/phone matching and `ILIKE` searches slow down rapidly past 1M rows. Add composite indexes on normalized `(email, created_at)` and `(phone, created_at)`, plus GIN trigram indexes for text search and keyset pagination.
- **Rate limiting:** Process memory resets across serverless instances. Keep atomic counters in a shared store (PostgreSQL `rate_limit_records` or Redis).
- **Dashboard & CSV export:** Heavy `COUNT`/`GROUP BY` aggregations and synchronous full-table CSV exports can time out. Cache dashboard aggregates and stream or offload large exports.
- **Webhooks & background jobs:** Synchronous outbound calls block requests. Use a durable outbox, background workers, queues, retries, and structured monitoring/alerts.

## What I Would Improve With 2 More Days
1. **Wire the Export CSV button** into the `/admin?tab=leads` toolbar (the backend `GET /api/leads/export` endpoint is already implemented).
2. **Full Settings UI & dead-letter webhook retry panel** so admins can manage settings and inspect/retry failed `webhook_deliveries` rows directly from `/admin?tab=settings`.
3. **End-to-end Playwright CI suite** running `tsc`, `vitest`, `next build`, and full browser flows automatically on every push.
4. **Structured observability** with JSON logging and alerts on cron failures or repeated webhook errors.

## AI Assistance Disclosure
- **Developed with AI assistance:** Next.js App Router API routes, SQL migrations, Tailwind CSS UI layouts, Lead Details drawer responsive fixes, global Light/Dark theme switcher, Vitest test scaffolding, and supporting documentation.
- **Reviewed, configured & verified:** Neon PostgreSQL database setup, round-robin assignment seeding, direct tracking bug fix (`setStep("view")`), `npm test` (14/14 passing), `npm run build` (0 errors, 78/78 pages), and live Remote Chrome QA verification.

## Documentation
- [OPERATIONS.md](./OPERATIONS.md) — Non-developer operations and recovery guide
- [BUG_HUNT.md](./BUG_HUNT.md) — Security bug hunt and fixed login implementation
- [AUTOMATION.md](./AUTOMATION.md) — X2 automation proposal and Mermaid flowchart
- [TESTING.md](./TESTING.md) — Automated and live test results
- [ARCHITECTURE.md](./ARCHITECTURE.md) — System architecture and stack overview
- [SECURITY.md](./SECURITY.md) — Security controls and hardening details
- [docs/qa/](./docs/qa/) — QA reports:
  - [QA_MASTER_PLAN.md](./docs/qa/QA_MASTER_PLAN.md)
  - [QA_ROUTE_INVENTORY.md](./docs/qa/QA_ROUTE_INVENTORY.md)
  - [ADMIN_QA.md](./docs/qa/ADMIN_QA.md)
  - [EMPLOYEE_QA.md](./docs/qa/EMPLOYEE_QA.md)
  - [CUSTOMER_QA.md](./docs/qa/CUSTOMER_QA.md)
  - [CUSTOMER_TRACKING_QA.md](./docs/qa/CUSTOMER_TRACKING_QA.md)
  - [UI_UX_AUDIT.md](./docs/qa/UI_UX_AUDIT.md)
  - [RESPONSIVE_AUDIT.md](./docs/qa/RESPONSIVE_AUDIT.md)
  - [BUG_TRACKER.md](./docs/qa/BUG_TRACKER.md)
  - [FINAL_QA_REPORT.md](./docs/qa/FINAL_QA_REPORT.md)
