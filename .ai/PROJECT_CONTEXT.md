# PROJECT_CONTEXT.md — Cream & Crumbs

**Last Updated:** 2026-12-04  
**Project Status:** Phase 3 Staff Panel Implemented (Pending User Execution of `migration_phase3_staff.sql` & Live Staff QA)

---

## 1. Project Introduction

- **Project Name:** Cream & Crumbs
- **Project Type:** Single-vendor E-commerce Website (Premium Cake & Bakery Store)
- **Operating Scope:** Within a single selected city (exact city and store address pending confirmation)
- **Target Platform:** Responsive web application (desktop, tablet, mobile)
- **Reference Sources:**
  - `ref/PROJECT_REVIEW_Cream_and_Crumbs_Updated.md` (referred to internally as `PROJECT_OVERVIEW.md`)
  - `ref/DESIGN.md`
  - `ref/Cream & Crumbs Bakery Emblem.png`

---

## 2. Business Concept & Model

Cream & Crumbs is a single-vendor online cake and bakery store serving customers for birthdays, weddings, anniversaries, celebrations, and everyday occasions.

- **Single-Vendor Model:** Managed exclusively by the bakery owner/admin. Multi-vendor seller registration is explicitly out of scope.
- **Confirmed Selling Model:**
  - Ready-made cakes, cupcakes, dessert boxes, pastries, and brownies.
  - Customised cake requests with preference selection and reference image upload, subject to owner/admin review.
  - Both **Home Delivery** (within the supported city) and **Store Pickup** fulfilment options.
  - **GST Invoice** generation for orders (applicable tax details pending confirmation).

---

## 3. Target Audience

All customers within the bakery's supported city/service area, including:
- Individuals and families celebrating birthdays, weddings, anniversaries, and special events.
- Party/event organizers.
- Everyday dessert buyers (cupcakes, pastries, brownies, dessert boxes).
- Customers seeking personalised/customised cakes.

*(Specific age range and typical spending range have not been defined.)*

---

## 4. Confirmed Requirements vs. Pending Items

### Confirmed Requirements
1. **Brand Name:** Cream & Crumbs (`ref/Cream & Crumbs Bakery Emblem.png` provided).
2. **Store Type:** Single-vendor bakery store.
3. **Management Model:** Multi-role single-vendor bakery operations managed by Admin (`role = 'admin'`) plus authorized Staff members (`role = 'staff'`) governed by granular RBAC roles & individual permission overrides (`DEC-014`, superseding earlier `DEC-008` deferral).
4. **Seven Product Groups:**
   - Birthday Cakes
   - Wedding Cakes
   - Anniversary Cakes
   - Cupcakes
   - Customised Cakes
   - Dessert Boxes
   - Pastries and Brownies
   *(Listed subcategories are suggested examples pending actual menu confirmation.)*
5. **Custom Cake Request Options:** Flavour, size, design/theme, toppings, personalised message, and **reference cake image upload** for admin review.
6. **Fulfilment Options:** Home Delivery (within city) and Store Pickup.
7. **Tax/Invoicing:** GST invoices are required.
8. **Technology Stack:** React.js + Vite (frontend), Node.js + Express.js (backend), Supabase (PostgreSQL database, auth & storage where appropriate).
9. **Design Approach:** Custom design inspired by the "The Cake Haven" visual direction documented in `ref/DESIGN.md` (warm editorial artisan bakery aesthetic), not a literal copy.

### Pending Confirmation (Do Not Assume)
- Exact operating city, store address, operating hours, delivery radius/zones, charges, time slots, and cut-off rules.
- Tagline wording.
- Final approval of `DESIGN.md` color palette and logo treatment (including header wordmark vs. emblem cleanup).
- Individual customer feature selections (wishlist, reviews/ratings, blog, newsletter, coupons, guest vs. registered checkout).
- Individual admin feature selections (inventory/stock tracking, content/blog management, reports).
- Custom cake workflow rules (quote-first vs. fixed pricing, advance payment, lead times).
- Payment methods (UPI, GPay, PhonePe, cards, net banking, COD) and payment gateway (e.g., Razorpay).
- GST registration details, GSTIN, tax rates, HSN/SAC codes, and invoice format.
- Hosting/deployment providers and domain details.

---

## 5. Design Direction (`ref/DESIGN.md`)

- **Aesthetic:** Warm editorial artisan bakery storefront — welcoming, handcrafted, product-led, calm rather than crowded.
- **Estimated Color Palette (pending final sign-off):**
  - Page background: Warm Ivory `#F7F2EB`
  - Surface / Cards: Pale Warm Beige `#F1E8DE`
  - Raised Surface (reviews/inputs): `#FBF8F3`
  - Primary Text: Deep Cocoa `#35271F` (Muted: `#76675D`)
  - Primary Action: Medium Chocolate `#754A32` (Hover: `#5F3927`)
  - Footer Surface: Dark Cocoa `#4A2C1F` (Text: `#F8F0E6`)
  - Accent: Muted Caramel/Gold `#B58B58`
  - Borders: `#E2D7CA` | Success: `#52765A` | Error: `#A84436` | Focus: `#93653E`
- **Typography:** `Cormorant Garamond` (display serif headings, sentence case) + `DM Sans` (body/UI sans-serif).
- **Layout & Breakpoints:** Max content width 1240–1320 px, 4 px spacing rhythm, pill-shaped buttons (`999 px`), WCAG 2.2 AA contrast, `prefers-reduced-motion` support, responsive across 320 px to 1280 px+.
- **Homepage Flow:** Minimal header → Split editorial hero + 3 value propositions → Shop by Category → Best Sellers → Brand Story → Testimonials → Dark Cocoa Footer.

---

## 6. Technology Stack & Constraints

- **Frontend:** React.js, Vite, HTML5, CSS3, JavaScript (Responsive).
- **Backend:** Node.js, Express.js (REST API).
- **Database & Services:** Supabase (PostgreSQL, Auth where appropriate, Storage for product & custom-cake images).
- **Hosting & Version Control:** Git + GitHub, Vercel (frontend), suitable Node.js host (backend), Supabase (managed DB/storage/auth).
- **Key Constraints:**
  - Keep frontend and backend responsibilities separate; never expose secret keys or DB service credentials in frontend code.
  - Validate inputs on both frontend and backend.
  - Never hardcode business settings (GST rates, delivery fees, store hours, etc.) that must be configurable.
  - Do not fabricate testimonials, certifications, or allergen-free claims.

---

## 7. Phase 2 Customer Storefront Summary (2026-12-04)

- **Customer Modules Built:** Homepage, Shop/Categories (7 groups + subcategories, search/filter/sort/pagination), Product Detail Page (multi-image zoom, variants, option groups, allergens, verified reviews), Custom Cake Ordering (reference image upload + quote-first workflow), Shopping Cart (guest localStorage + authenticated DB sync + drawer), Wishlist, Customer Auth (Supabase Auth), Account & Addresses, Checkout (delivery/pickup, date/slots, server-side coupon & GST calculation, pending-payment order creation), Order Tracking, and Info/Policy pages (`About`, `Contact`, `Gallery`, `Blog`, `FAQ`, `Policies`).
- **Boundaries Preserved:** Admin Panel workflows preserved without disruption; live Payment Gateway intentionally excluded.

---

## 8. Phase 3 Staff Panel & RBAC Summary (2026-12-04)

- **Staff Portal Built:** `/staff/login`, `/staff/dashboard`, `/staff/profile`, `/staff/orders`, `/staff/orders/:id`, `/staff/inventory`, `/staff/deliveries`, `/staff/support`, `/staff/tasks`, `/staff/notifications`.
- **Admin Staff Governance Built:** **Staff Management** sidebar section (`All Staff` `/admin/staff`, `Add New Staff` `/admin/staff/new`, `Roles & Permissions` `/admin/roles`, `Staff Activity Logs` `/admin/staff/activity-logs`), plus `/admin/staff/:id`, `/admin/tasks`, `/admin/staff-reports`, and **Assign to Staff** integration on `/admin/orders/:id`.
- **RBAC Enforcement:** Multi-layer enforcement (Supabase RLS helpers `is_active_staff()` checking `deleted_at IS NULL` & `staff_has_permission()`, Express middleware `requireActiveStaff` / `requirePermission` / `requireAnyPermission` + `403 SUPER_ADMIN_PROTECTED`, and React `ProtectedStaffRoute` + permission-filtered `StaffLayout`) with strict precedence (`Account Active Gate -> Explicit Deny -> Explicit Allow -> Role Permissions -> Default Deny`).
