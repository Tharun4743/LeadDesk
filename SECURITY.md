# Security Controls

- **Authentication:** `bcryptjs` (cost 12) password hashing; HMAC-SHA256 signed `HttpOnly`, `SameSite=Lax`, `Secure` (in production) session cookies backed by `sessions` table revocation.
- **RBAC:** `super_admin`, `admin`, `sales_manager`, `sales_executive` enforced server-side via `requireAuth()`. Last active `super_admin` cannot be deactivated.
- **Public Enquiry Protection:** Honeypot field (`website_url`), IP rate limiting, input validation, and 24-hour duplicate detection.
- **SQL & XSS:** Parameterized SQL via `@neondatabase/serverless` tagged templates; HTML escaping in email templates (`src/lib/templates.ts`); CSV formula injection neutralization (`src/lib/csv.ts`).
- **Secrets:** All credentials (`DATABASE_URL`, `ADMIN_SESSION_SECRET`, `TELEGRAM_BOT_TOKEN`, `BREVO_API_KEY`, `CRON_SECRET`) are server-side only.
