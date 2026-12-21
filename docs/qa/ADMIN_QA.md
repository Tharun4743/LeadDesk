# Admin QA Report

Account tested: `biproraj@cybersync-technologies.com` (`admin`) on `http://localhost:3000/admin`.

- **Overview:** PASS (`Total Leads: 5`, `Lead Growth` chart, `Recent Activity`, no switcher overlap).
- **Leads:** PASS (all 5 leads listed, including `LD-0004` and `LD-0005`).
- **Lead Details Drawer (`LD-0005`):** PASS (header, close button, Call/Email/Archive, Status/Priority/Assign, unclipped Schedule Follow-up inputs, Activity Timeline).
- **Calendar / Follow-ups:** PASS (`December 2026` calendar and Upcoming Follow-ups).
- **Analytics:** PASS (`Last 30 Days` dropdown, Lead Sources doughnut, Conversion Trend, no overlap).
- **Users & Roles:** PASS (all 4 accounts listed, `Add User` form, `Edit` action).
- **Settings:** PASS (placeholder heading only).
- **Notifications:** PASS (`Mark all read`, `All`/`Unread`/`Read`, `LD-0003`–`LD-0005` `SENT`).
- **Export CSV button:** FAIL (missing from Leads toolbar; `GET /api/leads/export` exists).
