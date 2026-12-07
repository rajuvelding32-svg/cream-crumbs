# DEVELOPMENT_RULES.md — Cream & Crumbs

**Last Updated:** 2026-12-04

---

## 1. Architectural & Security Rules

1. **Strict Separation of Concerns:** Frontend handles presentation, client state, and UX validation; Backend handles authoritative pricing, tax/GST calculation, delivery slot validation, payment verification, and privileged DB writes.
2. **Never Trust Client Totals:** Order subtotals, coupon discounts, delivery charges, GST amounts, and final payable totals must always be recalculated and verified on the backend.
3. **Zero Secrets in Frontend:** Never place `SUPABASE_SERVICE_ROLE_KEY`, payment gateway secrets, or database passwords in `frontend/` or `.ai/`.
4. **Input Validation Everywhere:** Validate user input in the React UI for UX and strictly re-validate in Express middleware/validators before touching the database.
5. **No Hardcoded Business Rules:** Store hours, delivery fees, serviceable areas, GST rates/GSTIN, and cut-off lead times must come from configurable `business_settings` in the database, not hardcoded constants.
6. **Least-Privilege Staff RBAC Precedence:** Enforce `Account Active Gate -> Explicit Deny -> Explicit Allow -> Role Permissions -> Default Deny` consistently across PostgreSQL RLS (`staff_has_permission`), Express middleware (`requireActiveStaff` / `requirePermission`), and React (`ProtectedStaffRoute`). Admin-only operations (`/api/v1/admin/*`) must remain unreachable by `staff` accounts.

---

## 2. Coding & Naming Conventions

- **Frontend (React + Vite):**
  - Components: `PascalCase.jsx` (e.g., `ProductCard.jsx`, `CartDrawer.jsx`).
  - Hooks / utilities / services: `camelCase.js` (e.g., `useCart.js`, `formatCurrency.js`).
  - CSS tokens: Follow `ref/DESIGN.md` centralized design tokens (`--color-page`, `--color-surface`, `--space-4`, etc.). No arbitrary one-off hex colors.
  - Keep components small, reusable, and decoupled from API fetch boilerplate.
- **Backend (Node.js + Express):**
  - Modular layers: `routes -> middleware -> controllers -> services -> db`.
  - Consistent JSON response envelope (`{ success, data, error }`) and proper HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `422`, `500`).
  - Centralized async error handling middleware; never leak stack traces or internal DB errors in production responses.
- **Database (PostgreSQL / Supabase):**
  - `snake_case` plural table names (`products`, `order_items`, `custom_cake_requests`).
  - Explicit foreign keys, `NOT NULL`, `CHECK` constraints, and timestamps (`created_at`, `updated_at`).
  - Snapshot historical prices, GST rates, and billing/store GST details on orders/invoices.

---

## 3. UI/UX & Brand Consistency (`ref/DESIGN.md`)

- Maintain the warm editorial artisan bakery aesthetic (ivory `#F7F2EB`, beige `#F1E8DE`, cocoa `#35271F`, chocolate `#754A32`, caramel `#B58B58`).
- Use `Cormorant Garamond` for display headings (sentence case) and `DM Sans` for UI/body copy.
- Ensure minimum 44 × 44 px touch targets on mobile, WCAG 2.2 AA contrast, visible focus rings, keyboard accessibility, and `prefers-reduced-motion` compliance.
- Never fabricate customer reviews, ratings, certifications, or allergen-free claims.

---

## 4. Workflow & `.ai/` Maintenance Rules

- Work strictly phase by phase; do not skip phases or implement unapproved assumptions.
- Inspect existing files before modifying them; reuse existing components and helpers.
- Never mark a task or feature complete until implemented and verified.
- Update `.ai/CURRENT_STATE.md`, `.ai/TASKS.md`, `.ai/PROGRESS.md`, `.ai/DEVELOPMENT_LOG.md`, and relevant technical docs (`FILE_MAP.md`, `DATABASE_SCHEMA.md`, `DECISIONS.md`, `BUGS_AND_ISSUES.md`, `TESTING.md`) at every milestone and phase boundary.
- **Git Practices:** Meaningful commit messages, feature/phase-scoped commits, never commit `.env` or secret files.
