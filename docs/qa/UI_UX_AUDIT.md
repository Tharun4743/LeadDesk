# UI/UX Visual Audit

- **Lead Details Drawer:** Fixed Schedule Follow-up clipping (`min-w-0`, `w-full`, `box-border`), unified crimson/dark tokens, improved timeline connectors and action hierarchy.
- **Global Theme Switcher:** Single `ThemeProvider` + `GlobalThemeSwitcher` placed inline inside `/admin` header (no overlap with Bell, `Last 30 Days`, or Drawer `X` button) and floating top-right on other routes.
- **Light & Dark Mode:** Verified live on `/`, `/login`, `/admin` (Overview, Leads, Drawer, Analytics), and employee view.
