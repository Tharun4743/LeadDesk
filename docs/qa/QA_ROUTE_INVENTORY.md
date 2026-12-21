# QA Route Inventory

| Route | File | Role | Status |
|---|---|---|---|
| `/` | `src/app/page.tsx` | Public | PASS |
| `/track-enquiry` | `src/app/track-enquiry/page.tsx` | Public | PASS |
| `/login` | `src/app/login/page.tsx` | Public | PASS |
| `/admin/login` | `src/app/admin/login/page.tsx` | Public | PASS (redirects to `/login`) |
| `/admin/forgot-password` | `src/app/admin/forgot-password/page.tsx` | Public | PASS |
| `/admin` | `src/app/admin/page.tsx` | Admin / Role-scoped | PASS |
| `/employee/login` | `src/app/employee/login/page.tsx` | Public | PASS (build verified) |
| `/employee/forgot-password` | `src/app/employee/forgot-password/page.tsx` | Public | PASS (build verified) |
| `/employee` | `src/app/employee/page.tsx` | Employee | Role isolation verified via `/admin?tab=overview` |
