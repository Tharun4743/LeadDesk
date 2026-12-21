# LeadDesk – Complete Page Discovery & Route Inventory

## 1. Exact Page Counts

- **Total unique application pages**: **5**
- **Public pages**: **2** (`/`, `/track-enquiry`)
- **Authentication pages**: **2** (`/admin/login`, `/employee/login`)
- **Authenticated CRM pages**: **1** (`/admin` — hosts Overview, Leads, Follow-up Calendar, Analytics, Users & Roles, Settings, and Notifications via `?tab=...`)
- **Dynamic routes**: **0**
- **Error/system pages**: **0** custom `error.tsx` / `not-found.tsx` files (uses Next.js default `/_not-found`)

## 2. Complete Route Inventory

| No. | Page Name | Route | Access Type | Roles | Source File |
|---|---|---|---|---|---|
| 1 | Public Enquiry Page | `/` | Public | All | `src/app/page.tsx` |
| 2 | Track Enquiry Page | `/track-enquiry` | Public | All | `src/app/track-enquiry/page.tsx` |
| 3 | Admin Login | `/admin/login` | Public (Auth) | `admin`, `sales_manager`, `sales_executive` | `src/app/admin/login/page.tsx` |
| 4 | Employee Login | `/employee/login` | Public (Auth) | `admin`, `sales_manager`, `sales_executive` | `src/app/employee/login/page.tsx` |
| 5 | Admin & Staff CRM Dashboard | `/admin` | Authenticated | `admin`, `sales_manager`, `sales_executive` | `src/app/admin/page.tsx` |
