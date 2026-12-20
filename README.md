# LeadDesk CRM

Centralized, ₹0-budget Lead Management & CRM system built with Next.js 16, React 19, Tailwind CSS, Lucide React, Neon PostgreSQL, Telegram Bot API, and Brevo Free Tier.

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and configure:
   - `DATABASE_URL` (Neon PostgreSQL connection string)
   - `ADMIN_SESSION_SECRET` (random 32+ char secret)
   - `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID`
   - `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`
   - `CRON_SECRET`
3. Run `db/schema.sql` and migrations in `db/migrations/` against your Neon database.
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:3000` for the public enquiry form and `http://localhost:3000/admin` for the CRM dashboard (first-time visit to `/admin/login` prompts for Initial Super Admin Setup).

## Scripts
- `npm run dev` — Start Next.js development server
- `npm run build` — Production build + TypeScript check
- `npm test` — Run Vitest unit & security tests

## Design Note — Admin Authentication (deviation from spec, deliberate)
The brief suggested "login with a password from an environment variable". This build instead stores admin credentials in the database as **bcrypt hashes** with DB-backed sessions, RBAC roles, password reset via email OTP, and audit logging. Reason: an env-var password cannot be rotated without redeploying, cannot support multiple staff accounts, and cannot be revoked per-user. The env var is still used for `ADMIN_SESSION_SECRET` (cookie signing). The test admin password is shared privately by email, never committed to the repo.

## What I'd Improve With 2 More Days
1. **Distributed rate limiting** — move the IP limiter to Upstash Redis so counters are shared across serverless instances (currently per-instance, documented in `src/lib/rateLimit.ts`).
2. **E2E tests** — Playwright tests for the full enquiry → admin status-change → CSV export flow, plus a CI pipeline that runs `tsc`, `vitest`, and the build on every push.
3. **Webhook dead-letter visibility** — an admin UI page listing `webhook_deliveries` rows with retry buttons and error messages (the outbox + retry sweep already exist in `src/lib/webhookOutbox.ts`).
4. **Phone normalization** — store E.164 (`+919876543210`) so duplicate detection isn't defeated by formatting differences like `+91 98765 43210`.
5. **Observability** — structured JSON logs and an alert when the daily cron returns non-200 or when `notification_logs` accumulates FAILED rows.

## AI Assistance Disclosure
Built with an AI coding assistant (Antigravity/Claude). AI-generated: boilerplate CRUD routes, SQL migrations, LaTeX-free docs scaffolding, and test skeletons. Written/reviewed and verified by hand: the security model (bcrypt + signed sessions + RBAC), the 24h duplicate rule in `src/lib/leadService.ts`, the rate limiter design, the webhook outbox with retry/backoff, and every claim in this README. All code was run locally (`npm run build`, `npm test`) before submission.

## Scaling Design (50,000 leads/day, 20 staff)
At 50,000 leads/day (~0.6 req/s average, higher at peak), **Neon serverless connection limits and in-memory IP rate limiting** break first. In-memory rate limits reset across serverless instances, and unindexed `ILIKE '%q%'` searches degrade as `leads` grows past 1M rows.

To scale:
1. **Rate Limiting:** Move IP rate limiting to Upstash Redis (or a Neon `rate_limit_records` table) for shared atomic counters.
2. **Database & Search:** Use Neon's pooled connection string, add GIN trigram (`pg_trgm`) indexes for `customer_name`/`email`/`phone` search, and use keyset pagination instead of `OFFSET`.
3. **Webhooks & Notifications:** Enqueue events in `notification_outbox` and process them via a dedicated worker/queue (e.g., Vercel Queues or QStash) with exponential backoff.
4. **Observability:** Add structured JSON logging and alerts on 5xx spikes or dead-lettered webhooks.

## What I Would Improve With 2 More Days
1. Add full Playwright end-to-end browser tests covering the public enquiry form, `/track-enquiry` OTP flow, and `/admin` CRUD.
2. Add a dedicated Kanban drag-and-drop UI for `/admin` Deals & Tasks alongside the existing APIs.
3. Add a Redis-backed rate limiter (Upstash) and a dedicated dead-letter webhook retry UI.

## AI-Assisted Development Disclosure
- **Built with AI assistance:** Next.js App Router API routes, Neon PostgreSQL schema & migrations (`003`–`013`), Tailwind CSS UI pages (`/`, `/admin`, `/admin/login`, `/track-enquiry`, `/profile`), Brevo/Telegram integrations, and Vitest unit tests.
- **Manually reviewed & verified:** Environment variable configuration (`.env.local`), Neon database provisioning, Telegram bot setup (`@LeadDesk_Connect_Bot`), and local/browser verification.
