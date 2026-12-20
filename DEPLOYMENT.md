# Deployment Guide (Vercel Free Tier + Neon Free Tier)

1. Push repository to GitHub.
2. Import project in Vercel (Hobby Free Tier).
3. Add Environment Variables in Vercel Project Settings:
   - `DATABASE_URL`
   - `ADMIN_SESSION_SECRET`
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_CHAT_ID`
   - `BREVO_API_KEY`
   - `BREVO_SENDER_EMAIL`
   - `BREVO_SENDER_NAME`
   - `CRON_SECRET`
4. Run `db/schema.sql` and `db/migrations/003_*.sql` through `009_*.sql` in Neon SQL Editor.
5. Deploy. `vercel.json` configures `/api/cron/daily` at `0 9 * * *` (once daily on Vercel Hobby).
