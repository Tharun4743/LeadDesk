# LeadDesk Architecture

## Technology Stack
- **Frontend:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Lucide React.
- **Backend:** Next.js Route Handlers (`src/app/api/**`).
- **Database:** Neon PostgreSQL (`@neondatabase/serverless`) — 53 base tables in `public` schema.
- **Auth & Security:** `bcryptjs` password hashing, HMAC-SHA256 signed DB-backed sessions (`sessions` table), `HttpOnly` / `SameSite=lax` / `Secure` (prod) cookies, persistent IP rate limiting (`rate_limit_records`).
- **Testing:** Vitest (`v5.1.2`).

## Key Modules
- **Public Enquiry:** `src/app/page.tsx` → `POST /api/enquiries` → `src/lib/leadService.ts`.
- **Public Tracking:** `src/app/track-enquiry/page.tsx` → `POST /api/tracking/status` (direct lookup by Enquiry ID or email, safe public fields only).
- **Admin & Employee Workspace:** `src/app/admin/page.tsx` (role-scoped sidebar; `Users & Roles` and `Settings` hidden from `sales_executive`).
- **Global Theme System:** `src/components/ThemeProvider.tsx` + `src/components/GlobalThemeSwitcher.tsx` + CSS variables in `src/app/globals.css` (`localStorage` `"leaddesk_theme"`).
- **Auto-Assignment:** `teams`, `team_members`, `assignment_rules` (`Default Round Robin`), `assignment_rotation_state`, `assignment_history`.
- **Webhooks & Cron:** `src/lib/webhookOutbox.ts` (`webhook_deliveries`) + `GET /api/cron/daily` (`CRON_SECRET`).

## Scalability Notes
See the `## What breaks first at 50,000 leads per day and 20 staff?` section in `README.md`.
