# LeadDesk – Theme & Text Visibility Audit Report

| Page | Light Theme | Dark Theme | Text Contrast (>=4.5:1) | Status |
|---|---|---|---|---|
| Public Enquiry (`/`) | `#F8F6FF` / `#FFFFFF` / `#252044` | `#0F0D1A` / `#181528` / `#F4F2FF` | Verified | **PASS** |
| Track Enquiry (`/track-enquiry`) | `#F8F6FF` / `#FFFFFF` / `#252044` | `#0F0D1A` / `#181528` / `#F4F2FF` | Verified | **PASS** |
| Admin Login (`/admin/login`) | `#F8F6FF` / `#FFFFFF` / `#252044` | `#0F0D1A` / `#181528` / `#F4F2FF` | Verified | **PASS** |
| Employee Login (`/employee/login`) | `#F8F6FF` / `#FFFFFF` / `#252044` | `#0F0D1A` / `#181528` / `#F4F2FF` | Verified | **PASS** |
| Dashboard Overview (`/admin?tab=overview`) | `#F8F6FF` / `#FFFFFF` / `#252044` | `#0F0D1A` / `#181528` / `#F4F2FF` | Verified | **PASS** |
| Leads (`/admin?tab=leads`) | `#F8F6FF` / `#FFFFFF` / `#252044` | `#0F0D1A` / `#181528` / `#F4F2FF` | Verified | **PASS** |
| Follow-up Calendar (`/admin?tab=calendar`) | `#F8F6FF` / `#FFFFFF` / `#252044` | `#0F0D1A` / `#181528` / `#F4F2FF` | Verified | **PASS** |
| Analytics (`/admin?tab=analytics`) | `#F8F6FF` / `#FFFFFF` / `#252044` | `#0F0D1A` / `#181528` / `#F4F2FF` | Verified | **PASS** |
| Users & Roles (`/admin?tab=users`) | `#F8F6FF` / `#FFFFFF` / `#252044` | `#0F0D1A` / `#181528` / `#F4F2FF` | Verified | **PASS** |
| Settings (`/admin?tab=settings`) | `#F8F6FF` / `#FFFFFF` / `#252044` | `#0F0D1A` / `#181528` / `#F4F2FF` | Verified | **PASS** |
| Notifications (`/admin?tab=notifications`) | `#F8F6FF` / `#FFFFFF` / `#252044` | `#0F0D1A` / `#181528` / `#F4F2FF` | Verified | **PASS** |

## Root Causes & Fixes
1. Restored `@custom-variant dark (&:where(.dark, .dark *));` in `src/app/globals.css` so dark mode only activates when `.dark` is toggled, never colliding with light surfaces.
2. Added semantic CSS tokens (`--background`, `--foreground`, `--card`, `--card-foreground`, `--muted-foreground`, `--border`, `--primary`, `--primary-foreground`) for both `:root` and `.dark`.
3. Verified `npm test` (`14/14` passing) and `npm run build` (`0` errors across `74` routes).
