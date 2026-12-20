# LeadDesk Operations Guide

## What Runs Automatically
- **Public Enquiry Processing:** Validates submissions, detects 24-hour duplicates, saves to Neon, and sends a Telegram alert.
- **Daily Follow-up Reminders:** Runs once daily via Vercel Cron (`/api/cron/daily`) and sends Telegram reminders for due follow-ups.
- **Email Delivery:** Brevo sends password reset OTPs, employee invitations, and enquiry tracking/final-status emails.

## How to Know Something Failed
- **401 Response:** Missing or invalid login session or `CRON_SECRET`.
- **429 Response:** Rate limit exceeded (wait 1 hour or check for spam).
- **Notification Failures:** Open **Admin Dashboard → Notifications** to view `FAILED` rows and error messages.

## What to Do
1. Check Vercel deployment status and Environment Variables (`DATABASE_URL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `BREVO_API_KEY`, `CRON_SECRET`).
2. Click **Test Telegram** in the Notifications tab to verify bot connectivity.
3. Escalate persistent database errors to the engineering owner.
