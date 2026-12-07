# TESTING.md — Cream & Crumbs

**Last Updated:** 2026-12-04  
**Testing Status:** Phase 1, Phase 2, Phase 3 & Admin Staff Enhancement Automated Suites Passed (`backend`: 24/24, `frontend`: 11/11, `vite build` clean); Pending Manual Execution of `migration_phase3_staff.sql` & Live Staff QA

---

## 1. Executed Automated Test Results (2026-12-03)

### Backend (`backend/tests/adminApi.test.js`)
- **Command:** `node ./node_modules/vitest/vitest.mjs run` (via `npm test`)
- **Scope:** Express routes, `requireAdmin` auth & role middleware, Zod validation, category deletion guard, and order transition state machine using mocked Supabase clients (`vi.mock`).
- **Result:** **6 passed / 6 total** (`adminApi.test.js`).
  - `GET /api/v1/health` returns 200 ok status — **Passed**
  - Unauthenticated `/api/v1/admin/dashboard` returns `401 UNAUTHORIZED` — **Passed**
  - Non-admin (`customer`) profile returns `403 FORBIDDEN` — **Passed**
  - Invalid category body returns `400 VALIDATION_ERROR` — **Passed**
  - Category deletion with linked products returns `409 CATEGORY_IN_USE` — **Passed**
  - Invalid order status transition (`delivered -> pending`) returns `400 INVALID_STATUS_TRANSITION` — **Passed**

### Frontend (`frontend/src/test/adminUi.test.jsx` & Production Build)
- **Test Command:** `node ./node_modules/vitest/vitest.mjs run` (via `npm test`)
- **Scope:** `ProtectedAdminRoute`, `AdminLoginPage`, `StatusBadge`, `DataTable`, and `EmptyState` using React Testing Library + JSDOM with mocked `AuthContext`.
- **Test Result:** **3 passed / 3 total** (`adminUi.test.jsx`).
  - Unauthenticated redirect from `/admin/dashboard` to `/admin/login` — **Passed**
  - Forgot-password mode toggle on `AdminLoginPage` — **Passed**
  - `StatusBadge` and `DataTable` empty state rendering — **Passed**
- **Build Command:** `npm run build` (`vite build`)
- **Build Result:** **Passed** (`dist/index.html` 0.76 kB, `dist/assets/index-D6K7FIUX.css` 29.76 kB, `dist/assets/index-rfQrKCET.js` 618.53 kB).

---

## 2. Pending Live & Manual Verification

*(Cannot be executed until user manually runs `database_setup.sql` in Supabase SQL Editor and provides `SUPABASE_SERVICE_ROLE_KEY` in `backend/.env`)*
- [x] Live Supabase query verification (`getSupabaseAdmin().from('categories')` returned `CATEGORIES_COUNT: 7` on Node v20.19.6 after installing `ws` transport).
- [x] Live backend health check (`http://localhost:5000/api/v1/health` returned `supabaseConfigured: true`) and frontend dev server check (`http://localhost:5173/admin/login` HTTP 200).
- [ ] Live Admin browser sign-in, category/product CRUD, multi-image Storage upload, stock adjustment RPC, order status transition, and settings persistence.
- [ ] Interactive manual browser QA across desktop (1280px+), tablet (768px), and mobile (375px).

## 2. Phase 2 Executed Automated Test Results (2026-12-04)

### Backend (`backend/tests/adminApi.test.js` & `backend/tests/customerApi.test.js`)
- **Command:** `npm test` (`node ./node_modules/vitest/vitest.mjs run`)
- **Scope:** Admin RBAC/CRUD + Customer `/api/v1/auth/me` & admin boundary check, `/api/v1/customer/wishlist` auth guard, `/api/v1/store/bootstrap`, `/api/v1/store/contact` validation, and `calculateCheckoutSummary` server-side pricing/coupon/GST/delivery math (mocked Supabase clients).
- **Result:** **11 passed / 11 total** (2 test files).

### Frontend (`frontend/src/test/adminUi.test.jsx` & `frontend/src/test/storeUi.test.jsx`)
- **Command:** `npm test` (`node ./node_modules/vitest/vitest.mjs run`)
- **Scope:** Admin route protection (`ProtectedAdminRoute` blocking non-admin customers), Customer route access (`ProtectedCustomerRoute`), `AdminLoginPage`, `ProductCard` discount calculation, `StatusBadge`, and `DataTable` empty state (mocked contexts).
- **Result:** **6 passed / 6 total** (2 test files).
- **Build Command:** `npm run build` (`vite build`) — **Passed** in 5.70s (`dist/index.html` 0.76 kB, `dist/assets/index-DtXc-ndW.css` 43.25 kB, `dist/assets/index-998H_pd_.js` 737.24 kB).

### Pending Live Verification
- [x] Manual execution of `migration_phase2_customer.sql` in Supabase SQL Editor.
- [ ] Live end-to-end customer registration, wishlist, cart sync, custom cake upload, coupon validation, and checkout order placement against Supabase.

---

## 3. Phase 3 & Admin Staff Enhancement Executed Automated Test Results (2026-12-04)

### Backend (`adminApi.test.js`, `customerApi.test.js`, `staffApi.test.js`)
- **Command:** `npm test` (`node ./node_modules/vitest/vitest.mjs run`)
- **Scope:** Includes 13 RBAC & Admin Staff security/workflow tests in `backend/tests/staffApi.test.js` covering strict `deny > allow > role > default-deny` resolution, role isolation (`customer`/`admin` blocked on `/api/v1/staff/*`, `staff` blocked on `/api/v1/admin/*`), `403 STAFF_ACCOUNT_INACTIVE` for suspended and archived (`deleted_at`) staff, `403 PERMISSION_DENIED`, unassigned order denial, privilege-escalation field stripping, `403 SUPER_ADMIN_PROTECTED` guard on `role === 'admin'`, soft-delete access/role revocation, in-use/system role delete guards (`409`), and filtered activity logs (mocked Supabase clients).
- **Result:** **24 passed / 24 total** (3 test files passed: `customerApi.test.js` 5, `adminApi.test.js` 6, `staffApi.test.js` 13).

### Frontend (`adminUi.test.jsx`, `storeUi.test.jsx`, `staffUi.test.jsx`)
- **Command:** `npm test` (`node ./node_modules/vitest/vitest.mjs run`)
- **Scope:** Includes 5 UI/RBAC tests in `frontend/src/test/staffUi.test.jsx` covering `ProtectedStaffRoute` redirect/access-restricted/permitted states, `StaffLoginPage` forgot-password toggle, `AdminStaffListPage` 12-column table & `"Are you sure you want to delete this staff account?"` confirmation dialog, and `AdminStaffActivityLogsPage` filters & log rows (mocked auth/API).
- **Result:** **11 passed / 11 total** (3 test files passed: `storeUi.test.jsx` 3, `adminUi.test.jsx` 3, `staffUi.test.jsx` 5).
- **Build Command:** `npm run build` (`vite build`) — **Passed** in 21.81s (`dist/index.html` 0.76 kB, `dist/assets/index-DCzSAdrJ.css` 44.02 kB, `dist/assets/index-C8LdpXnD.js` 831.54 kB).
- **Live Server Checks:** `GET http://localhost:5000/api/v1/health` -> HTTP 200 (`supabaseConfigured: true`); `GET http://localhost:5173/admin/login` -> HTTP 200.

### Pending Phase 3 Live Verification
- [ ] Manual execution of `migration_phase3_staff.sql` in Supabase SQL Editor.
- [ ] Live Admin creation of staff users/roles/permission overrides, order assignment, and Staff Portal end-to-end QA against Supabase.
