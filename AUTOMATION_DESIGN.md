# Part X2 — Daily Overdue-Lead & Follow-Up Automation Design

## Trigger
Vercel Cron (`0 9 * * *` in `vercel.json`) invokes `GET /api/cron/daily` with `x-cron-secret`.

## Steps
1. Query `follow_ups` where `status = 'PENDING'`, `notification_sent = FALSE`, and `scheduled_at <= NOW()`.
2. Send Telegram reminder via `notifyFollowUpDue()` ([src/lib/telegram.ts](file:///c:/Users/tharu/Downloads/LeadDesk/src/lib/telegram.ts)).
3. Mark `notification_sent = TRUE` on success while keeping `status = 'PENDING'` until completed by staff.
4. Log delivery outcome to `notification_logs`.

## Flowchart
```mermaid
flowchart TD
  A["Vercel Cron (0 9 * * *)"] --> B["GET /api/cron/daily (Verify CRON_SECRET)"]
  B -->|Unauthorized| C["Return 401"]
  B -->|Authorized| D["Query Due Pending Follow-ups"]
  D --> E["Send Telegram Reminder"]
  E -->|Success| F["Mark notification_sent = TRUE & Log SENT"]
  E -->|Failure| G["Log FAILED & Retain for Retry"]
```
