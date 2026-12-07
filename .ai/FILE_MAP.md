# FILE_MAP.md — Cream & Crumbs

**Last Updated:** 2026-12-04

---

## Root Files
- `database_setup.sql` — Consolidated 24-section Supabase PostgreSQL setup script
- `.gitignore` — Excludes `node_modules`, `dist`, `.env`, logs
- `ref/` — Original reference docs and brand emblem (`DESIGN.md`, `PROJECT_REVIEW_Cream_and_Crumbs_Updated.md`, `Cream & Crumbs Bakery Emblem.png`)
- `.ai/` — Project memory documentation (13 files)

## Backend (`backend/`)
- `backend/server.js` — Express server entry point
- `backend/src/app.js` — Express app setup, security headers (`helmet`), CORS, `/api/v1/health`, `/api/v1/admin`
- `backend/src/config/env.js` — Environment configuration loader
- `backend/src/config/supabase.js` — Admin (service role) & Auth Supabase clients
- `backend/src/middleware/auth.js` — `requireAuth`, `requireRole`, `requireAdmin`
- `backend/src/middleware/validate.js` — Zod request body validator
- `backend/src/middleware/upload.js` — `multer` memory upload with MIME & 8 MB limit
- `backend/src/middleware/errorHandler.js` — Unified JSON error & 404 handlers
- `backend/src/validators/adminValidators.js` — Zod schemas & `VALID_ORDER_TRANSITIONS`
- `backend/src/services/activityLogService.js` — Safe audit logging & admin notifications
- `backend/src/services/storageService.js` — Supabase Storage upload, delete & signed URLs
- `backend/src/controllers/authController.js` — Admin profile endpoints
- `backend/src/controllers/dashboardController.js` — Real DB dashboard aggregations
- `backend/src/controllers/categoryController.js` — Category & subcategory CRUD + image upload + safe delete
- `backend/src/controllers/productController.js` — Products, multi-images, variants & option groups CRUD
- `backend/src/controllers/inventoryController.js` — Stock list, atomic adjustments, movement history
- `backend/src/controllers/orderController.js` — Order list, detail, validated status transitions, notes
- `backend/src/controllers/customerController.js` — Customer directory, addresses & order history
- `backend/src/controllers/couponController.js` — Coupons & festival offers CRUD
- `backend/src/controllers/contentController.js` — Banners, gallery & website content CMS
- `backend/src/controllers/taxInvoiceController.js` — GST configurations & immutable invoice snapshots
- `backend/src/controllers/settingsController.js` — Business, operating hours, delivery & pickup settings
- `backend/src/controllers/logsController.js` — Notifications & activity logs
- `backend/src/routes/adminRoutes.js` — Protected `/api/v1/admin/*` router
- `backend/tests/adminApi.test.js` — Automated Vitest + Supertest API test suite

## Frontend (`frontend/`)
- `frontend/index.html` — Loads `Cormorant Garamond` & `DM Sans` fonts
- `frontend/public/emblem.png` — Brand emblem copy for admin UI
- `frontend/src/styles/index.css` — Tailwind CSS v4 + `DESIGN.md` tokens
- `frontend/src/utils/supabase.js` — Browser Supabase client
- `frontend/src/services/api.js` — Authenticated REST API client & formatters
- `frontend/src/context/AuthContext.jsx` — Admin session & Supabase Auth state
- `frontend/src/context/ToastContext.jsx` — Accessible toast notifications
- `frontend/src/components/common/UiComponents.jsx` — Button, DashboardCard, StatusBadge, FormInput/Select/Textarea, SearchBar, Loading/Empty/Error states, Pagination
- `frontend/src/components/common/DataTable.jsx` — DataTable, Modal, ConfirmationDialog
- `frontend/src/components/common/ImageUploader.jsx` — File picker trigger
- `frontend/src/components/layout/AdminLayout.jsx` — Responsive sidebar, top bar, breadcrumbs, profile menu
- `frontend/src/components/layout/ProtectedAdminRoute.jsx` — Route auth guard
- `frontend/src/pages/admin/AdminLoginPage.jsx` — Admin login & password reset
- `frontend/src/pages/admin/DashboardPage.jsx` — Live DB overview dashboard
- `frontend/src/pages/admin/CategoriesPage.jsx` — Categories & subcategories manager
- `frontend/src/pages/admin/ProductsListPage.jsx` — Product catalog list & archive
- `frontend/src/pages/admin/ProductFormPage.jsx` — Add/Edit product + multi-image gallery
- `frontend/src/pages/admin/VariantsOptionsPage.jsx` — Variants & customization options
- `frontend/src/pages/admin/InventoryPage.jsx` — Stock levels & movement history
- `frontend/src/pages/admin/OrdersListPage.jsx` — Orders list & filters
- `frontend/src/pages/admin/OrderDetailPage.jsx` — Order detail, status workflow, custom reference images
- `frontend/src/pages/admin/CustomersPage.jsx` — Customers list & profile modal
- `frontend/src/pages/admin/CouponsPage.jsx` — Coupons & festival offers
- `frontend/src/pages/admin/ContentPages.jsx` — Banners, website content & gallery
- `frontend/src/pages/admin/TaxesInvoicesPages.jsx` — GST configs & immutable invoices
- `frontend/src/pages/admin/ShippingSettingsPages.jsx` — Delivery, pickup, business settings, hours & admin profile
- `frontend/src/pages/admin/MonitoringPages.jsx` — Notifications & activity logs
- `frontend/src/App.jsx` — Admin router configuration
- `frontend/src/test/adminUi.test.jsx` — Automated Vitest + React Testing Library suite

## Phase 2 Customer Storefront Additions (2026-12-04)

### Backend
- `backend/src/validators/customerValidators.js` — Zod schemas for customer & public store routes
- `backend/src/services/checkoutService.js` — Server-side pricing, coupon eligibility, delivery charges, GST breakdown, and atomic stock deduction with rollback
- `backend/src/controllers/storeController.js` & `backend/src/routes/storeRoutes.js` — Public storefront APIs (`/api/v1/store/*`) with rate limiting
- `backend/src/controllers/customerPortalController.js` & `backend/src/routes/customerRoutes.js` — Authenticated customer APIs (`/api/v1/customer/*`)
- `backend/src/routes/authRoutes.js` — Shared `/api/v1/auth/me` & `/profile`
- `backend/tests/customerApi.test.js` — Automated Vitest suite for store, customer isolation, and checkout calculations

### Frontend
- `frontend/src/components/layout/ProtectedCustomerRoute.jsx` — Customer auth route guard
- `frontend/src/context/StoreSettingsContext.jsx`, `CartContext.jsx`, `WishlistContext.jsx`
- `frontend/src/components/store/StoreLayout.jsx` & `StoreCards.jsx`
- `frontend/src/pages/store/HomePage.jsx`, `ShopPage.jsx`, `ProductDetailPage.jsx`, `CustomCakePage.jsx`, `CartPage.jsx`, `WishlistPage.jsx`, `CustomerAuthPages.jsx`, `AccountPages.jsx`, `CheckoutPage.jsx`, `InfoPages.jsx`
- `frontend/src/test/storeUi.test.jsx` — Storefront UI & RBAC tests
- `migration_phase2_customer.sql` — Incremental Supabase migration for Phase 2 customer tables

## Phase 3 Staff Panel & RBAC Additions (2026-12-04)

### Database
- `migration_phase3_staff.sql` — Incremental Supabase migration adding `staff_profiles`, `roles`, `permissions`, `role_permissions`, `user_roles`, `user_permissions`, `staff_order_assignments`, `staff_tasks`, `staff_notifications`, `staff_activity_logs`, `contact_inquiries` assignment/notes columns, RLS helper functions/policies, and 6 starter roles + 32 permissions

### Backend
- `backend/src/services/rbacService.js` — `resolveEffectivePermissions`, `loadStaffContext`, `recordStaffActivity`, `notifyStaff`
- `backend/src/validators/staffValidators.js` — Zod schemas for staff portal & admin staff/role/permission/task/assignment routes
- `backend/src/controllers/staffController.js` & `backend/src/routes/staffRoutes.js` — RBAC-protected `/api/v1/staff/*` endpoints
- `backend/src/controllers/adminStaffController.js` & updates to `backend/src/routes/adminRoutes.js` — Admin staff provisioning (`supabase.auth.admin`), role/permission management, order assignment, task assignment, staff activity logs & reports
- `backend/src/middleware/auth.js` — Added `requireStaffMember`, `requireActiveStaff`, `requireAnyPermission`, `requirePermission`, `req.correlationId`
- `backend/tests/staffApi.test.js` — Automated Vitest suite for RBAC precedence, role/account blocks, unassigned order isolation, and privilege escalation prevention

### Frontend
- `frontend/src/components/layout/ProtectedStaffRoute.jsx` — Staff account + granular permission route guard
- `frontend/src/components/layout/StaffLayout.jsx` — Responsive permission-filtered Staff Portal sidebar shell
- `frontend/src/pages/staff/StaffLoginPage.jsx`, `StaffDashboardPage.jsx`, `StaffProfilePage.jsx`, `StaffOrdersPages.jsx`, `StaffOperationsPages.jsx` — All Staff Portal pages
- `frontend/src/pages/admin/AdminStaffPages.jsx` — Admin All Staff (`AdminStaffListPage`), Staff Details & Individual Permission Matrix (`AdminStaffDetailPage`), Roles & Assigned Staff (`AdminRolesPage`), Staff Tasks (`AdminTasksPage`), and Staff Reports (`AdminStaffReportsPage`)
- `frontend/src/pages/admin/AdminStaffEnhancementPages.jsx` — Dedicated Add New Staff page (`AdminStaffCreatePage` at `/admin/staff/new`), Searchable/Filterable Staff Activity Logs (`AdminStaffActivityLogsPage` at `/admin/staff/activity-logs`), `StaffAvatar`, and module permission grouping helpers
- `frontend/src/pages/admin/OrderDetailPage.jsx` & `frontend/src/components/layout/AdminLayout.jsx` — Added **Assign to Staff** card & **Staff Management** sidebar group (`All Staff`, `Add New Staff`, `Roles & Permissions`, `Staff Activity Logs`)
- `frontend/src/App.jsx` & `frontend/src/context/AuthContext.jsx` — Wired `/staff/*` + `/admin/staff*` routes and staff auth/permission helpers
- `frontend/src/test/staffUi.test.jsx` — Automated Vitest suite for `ProtectedStaffRoute`, `StaffLoginPage`, `AdminStaffListPage`, and `AdminStaffActivityLogsPage`
