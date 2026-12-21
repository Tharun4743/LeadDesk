# Final QA Report (`docs/qa/FINAL_QA_REPORT.md`)

**Date:** 2026-12-21  
**Target:** `http://localhost:3000` (Neon PostgreSQL)

## Summary Matrix

| Category | Total | Passed | Failed | Blocked | Notes |
|---|---:|---:|---:|---:|---|
| Automated unit tests (`npm test`) | 14 | 14 | 0 | 0 | 6/6 files passed in 579ms |
| Production build (`npm run build`) | 1 | 1 | 0 | 0 | 0 TypeScript errors, 78/78 pages |
| Unauthenticated API checks | 4 | 4 | 0 | 0 | All returned HTTP 401 |
| Public enquiry & tracking | 5 | 5 | 0 | 0 | `LD-0004` & `LD-0005` verified; direct lookup without OTP |
| Admin workspace (live browser) | 7 | 7 | 0 | 0 | Overview, Leads, Drawer, Calendar, Analytics, Notifications, Theme |
| Admin-only controls | 4 | 3 | 1 | 0 | `Export CSV` button missing from Leads toolbar (`GET /api/leads/export` exists) |
| Employee role isolation | 4 | 4 | 0 | 0 | Sees only 2 assigned leads; Admin tabs hidden |
| Cross-role tracking update | 2 | 2 | 0 | 0 | `LD-0005` reflected `In Progress` → `Qualified` and both timeline events |

## Open Items
1. Add the **Export CSV** button to the `/admin?tab=leads` toolbar wired to `GET /api/leads/export`.
2. Populate controls inside `/admin?tab=settings` (currently heading only).
3. Complete live cloud deployment to Vercel with production environment variables.
