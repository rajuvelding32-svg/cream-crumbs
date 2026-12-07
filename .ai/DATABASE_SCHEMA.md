# DATABASE_SCHEMA.md — Cream & Crumbs

**Last Updated:** 2026-12-04  
**Database Engine:** PostgreSQL (Supabase)  
**SQL Scripts:** `database_setup.sql` (Executed), `migration_phase2_customer.sql` (Executed), `migration_phase3_staff.sql` (Executed & Verified Live: 40 permissions, 7 roles)

---

## 1. Consolidated SQL Script (`database_setup.sql`)

Organized into 24 numbered sections (`01` Extensions through `24` Verification Queries).

### Custom Enums
- `user_role`: `'admin'`, `'customer'`, `'staff'` *(extensible for future roles)*
- `product_type_enum`: `'ready_made'`, `'customizable'`, `'both'`
- `inventory_unit_enum`: `'pcs'`, `'box'`, `'kg'`, `'g'`, `'l'`
- `stock_movement_type_enum`: `'initial'`, `'restock'`, `'adjustment'`, `'sale'`, `'return'`, `'damage'`
- `discount_type_enum`: `'percentage'`, `'fixed'`
- `order_type_enum`: `'ready_made'`, `'pre_order'`, `'custom'`
- `fulfilment_method_enum`: `'home_delivery'`, `'store_pickup'`
- `order_status_enum`: `'pending'`, `'confirmed'`, `'preparing'`, `'ready_for_pickup'`, `'out_for_delivery'`, `'delivered'`, `'cancelled'`
- `payment_status_enum`: `'pending'`, `'paid'`, `'partially_paid'`, `'failed'`, `'refunded'`
- `tax_mode_enum`: `'exclusive'`, `'inclusive'`

### Core Tables (28 Tables)
- **Auth:** `profiles` (1:1 `auth.users(id)`)
- **Catalog:** `categories` (`parent_id` self-FK, `ON DELETE RESTRICT`), `products`, `product_images`, `product_variants`, `product_option_groups`, `product_options`
- **Inventory:** `inventory` (unique partial indexes for base product & variant), `stock_movements`
- **Customers:** `customer_addresses`
- **Orders & Historical Snapshots:** `orders`, `order_items`, `order_customizations`, `order_reference_images`, `order_status_history`
- **Promotions:** `coupons`, `coupon_redemptions`
- **GST & Immutable Invoices:** `tax_configurations`, `invoices`, `invoice_items`
- **Content:** `banners`, `gallery_images`, `website_content`
- **Settings:** `business_settings`, `operating_hours`, `delivery_settings`, `pickup_settings`
- **Administration:** `notifications`, `activity_logs`

### Functions & Triggers
- `set_updated_at()` — Auto-updates `updated_at` across mutable tables.
- `is_admin()` (`SECURITY DEFINER`) — Checks active `'admin'` role in `profiles`.
- `handle_new_auth_user()` — Trigger `on_auth_user_created` on `auth.users` creating default `'customer'` profile.
- `log_order_status_change()` — Trigger `trg_orders_status_history` recording order status transitions.
- `adjust_inventory_stock(...)` — Atomic row-locked stock update + `stock_movements` insertion preventing negative stock unless enabled.

### Storage Buckets (`storage.buckets`)
- Public read / Admin write: `product-images`, `category-images`, `banners`, `gallery`
- Private / Authenticated owner + Admin signed URL access: `custom-cake-references`

### Initial Seed Records
- 7 confirmed categories (`Birthday Cakes`, `Wedding Cakes`, `Anniversary Cakes`, `Cupcakes`, `Customised Cakes`, `Dessert Boxes`, `Pastries and Brownies`).
- Default editable singleton rows in `business_settings` (`INR` / `₹`), `delivery_settings`, `pickup_settings`, `tax_configurations` (`0.00%` unconfigured placeholder), and 7 `operating_hours` rows.

---

## 2. Execution Status

- `database_setup.sql`: **Executed by user in Supabase SQL Editor** (2026-12-04)
- Initial Admin Profile: **Created & verified** (`role = 'admin'`, `is_active = true`)
- Storage Buckets & Verification Queries: **Confirmed via user SQL Editor execution**
- `migration_phase2_customer.sql`: **Executed by user in Supabase SQL Editor** (verified `wishlists` live on 2026-12-04)
- `migration_phase3_staff.sql`: **Executed & verified live** (`permissions`: 40 rows; `roles`: 7 rows including protected `super_admin`; `staff_profiles`, `staff_order_assignments`, `staff_tasks`, `staff_notifications`, `staff_activity_logs` live; `adminStaffController.js` uses explicit `fetchProfilesMap` on `profiles` to remain immune to pre-existing `staff_profiles_user_id_fkey` / `user_roles_user_id_fkey` referencing `auth.users`)
