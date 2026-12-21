# Automation Proposal & Workflow (X2)

## Recurring Task: New Lead Intake, Assignment & Qualified-Lead Notification

### 1. Trigger
- **Lead submitted** via `POST /api/enquiries` (public form).
- **Lead qualified** via status transition to `QUALIFIED`.
- **Daily cron** via `GET /api/cron/daily` (protected by `CRON_SECRET`).

### 2. Ordered Automation Steps
1. Validate and normalize the enquiry (name, email, Indian 10-digit phone, budget allowlist, honeypot).
2. Enforce persistent IP rate limit (`rate_limit_records`, 5/hour).
3. Run 24-hour rolling duplicate check on normalized email or phone.
4. Save new lead (or update existing) and auto-assign via `assignment_rules` (`Default Round Robin`).
5. On status transition to `QUALIFIED`, enqueue a durable outbox row in `webhook_deliveries`.
6. Daily cron sweeps due follow-ups, retries pending webhooks with backoff, returns yesterday's (`Asia/Kolkata`) summary, and purges expired rate-limit records.

### 3. Tools
- LeadDesk (Next.js 16, Neon PostgreSQL)
- Scheduled job (`vercel.json` / `GET /api/cron/daily`)
- Outbound HTTP webhook (`LEAD_QUALIFIED_WEBHOOK_URL`)
- Telegram Bot API & Brevo Free Tier (optional notifications)

### 4. What a Human Must Verify
- Review high-budget or ambiguous duplicate leads in `/admin?tab=leads`.
- Check `webhook_deliveries` and `/admin?tab=notifications` for repeated failures.
- Confirm daily summary totals match CRM activity.

### 5. Failure Detection & Recovery
- **Detection:** Non-200 response from `/api/cron/daily`, `status = 'failed'` in `webhook_deliveries`, or `FAILED` rows in `notification_logs`.
- **Recovery:** Verify environment variables (`LEAD_QUALIFIED_WEBHOOK_URL`, `CRON_SECRET`, `DATABASE_URL`), check endpoint availability, and re-run the cron sweep.

```mermaid
flowchart TD
  A[New lead submitted] --> B[Validate & honeypot check]
  B --> C{Valid & not rate-limited?}
  C -->|No| D[Return 400 / 429 error]
  C -->|Yes| E[24h duplicate check]
  E --> F[Save or update lead]
  F --> G[Auto-assign via round robin]
  G --> H[Admin/Employee updates status]
  H -->|QUALIFIED| I[Enqueue webhook_deliveries]
  I --> J[POST webhook with retries]
  J --> K[Human reviews result]
```
