# ARCHITECTURE.md — Cream & Crumbs

**Last Updated:** 2026-12-04  
**Status:** Phase 3 Implemented (Admin Panel + Customer Storefront + Staff Panel & RBAC + Express API + Supabase SQL)

---

## 1. High-Level Architecture

Cream & Crumbs uses a decoupled three-tier architecture:

1. **Frontend (`frontend/`):** React.js + Vite + Tailwind CSS v4 SPA styled with `ref/DESIGN.md` tokens (`#F7F2EB`, `#F1E8DE`, `#FBF8F3`, `#35271F`, `#754A32`, `#4A2C1F`, `#B58B58`; `Cormorant Garamond` + `DM Sans`).
2. **Backend (`backend/`):** Node.js + Express.js REST API (`v1`) handling input validation (Zod), Supabase Auth JWT verification, admin role enforcement, image uploads (`multer` -> Supabase Storage), audit logging, and database queries via `SUPABASE_SERVICE_ROLE_KEY`.
3. **Database & Services (Supabase):** PostgreSQL schema (`database_setup.sql`), Supabase Auth (`auth.users` -> `public.profiles`), Row Level Security, and 5 Storage buckets.

---

## 2. Workspace Folder Structure

```text
cream&crumbs/
├── .ai/                      # AI Project Memory (13 docs)
├── ref/                      # Original reference documents and assets
├── database_setup.sql        # Consolidated 24-section Supabase PostgreSQL setup script
├── .gitignore
├── frontend/                 # React.js + Vite + Tailwind CSS Admin Portal
│   ├── public/emblem.png
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/       # UiComponents, DataTable, Modal, ConfirmationDialog, ImageUploader
│   │   │   └── layout/       # AdminLayout, ProtectedAdminRoute
│   │   ├── context/          # AuthContext, ToastContext
│   │   ├── pages/admin/      # Login, Dashboard, Products, Categories, Variants, Inventory, Orders, Customers, Coupons, Banners/Content, Gallery, Taxes, Invoices, Shipping/Pickup, Settings, Notifications, ActivityLogs
│   │   ├── services/api.js   # Authenticated API client + formatting helpers
│   │   ├── styles/index.css  # Tailwind v4 + DESIGN.md theme tokens
│   │   └── utils/supabase.js # Browser Supabase client (publishable/anon key only)
│   ├── .env / .env.example
│   └── package.json
└── backend/                  # Node.js + Express.js REST API
    ├── src/
    │   ├── config/           # env.js, supabase.js
    │   ├── controllers/      # auth, dashboard, category, product, inventory, order, customer, coupon, content, taxInvoice, settings, logs
    │   ├── middleware/       # auth (requireAuth/requireAdmin), validate, upload, errorHandler
    │   ├── routes/           # adminRoutes.js
    │   ├── services/         # activityLogService.js, storageService.js
    │   ├── utils/            # apiResponse.js, helpers.js
    │   ├── validators/       # adminValidators.js (Zod schemas + VALID_ORDER_TRANSITIONS)
    │   └── app.js
    ├── tests/                # adminApi.test.js
    ├── server.js
    ├── .env / .env.example
    └── package.json
```

---

## 3. Authentication & Security Flow

1. Admin signs in via `supabase.auth.signInWithPassword` on `/admin/login`.
2. Frontend attaches `Authorization: Bearer <access_token>` on all `/api/v1/admin/*` requests.
3. Backend `requireAdmin` verifies the JWT via `getSupabaseAuthClient().auth.getUser(token)` and checks `profiles.role === 'admin'` and `is_active === true` via the service-role client.
4. `SUPABASE_SERVICE_ROLE_KEY` exists exclusively in `backend/.env` and is never exposed in `frontend/`.

---

## 4. Phase 3 Staff Portal & RBAC Architecture (2026-12-04)

1. Staff sign in at `/staff/login` via `supabase.auth.signInWithPassword`, then call `POST /api/v1/staff/login-audit` and `GET /api/v1/auth/me` (returning `staff_profile`, `staff_roles`, and resolved `permissions[]`).
2. `requireActiveStaff` verifies Supabase Auth JWT, `profiles.role === 'staff'`, `profiles.is_active === true`, and `staff_profiles.status === 'active'`.
3. `rbacService.resolveEffectivePermissions` resolves permissions strictly in order: active role grants → user `allow` overrides → user `deny` overrides (highest priority) → default deny.
4. `requirePermission` / `requireAnyPermission` enforce route-level authorization on `/api/v1/staff/*`; unassigned orders are blocked (`403`) unless the staff member holds `orders.view_all`.
5. Admin manages full Staff Management under **Staff Management** (`All Staff`, `Add New Staff`, `Roles & Permissions`, `Staff Activity Logs`): Supabase Auth Admin provisioning (`POST /api/v1/admin/staff`), avatar upload (`POST /api/v1/admin/staff/:id/avatar` -> `staff-avatars`), status toggles (`PATCH /api/v1/admin/staff/:id/status`), reversible soft-delete (`DELETE /api/v1/admin/staff/:id`), custom roles with assigned member views, individual permission overrides logged to `staff_activity_logs`, order/task assignments, and Super Admin protection (`403 SUPER_ADMIN_PROTECTED`).
