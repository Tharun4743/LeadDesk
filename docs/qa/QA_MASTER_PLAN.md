# QA Master Plan

Scope: End-to-end verification of LeadDesk CRM across public enquiry intake, direct customer tracking, authentication/RBAC, Admin workspace, Employee role isolation, theme switching, and API/database persistence.

- **Environment:** `http://localhost:3000` + Neon PostgreSQL (`53` base tables)
- **Tools:** Remote Chrome browser agent, Vitest (`v5.1.2`), Next.js build (`npm run build`), direct HTTP API checks
- **Key Flows:** Public enquiry (`LD-0004`, `LD-0005`), auto-assignment (`Default Round Robin`), Admin workspace & drawer, Employee role isolation, direct tracking without OTP.
