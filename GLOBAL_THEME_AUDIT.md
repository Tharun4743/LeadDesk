# LeadDesk – Global Theme Audit & Light-Only Correction

## Root Cause of Dark/Black Cards
In Tailwind CSS v4 (`src/app/globals.css`), removing `@custom-variant dark` caused Tailwind to fall back to `@media (prefers-color-scheme: dark)`. As a result, users with OS-level dark mode enabled saw `dark:bg-zinc-900` (black form containers, dark inputs, and light text) rendered on top of the `#F8F6FF` light lavender page background.

## Fix Implemented
1. Added `@custom-variant dark (&:where(.never-dark));` in `src/app/globals.css` so `dark:` variants never trigger from OS `prefers-color-scheme: dark`.
2. Enforced `color-scheme: light` and the light-only `#F8F6FF` / `#F0EBFF` ambient canvas with `#FFFFFF` cards, `#E9E2F5` borders, `#252044` primary text, `#77738F` secondary text, and `#6D28D9` primary purple across all 11 screens (`/`, `/track-enquiry`, `/admin/login`, `/employee/login`, and `/admin` tabs).

## Verification
- `npm test`: 6 test files, 14 tests passing.
- `npm run build`: 0 TypeScript/build errors across 74 routes.
- Live deployment: `https://leaddeskk.vercel.app`.
