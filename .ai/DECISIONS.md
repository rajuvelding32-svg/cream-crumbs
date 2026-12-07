# DECISIONS.md — Cream & Crumbs

**Last Updated:** 2026-12-04

---

## Confirmed Decisions

| ID | Date | Decision | Reason / Source |
|---|---|---|---|
| DEC-001 | 2026-12-03 | Brand name is **Cream & Crumbs**, operating as a **single-vendor** online cake and bakery store within a single city. | Confirmed in `ref/PROJECT_REVIEW_Cream_and_Crumbs_Updated.md` (Sections 1, 2, 14, 18). |
| DEC-002 | 2026-12-03 | Seven core product groups: Birthday Cakes, Wedding Cakes, Anniversary Cakes, Cupcakes, Customised Cakes, Dessert Boxes, Pastries and Brownies. | Confirmed in `ref/PROJECT_REVIEW_Cream_and_Crumbs_Updated.md` (Section 4 & 18). |
| DEC-003 | 2026-12-03 | Customised cakes support selecting flavour, size, design/theme, toppings, personalised message, and uploading a reference cake image. | Confirmed in `ref/PROJECT_REVIEW_Cream_and_Crumbs_Updated.md` (Sections 5 & 18). |
| DEC-004 | 2026-12-03 | Fulfilment supports both **Home Delivery** and **Store Pickup**. | Confirmed in `ref/PROJECT_REVIEW_Cream_and_Crumbs_Updated.md` (Sections 7, 12, 18). |
| DEC-005 | 2026-12-03 | **GST invoices** are required for relevant orders. | Confirmed in `ref/PROJECT_REVIEW_Cream_and_Crumbs_Updated.md` (Sections 13 & 18). |
| DEC-006 | 2026-12-03 | Technology stack: React.js + Vite (frontend), Node.js + Express.js (backend), Supabase PostgreSQL/Auth/Storage, Git/GitHub, Vercel (frontend). | Confirmed in `ref/PROJECT_REVIEW_Cream_and_Crumbs_Updated.md` (Section 17) & prompt architecture. |
| DEC-007 | 2026-12-03 | Visual direction is an original custom design inspired by `ref/DESIGN.md` (warm editorial artisan bakery), not a duplicate of "The Cake Haven". | Confirmed in `ref/PROJECT_REVIEW_Cream_and_Crumbs_Updated.md` (Sections 8, 16) & `ref/DESIGN.md` (Section 1.2). |
| DEC-008 | 2026-12-03 | Keep Node.js + Express.js REST API layer between React frontend and Supabase; adopt Tailwind CSS v4/v3 mapped to `DESIGN.md` tokens; merge Setup + `database_setup.sql` + Complete Admin Panel as Phase 1. | Confirmed by user (`CONFIRM`) on 2026-12-03. |
| DEC-009 | 2026-12-03 | Phase 1 includes finished-goods/variant inventory tracking & movement history (no raw-material/recipe BOMs) and coupon/festival-offer management; Supplier directory (`suppliers`) excluded/deferred for now. | Confirmed by user (`CONFIRM`) on 2026-12-03. |
| DEC-010 | 2026-12-03 | Currency defaults to `INR` (`₹`); GSTIN nullable and GST rates editable (`0.00` placeholder until official business details are entered), supporting inclusive/exclusive mode. | Confirmed by user (`CONFIRM`) on 2026-12-03. |
| DEC-011 | 2026-12-03 | First admin user provisioned manually in Supabase Auth Dashboard and promoted via SQL snippet (no hardcoded passwords). Temporary use of emblem + `Cormorant Garamond` wordmark in admin UI. | Confirmed by user (`CONFIRM`) on 2026-12-03. |
| DEC-012 | 2026-12-04 | Phase 2 incremental DB migration (`migration_phase2_customer.sql`) adds `wishlists`, `cart_items`, `product_reviews`, `contact_inquiries`, `newsletter_subscribers`, and `orders.idempotency_key`; reuses `orders` (`order_type='custom'`) + `order_customizations` + `order_reference_images` for custom cake requests. | Confirmed by user (`CONFIRM`) on 2026-12-04. |
| DEC-013 | 2026-12-04 | Phase 2 includes Blog & Newsletter routes, editable `website_content` policy/FAQ pages, pending-payment checkout (`order_status='pending'`, `payment_status='pending'`, no payment gateway), and Admin custom-cake quote price action on `OrderDetailPage`. | Confirmed by user (`CONFIRM`) on 2026-12-04. |
| DEC-014 | 2026-12-04 | Phase 3 formally introduces the Staff Panel & RBAC system, overriding the initial admin-only deferral in `DEC-008` / `PROJECT_REVIEW` Section 10. Staff management is strictly controlled by Admin and uses least-privilege RBAC. | Confirmed by user (`CONFIRM`) on 2026-12-04. |
| DEC-015 | 2026-12-04 | Permission Precedence: (1) Account gate (`profiles.role='staff'`, `profiles.is_active=true`, `staff_profiles.status='active'`), (2) Explicit `user_permissions` `deny` overrides all grants, (3) Explicit `user_permissions` `allow` overrides missing role grants, (4) Active `user_roles -> role_permissions`, (5) Default deny. | Confirmed by user (`CONFIRM`) on 2026-12-04. |
| DEC-016 | 2026-12-04 | Staff accounts are provisioned via Supabase Auth Admin API (`inviteUserByEmail` or admin-set temporary password via `createUser`) with zero plaintext passwords stored in DB tables. | Confirmed by user (`CONFIRM`) on 2026-12-04. |
| DEC-017 | 2026-12-04 | Admin Staff Deletion defaults to reversible soft-delete/archive (`staff_profiles.deleted_at`, `status='inactive'`, `profiles.is_active=false`, active roles & `'allow'` overrides revoked, Supabase Auth ban applied) preserving historical orders and immutable `staff_activity_logs`; Super Admin accounts (`role='admin'`) return `403 SUPER_ADMIN_PROTECTED`. | Confirmed by user (`CONFIRM`) on 2026-12-04. |

---

## Pending Decisions (Awaiting User Clarification)

| ID | Topic | Options / Conflict | Status |
|---|---|---|---|
| PND-001 | Staff Panel (Phase 4) vs. Admin-Only | Admin-only confirmed for initial plan; staff panel excluded from Phase 1 while keeping `profiles.role` extensible. | **Resolved (`DEC-008`)** |
| PND-002 | Color Palette & Typography | Adopt `ref/DESIGN.md` warm ivory/cocoa/caramel tokens (`#F7F2EB`, `#754A32`, `#4A2C1F`, `#B58B58`) + `Cormorant Garamond` / `DM Sans`. | **Confirmed (`DEC-008`)** |
| PND-003 | Category Display (6 vs 7) & Naming | Seed all 7 `PROJECT_REVIEW` categories in DB/Admin; homepage 6-vs-7 display remains a Phase 2/Customer storefront choice. | **Phase 1 Seeded (7)** |
| PND-004 | Payment Gateway & Methods | Razorpay vs. other; UPI/GPay/PhonePe/Cards/Net Banking/COD; online prepayment vs. COD rules. | **Deferred to Payment Phase** |
| PND-005 | GST Configuration | Editable `tax_configurations` built in Phase 1; actual GSTIN and rates entered by owner later. | **Confirmed Architecture (`DEC-010`)** |
| PND-006 | Custom Cake Workflow | Schema supports both custom cake fields & reference images; checkout payment/quote UX finalized in Customer Phase. | **Deferred to Customer Phase** |
| PND-007 | Operating City, Delivery & Pickup | Editable `delivery_settings`, `pickup_settings`, and `operating_hours` built in Phase 1; owner configures actual address/zones. | **Confirmed Architecture (`DEC-010`)** |
| PND-008 | Optional Feature Scope | Inventory & Coupons confirmed for Phase 1; Customer wishlist/reviews/blog deferred to Customer Phase. | **Confirmed (`DEC-009`)** |
| PND-009 | Logo & Tagline | Use emblem + typographic wordmark; tagline editable in `business_settings`. | **Confirmed (`DEC-011`)** |
| PND-010 | Backend Host & Domain | Hosting platform for Express backend and custom domain plans. | **Deferred to Deployment Phase** |
| PND-011 | Backend Architecture (Express vs. Direct Supabase) | Keep Node.js + Express.js REST API alongside Supabase. | **Confirmed (`DEC-008`)** |
| PND-012 | Frontend Styling (Tailwind CSS) | Use Tailwind CSS mapped to `DESIGN.md` tokens. | **Confirmed (`DEC-008`)** |
| PND-013 | Phase Scope Alignment | Phase 1 = Setup + `database_setup.sql` + Complete Admin Panel. | **Confirmed (`DEC-008`)** |
| PND-014 | Supplier Management Module | Exclude supplier directory from Phase 1. | **Confirmed (`DEC-009`)** |
| PND-015 | Festival Offers, Inventory & Admin Provisioning | Finished-goods inventory + coupons included; manual Supabase Auth user + SQL role promotion. | **Confirmed (`DEC-009`, `DEC-011`)** |
