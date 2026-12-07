# TASKS.md — Cream & Crumbs

**Last Updated:** 2026-12-04

Legend: `[ ]` Pending | `[/]` In Progress | `[x]` Done | `[!]` Blocked / Manual User Action

---

## Phase 1: Admin Panel & Database Preparation
- [x] Record confirmed architectural & scope decisions (`DEC-008`–`DEC-011`)
- [x] Create root `.gitignore` excluding `.env` and `node_modules`
- [x] Author consolidated `database_setup.sql` (24 sections, 28 tables, triggers, functions, RLS, Storage, seeds, verification queries)
- [x] Build `backend/` Express REST API (`config`, `middleware`, `validators`, `services`, `controllers`, `routes`, `app.js`, `server.js`)
- [x] Build `frontend/` React + Vite + Tailwind CSS Admin Panel with `ref/DESIGN.md` tokens (`Cormorant Garamond` + `DM Sans`)
- [x] Implement Admin Login & Protected Routes (`/admin/login`, password reset, session verification)
- [x] Implement Dashboard Overview (`/admin/dashboard`) with real DB queries & empty states
- [x] Implement Categories & Subcategories (`/admin/categories`) with image upload & safe deletion checks
- [x] Implement Products (`/admin/products`, `/add`, `/:id/edit`) with multi-image upload, primary selection, reorder & archive
- [x] Implement Variants & Customization Options (`/admin/variants`)
- [x] Implement Inventory & Stock Movements (`/admin/inventory`)
- [x] Implement Orders & Status Workflow (`/admin/orders`, `/:id`) with snapshot items, signed reference images & timeline
- [x] Implement Customers (`/admin/customers`) with addresses & order history
- [x] Implement Coupons & Festival Offers (`/admin/coupons`)
- [x] Implement Banners, Website Content & Gallery (`/admin/banners`, `/admin/gallery`)
- [x] Implement GST/Taxes & Immutable Invoices (`/admin/taxes`, `/admin/invoices`)
- [x] Implement Shipping/Delivery, Store Pickup, Business Settings, Operating Hours & Admin Profile (`/admin/shipping`, `/admin/settings`)
- [x] Implement Notifications & Activity Logs (`/admin/notifications`, `/admin/activity-logs`)
- [x] Run automated backend tests (6/6 passed) & frontend tests (3/3 passed)
- [x] User manually executes `database_setup.sql` in Supabase SQL Editor and verifies schema
- [/] User configures `SUPABASE_SERVICE_ROLE_KEY` in `backend/.env` (Admin user promoted & verified in `public.profiles`)
- [!] User installs Git & initializes GitHub remote (optional until Git CLI is installed)
- [ ] Verify live end-to-end Admin Panel operations against live Supabase instance

---

## Phase 2: Customer-Facing Website (Future)
*Strict Phase Boundary: Not started in Phase 1.*
- [ ] Storefront homepage, category/product pages, cart, custom cake request UI, customer auth & order tracking

## Phase 2: Customer-Facing Website
- [x] Prepare `migration_phase2_customer.sql` (`wishlists`, `cart_items`, `product_reviews`, `contact_inquiries`, `newsletter_subscribers`, `orders.idempotency_key` + RLS)
- [x] Build backend `/api/v1/auth/*` (shared profile), `/api/v1/store/*` (bootstrap, search/filter/sort products, detail, gallery, testimonials, contact, newsletter), and `/api/v1/customer/*` (addresses, wishlist, cart, coupons, server-validated checkout & atomic stock order placement, custom cakes, orders, reviews)
- [x] Add admin custom cake quotation endpoint (`PATCH /api/v1/admin/orders/:id/quote`) & UI panel on `OrderDetailPage`
- [x] Update `AuthContext`, `ProtectedAdminRoute`, and add `ProtectedCustomerRoute`, `StoreSettingsContext`, `CartContext`, `WishlistContext`
- [x] Build `StoreLayout` (responsive header, search overlay, mobile drawer, cart drawer, dark cocoa footer) & `StoreCards`
- [x] Build all storefront pages (`HomePage`, `ShopPage`, `ProductDetailPage`, `CustomCakePage`, `CartPage`, `WishlistPage`, `CustomerLoginPage`, `CustomerRegisterPage`, `ResetPasswordPage`, `AccountDashboardPage`, `CustomerOrderDetailPage`, `CheckoutPage`, `AboutPage`, `ContactPage`, `GalleryStorePage`, `BlogPage`, `FaqPage`, `PolicyPage`)
- [x] User executes `migration_phase2_customer.sql` in Supabase SQL Editor
- [x] Live storefront API bootstrap verified (`/api/v1/store/bootstrap`)

---

## Phase 3: Staff Panel & Management System
- [x] Record RBAC & provisioning architecture decisions (`DEC-014`, `DEC-015`, `DEC-016`)
- [x] Author `migration_phase3_staff.sql` (`staff_profiles`, `roles`, `permissions`, `role_permissions`, `user_roles`, `user_permissions`, `staff_order_assignments`, `staff_tasks`, `staff_notifications`, `staff_activity_logs`, `contact_inquiries` extension, RLS helpers & policies, 6 roles + 32 permissions seeded)
- [x] Build backend RBAC resolver & audit logger (`rbacService.js`) and strict Zod validators (`staffValidators.js`)
- [x] Update auth middleware (`requireStaffMember`, `requireActiveStaff`, `requirePermission`, `requireAnyPermission`) & shared `/api/v1/auth/me`
- [x] Implement `/api/v1/staff/*` endpoints (`staffController.js`, `staffRoutes.js`)
- [x] Implement `/api/v1/admin/staff*`, `/roles*`, `/permissions*`, `/tasks*`, `/orders/:id/assign*`, `/staff/activity`, `/staff/reports` (`adminStaffController.js`, `adminRoutes.js`)
- [x] Update `AuthContext.jsx` and add `ProtectedStaffRoute.jsx` & `StaffLayout.jsx`
- [x] Build Staff Portal pages (`/staff/login`, `dashboard`, `profile`, `orders`, `orders/:id`, `inventory`, `deliveries`, `support`, `tasks`, `notifications`)
- [x] Build Admin Staff Management pages (`/admin/staff`, `staff/:id`, `roles`, `tasks`, `staff-reports`) and wire **Assign to Staff** in `OrderDetailPage.jsx` and `AdminLayout.jsx`
- [x] Write and pass automated backend (`staffApi.test.js`: 13/13) & frontend (`staffUi.test.jsx`: 5/5) tests + Vite production build
- [x] Admin Panel Staff Management Enhancement: 12-column All Staff table (filters/sort/pagination/edit/activate-deactivate/soft-delete), Add New Staff (`/admin/staff/new` with avatar & initial permissions), Roles & Permissions with assigned staff list, Staff Details (role/allow/deny access breakdown, orders/tasks/activity), and searchable/date-filtered Staff Activity Logs (`/admin/staff/activity-logs`)
- [!] User executes `migration_phase3_staff.sql` in Supabase SQL Editor
- [ ] Live browser QA for Staff Portal & Admin Staff Management against live Supabase instance
