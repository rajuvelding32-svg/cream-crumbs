# BUGS_AND_ISSUES.md — Cream & Crumbs

**Last Updated:** 2026-12-04

---

## Active Issues

| ID | Area | Description | Severity | Status |
|---|---|---|---|---|
| ISSUE-001 | Brand Asset (`ref/Cream & Crumbs Bakery Emblem.png`) | Logo image has a solid white background and a mouse-cursor graphic in the bottom-right corner; copied to `frontend/public/emblem.png` for Phase 1 temporary use. | Medium | Open — Needs branding cleanup before Customer Storefront phase |
| ISSUE-002 | Reference Asset Gap | `ref/PROJECT_REVIEW` and `ref/DESIGN.md` reference "The Cake Haven" screenshot (736 × 1104 px), which is not stored in `ref/`. | Low | Open — Noted |
| ISSUE-003 | Local Git CLI Missing | `git` is not installed/available in Windows PATH (`NO_GIT_REPO`). | Low | Open — User environment |

---

## Resolved Issues

| ID | Date | Description | Resolution |
|---|---|---|---|
| BUG-001 | 2026-12-03 | `cmd.exe` failed when running `.bin\vitest.cmd` / `.bin\vite.cmd` because the workspace folder path `c:\cream&crumbs` contains an ampersand (`&`). | Updated `backend/package.json` and `frontend/package.json` npm scripts to invoke `node ./node_modules/...` directly so `npm test`, `npm run build`, and `npm run dev` execute reliably on Windows. |
| BUG-002 | 2026-12-03 | `frontend/src/components/layout/ProtectedAdminRoute.jsx` had an incorrect relative import path (`../components/common/UiComponents.jsx`). | Fixed imports to `../common/UiComponents.jsx` and `../../context/AuthContext.jsx`; verified with Vitest & Vite build. |
| BUG-003 | 2026-12-03 | `multer@1.4.5-lts.2` showed deprecation/security warning on backend install. | Upgraded backend `multer` to `^2.0.0`. |
| BUG-004 | 2026-12-04 | `@supabase/supabase-js` threw `Node.js 20 detected without native WebSocket support` when instantiating `createClient` on Node v20.19.6. | Installed `ws` in `backend/` and passed `realtime: { transport: ws }` in `backend/src/config/supabase.js`; verified live Supabase query (`CATEGORIES_COUNT: 7`). |
| BUG-005 | 2026-12-04 | `AccountDashboardPage` remained in an infinite loading state when `/customer/reviews` failed before `migration_phase2_customer.sql` was executed, because `ToastProvider` recreated `toast` on every render and `loadAccountData` depended on `[toast]`. | Memoized `ToastContext` value with `useMemo`, switched `AccountDashboardPage` to `Promise.allSettled` with explicit `ErrorState`, and made `/api/v1/store/testimonials` return `[]` gracefully before migration. |
| BUG-006 | 2026-12-04 | Missing `useParams` import when refactoring `AdminStaffDetailPage` inside `AdminStaffPages.jsx` after splitting enhancement pages. | Restored `useParams` in `AdminStaffPages.jsx` import and verified with full Vitest & Vite production build. |
| BUG-007 | 2026-12-05 | `/admin/staff/new` failed with `Could not find the table 'public.permissions' in the schema cache`; live DB inspection also showed pre-existing minimal `staff_profiles`, `roles` (`super_admin`), and `user_roles` tables missing columns/FKs, causing `CREATE TABLE IF NOT EXISTS` in `migration_phase3_staff.sql` to skip adding columns like `roles.description`, `staff_profiles.id`, and `user_roles_user_id_fkey`. | Updated `migration_phase3_staff.sql` with full `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`, missing FK/check constraints, `super_admin` `is_system=true` protection, and `NOTIFY pgrst, 'reload schema'`; guarded `super_admin` in backend & UI; added `PHASE3_MIGRATION_REQUIRED` diagnostic error. |
