-- =====================================================
-- CREAM & CRUMBS
-- CONSOLIDATED DATABASE SETUP
-- SUPABASE POSTGRESQL
-- =====================================================
-- Instructions:
-- 1. Open your Supabase project -> SQL Editor -> New query.
-- 2. Paste this entire script and run it in order.
-- 3. Do NOT store plaintext passwords or secrets in SQL.
-- 4. After creating your admin user in Supabase Auth Dashboard,
--    run the admin promotion snippet provided in the manual setup guide.
-- =====================================================
                                      
-- =====================================================
-- 01. Extensions and prerequisites
-- =====================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =====================================================
-- 02. Custom types and lookup structures
-- =====================================================
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('admin', 'customer', 'staff');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE product_type_enum AS ENUM ('ready_made', 'customizable', 'both');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE inventory_unit_enum AS ENUM ('pcs', 'box', 'kg', 'g', 'l');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE stock_movement_type_enum AS ENUM ('initial', 'restock', 'adjustment', 'sale', 'return', 'damage');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE discount_type_enum AS ENUM ('percentage', 'fixed');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE order_type_enum AS ENUM ('ready_made', 'pre_order', 'custom');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE fulfilment_method_enum AS ENUM ('home_delivery', 'store_pickup');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE order_status_enum AS ENUM (
    'pending',
    'confirmed',
    'preparing',
    'ready_for_pickup',
    'out_for_delivery',
    'delivered',
    'cancelled'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE payment_status_enum AS ENUM ('pending', 'paid', 'partially_paid', 'failed', 'refunded');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE tax_mode_enum AS ENUM ('exclusive', 'inclusive');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- =====================================================
-- 03. Authentication profiles and authorization
-- =====================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text,
  phone text,
  role user_role NOT NULL DEFAULT 'customer',
  avatar_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.profiles IS 'User profile and role mapping linked 1:1 to auth.users. Extensible for future staff roles.';

-- =====================================================
-- 04. Categories and subcategories
-- =====================================================
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid REFERENCES public.categories(id) ON DELETE RESTRICT,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  image_path text,
  image_url text,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  is_archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_categories_not_self_parent CHECK (parent_id IS NULL OR parent_id <> id)
);

-- =====================================================
-- 05. Products and product images
-- =====================================================
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  subcategory_id uuid REFERENCES public.categories(id) ON DELETE RESTRICT,
  tax_configuration_id uuid, -- FK added in Section 18 after tax_configurations exists
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  sku text UNIQUE,
  short_description text,
  full_description text,
  product_type product_type_enum NOT NULL DEFAULT 'ready_made',
  base_price numeric(12,2) NOT NULL CHECK (base_price >= 0),
  mrp numeric(12,2) CHECK (mrp IS NULL OR mrp >= 0),
  discount_price numeric(12,2) CHECK (discount_price IS NULL OR discount_price >= 0),
  prep_time_hours integer NOT NULL DEFAULT 24 CHECK (prep_time_hours >= 0),
  ingredients text,
  allergen_info text,
  is_eggless_available boolean NOT NULL DEFAULT false,
  is_featured boolean NOT NULL DEFAULT false,
  is_available boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  is_archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_products_discount_lte_base CHECK (discount_price IS NULL OR discount_price <= base_price)
);

CREATE TABLE IF NOT EXISTS public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  image_url text NOT NULL,
  alt_text text,
  is_primary boolean NOT NULL DEFAULT false,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- =====================================================
-- 06. Product variants and customization options
-- =====================================================
CREATE TABLE IF NOT EXISTS public.product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sku text UNIQUE,
  variant_name text NOT NULL,
  size_label text,
  weight_grams integer CHECK (weight_grams IS NULL OR weight_grams > 0),
  flavour text,
  price_adjustment numeric(12,2) NOT NULL DEFAULT 0,
  selling_price numeric(12,2) NOT NULL CHECK (selling_price >= 0),
  mrp numeric(12,2) CHECK (mrp IS NULL OR mrp >= 0),
  is_default boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_option_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES public.products(id) ON DELETE CASCADE,
  name text NOT NULL,
  option_type text NOT NULL DEFAULT 'custom',
  is_required boolean NOT NULL DEFAULT false,
  allow_multiple boolean NOT NULL DEFAULT false,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.product_option_groups(id) ON DELETE CASCADE,
  label text NOT NULL,
  price_adjustment numeric(12,2) NOT NULL DEFAULT 0,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- =====================================================
-- 07. Inventory and stock movements
-- =====================================================
CREATE TABLE IF NOT EXISTS public.inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE CASCADE,
  stock_quantity numeric(12,3) NOT NULL DEFAULT 0,
  unit inventory_unit_enum NOT NULL DEFAULT 'pcs',
  low_stock_threshold numeric(12,3) NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  allow_negative_stock boolean NOT NULL DEFAULT false,
  track_inventory boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_inventory_non_negative CHECK (allow_negative_stock OR stock_quantity >= 0)
);

CREATE TABLE IF NOT EXISTS public.stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_id uuid NOT NULL REFERENCES public.inventory(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL,
  movement_type stock_movement_type_enum NOT NULL,
  quantity_change numeric(12,3) NOT NULL,
  previous_quantity numeric(12,3) NOT NULL,
  new_quantity numeric(12,3) NOT NULL,
  reason text NOT NULL,
  reference_type text,
  reference_id uuid,
  acted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- =====================================================
-- 08. Suppliers (Deferred per DEC-009)
-- =====================================================
-- Supplier directory excluded from Phase 1 per approved scope.

-- =====================================================
-- 09. Customers and addresses
-- =====================================================
CREATE TABLE IF NOT EXISTS public.customer_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label text,
  recipient_name text NOT NULL,
  phone text NOT NULL,
  address_line1 text NOT NULL,
  address_line2 text,
  landmark text,
  city text NOT NULL,
  state text,
  postal_code text NOT NULL,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- =====================================================
-- 10. Orders and order items (Historical snapshots)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  customer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  customer_name_snapshot text NOT NULL,
  customer_email_snapshot text,
  customer_phone_snapshot text NOT NULL,
  order_type order_type_enum NOT NULL DEFAULT 'ready_made',
  fulfilment_method fulfilment_method_enum NOT NULL,
  order_status order_status_enum NOT NULL DEFAULT 'pending',
  payment_status payment_status_enum NOT NULL DEFAULT 'pending',
  currency text NOT NULL DEFAULT 'INR',
  subtotal numeric(12,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  discount_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  coupon_code_snapshot text,
  delivery_charge numeric(12,2) NOT NULL DEFAULT 0 CHECK (delivery_charge >= 0),
  tax_total numeric(12,2) NOT NULL DEFAULT 0 CHECK (tax_total >= 0),
  grand_total numeric(12,2) NOT NULL DEFAULT 0 CHECK (grand_total >= 0),
  delivery_address_snapshot jsonb,
  pickup_details_snapshot jsonb,
  scheduled_date date,
  scheduled_time_slot text,
  customer_notes text,
  admin_notes text,
  cancelled_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL,
  product_name_snapshot text NOT NULL,
  sku_snapshot text,
  variant_label_snapshot text,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price numeric(12,2) NOT NULL CHECK (unit_price >= 0),
  discount_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  tax_rate_snapshot numeric(5,2) NOT NULL DEFAULT 0 CHECK (tax_rate_snapshot >= 0),
  tax_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  line_total numeric(12,2) NOT NULL CHECK (line_total >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- =====================================================
-- 11. Order customization and status history
-- =====================================================
CREATE TABLE IF NOT EXISTS public.order_customizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  order_item_id uuid REFERENCES public.order_items(id) ON DELETE CASCADE,
  flavour text,
  size_label text,
  design_theme text,
  toppings jsonb NOT NULL DEFAULT '[]'::jsonb,
  personalised_message text,
  extra_notes text,
  quoted_price numeric(12,2) CHECK (quoted_price IS NULL OR quoted_price >= 0),
  review_status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_reference_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  customization_id uuid REFERENCES public.order_customizations(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  file_name text,
  mime_type text,
  file_size_bytes integer CHECK (file_size_bytes IS NULL OR file_size_bytes > 0),
  uploaded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  from_status order_status_enum,
  to_status order_status_enum NOT NULL,
  changed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- =====================================================
-- 12. Coupons and promotions
-- =====================================================
CREATE TABLE IF NOT EXISTS public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  offer_name text NOT NULL,
  description text,
  discount_type discount_type_enum NOT NULL,
  discount_value numeric(12,2) NOT NULL CHECK (discount_value > 0),
  min_order_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
  max_discount_amount numeric(12,2) CHECK (max_discount_amount IS NULL OR max_discount_amount >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  usage_limit integer CHECK (usage_limit IS NULL OR usage_limit > 0),
  per_customer_limit integer CHECK (per_customer_limit IS NULL OR per_customer_limit > 0),
  times_used integer NOT NULL DEFAULT 0 CHECK (times_used >= 0),
  is_festival_offer boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_coupons_dates CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at >= starts_at),
  CONSTRAINT chk_coupons_percentage_cap CHECK (discount_type <> 'percentage' OR discount_value <= 100)
);

CREATE TABLE IF NOT EXISTS public.coupon_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id uuid NOT NULL REFERENCES public.coupons(id) ON DELETE RESTRICT,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  discount_applied numeric(12,2) NOT NULL CHECK (discount_applied >= 0),
  redeemed_at timestamptz NOT NULL DEFAULT now()
);

-- =====================================================
-- 13. GST and tax configuration
-- =====================================================
CREATE TABLE IF NOT EXISTS public.tax_configurations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  tax_mode tax_mode_enum NOT NULL DEFAULT 'exclusive',
  gstin text,
  legal_business_name text,
  business_state text,
  hsn_sac_code text,
  cgst_rate numeric(5,2) NOT NULL DEFAULT 0 CHECK (cgst_rate >= 0 AND cgst_rate <= 100),
  sgst_rate numeric(5,2) NOT NULL DEFAULT 0 CHECK (sgst_rate >= 0 AND sgst_rate <= 100),
  igst_rate numeric(5,2) NOT NULL DEFAULT 0 CHECK (igst_rate >= 0 AND igst_rate <= 100),
  is_default boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- =====================================================
-- 14. Invoice records and immutable snapshots
-- =====================================================
CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number text NOT NULL UNIQUE,
  order_id uuid NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE RESTRICT,
  issued_at timestamptz NOT NULL DEFAULT now(),
  business_name_snapshot text NOT NULL,
  business_gstin_snapshot text,
  business_address_snapshot text,
  business_state_snapshot text,
  customer_name_snapshot text NOT NULL,
  customer_billing_address_snapshot jsonb,
  customer_gstin_snapshot text,
  tax_mode_snapshot tax_mode_enum NOT NULL,
  subtotal numeric(12,2) NOT NULL CHECK (subtotal >= 0),
  discount_total numeric(12,2) NOT NULL DEFAULT 0 CHECK (discount_total >= 0),
  delivery_charge numeric(12,2) NOT NULL DEFAULT 0 CHECK (delivery_charge >= 0),
  cgst_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (cgst_amount >= 0),
  sgst_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (sgst_amount >= 0),
  igst_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (igst_amount >= 0),
  tax_total numeric(12,2) NOT NULL DEFAULT 0 CHECK (tax_total >= 0),
  grand_total numeric(12,2) NOT NULL CHECK (grand_total >= 0),
  invoice_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.invoice_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  order_item_id uuid REFERENCES public.order_items(id) ON DELETE SET NULL,
  description_snapshot text NOT NULL,
  hsn_sac_snapshot text,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price numeric(12,2) NOT NULL CHECK (unit_price >= 0),
  discount_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  taxable_value numeric(12,2) NOT NULL CHECK (taxable_value >= 0),
  cgst_rate numeric(5,2) NOT NULL DEFAULT 0 CHECK (cgst_rate >= 0),
  cgst_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (cgst_amount >= 0),
  sgst_rate numeric(5,2) NOT NULL DEFAULT 0 CHECK (sgst_rate >= 0),
  sgst_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (sgst_amount >= 0),
  igst_rate numeric(5,2) NOT NULL DEFAULT 0 CHECK (igst_rate >= 0),
  igst_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (igst_amount >= 0),
  line_total numeric(12,2) NOT NULL CHECK (line_total >= 0)
);

-- =====================================================
-- 15. Website banners, gallery, and content
-- =====================================================
CREATE TABLE IF NOT EXISTS public.banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text,
  placement text NOT NULL DEFAULT 'hero',
  desktop_image_path text,
  desktop_image_url text,
  mobile_image_path text,
  mobile_image_url text,
  cta_label text,
  cta_destination text,
  display_order integer NOT NULL DEFAULT 0,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_banners_dates CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at >= starts_at)
);

CREATE TABLE IF NOT EXISTS public.gallery_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text,
  caption text,
  collection_name text,
  storage_path text NOT NULL,
  image_url text NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.website_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key text NOT NULL UNIQUE,
  title text,
  subtitle text,
  body text,
  media_url text,
  content_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- =====================================================
-- 16. Shipping, pickup, operating hours, and business settings
-- =====================================================
CREATE TABLE IF NOT EXISTS public.business_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton_key text NOT NULL UNIQUE DEFAULT 'default' CHECK (singleton_key = 'default'),
  bakery_name text NOT NULL DEFAULT 'Cream & Crumbs',
  tagline text,
  brand_description text,
  logo_url text,
  contact_email text,
  contact_phone text,
  address_line text,
  city text,
  state text,
  postal_code text,
  social_links jsonb NOT NULL DEFAULT '{}'::jsonb,
  currency_code text NOT NULL DEFAULT 'INR',
  currency_symbol text NOT NULL DEFAULT '₹',
  price_display_mode tax_mode_enum NOT NULL DEFAULT 'exclusive',
  order_prefix text NOT NULL DEFAULT 'CC',
  invoice_prefix text NOT NULL DEFAULT 'CC-INV',
  accepting_orders boolean NOT NULL DEFAULT true,
  default_prep_time_hours integer NOT NULL DEFAULT 24 CHECK (default_prep_time_hours >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.operating_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  day_of_week smallint NOT NULL UNIQUE CHECK (day_of_week BETWEEN 0 AND 6),
  day_name text NOT NULL,
  open_time time,
  close_time time,
  is_closed boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.delivery_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton_key text NOT NULL UNIQUE DEFAULT 'default' CHECK (singleton_key = 'default'),
  is_enabled boolean NOT NULL DEFAULT true,
  operating_city text,
  service_areas jsonb NOT NULL DEFAULT '[]'::jsonb,
  base_delivery_charge numeric(12,2) NOT NULL DEFAULT 0 CHECK (base_delivery_charge >= 0),
  free_delivery_above numeric(12,2) CHECK (free_delivery_above IS NULL OR free_delivery_above >= 0),
  min_order_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
  default_prep_time_hours integer NOT NULL DEFAULT 24 CHECK (default_prep_time_hours >= 0),
  order_cutoff_time time,
  available_time_slots jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pickup_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton_key text NOT NULL UNIQUE DEFAULT 'default' CHECK (singleton_key = 'default'),
  is_enabled boolean NOT NULL DEFAULT true,
  pickup_address text,
  collection_instructions text,
  default_prep_time_hours integer NOT NULL DEFAULT 4 CHECK (default_prep_time_hours >= 0),
  available_time_slots jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- =====================================================
-- 17. Notifications and activity logs
-- =====================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  entity_type text,
  entity_id uuid,
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_email text,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- =====================================================
-- 18. Indexes and deferred constraints
-- =====================================================
DO $$ BEGIN
  ALTER TABLE public.products
    ADD CONSTRAINT fk_products_tax_configuration
    FOREIGN KEY (tax_configuration_id)
    REFERENCES public.tax_configurations(id)
    ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_categories_parent ON public.categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_categories_active_order ON public.categories(is_active, is_archived, display_order);

CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_subcategory ON public.products(subcategory_id);
CREATE INDEX IF NOT EXISTS idx_products_active_featured ON public.products(is_active, is_archived, is_featured);
CREATE INDEX IF NOT EXISTS idx_product_images_product ON public.product_images(product_id, display_order);
CREATE INDEX IF NOT EXISTS idx_product_variants_product ON public.product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_product_option_groups_product ON public.product_option_groups(product_id);
CREATE INDEX IF NOT EXISTS idx_product_options_group ON public.product_options(group_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_inventory_product_no_variant
  ON public.inventory(product_id) WHERE variant_id IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_inventory_product_variant
  ON public.inventory(product_id, variant_id) WHERE variant_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_stock_movements_inventory ON public.stock_movements(inventory_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_customer_addresses_customer ON public.customer_addresses(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer_created ON public.orders(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(order_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_customizations_order ON public.order_customizations(order_id);
CREATE INDEX IF NOT EXISTS idx_order_status_history_order ON public.order_status_history(order_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_coupons_active_dates ON public.coupons(is_active, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_invoices_issued_at ON public.invoices(issued_at DESC);
CREATE INDEX IF NOT EXISTS idx_banners_active_order ON public.banners(is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_gallery_active_order ON public.gallery_images(is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON public.notifications(is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON public.activity_logs(created_at DESC);

-- =====================================================
-- 19. Database functions
-- =====================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    'customer'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.log_order_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.order_status_history (order_id, from_status, to_status, changed_by, note)
    VALUES (NEW.id, NULL, NEW.order_status, auth.uid(), 'Order created');
  ELSIF NEW.order_status IS DISTINCT FROM OLD.order_status THEN
    INSERT INTO public.order_status_history (order_id, from_status, to_status, changed_by, note)
    VALUES (NEW.id, OLD.order_status, NEW.order_status, auth.uid(), 'Status updated');
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.adjust_inventory_stock(
  p_inventory_id uuid,
  p_quantity_change numeric,
  p_movement_type stock_movement_type_enum,
  p_reason text,
  p_acted_by uuid DEFAULT NULL
)
RETURNS public.inventory
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inv public.inventory;
  v_new_qty numeric(12,3);
BEGIN
  SELECT * INTO v_inv
  FROM public.inventory
  WHERE id = p_inventory_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Inventory record % not found', p_inventory_id;
  END IF;

  v_new_qty := v_inv.stock_quantity + p_quantity_change;
  IF NOT v_inv.allow_negative_stock AND v_new_qty < 0 THEN
    RAISE EXCEPTION 'Insufficient stock: resulting quantity (%) cannot be negative', v_new_qty;
  END IF;

  UPDATE public.inventory
  SET stock_quantity = v_new_qty,
      updated_at = now()
  WHERE id = p_inventory_id
  RETURNING * INTO v_inv;

  INSERT INTO public.stock_movements (
    inventory_id, product_id, variant_id, movement_type,
    quantity_change, previous_quantity, new_quantity, reason, acted_by
  ) VALUES (
    v_inv.id, v_inv.product_id, v_inv.variant_id, p_movement_type,
    p_quantity_change, v_new_qty - p_quantity_change, v_new_qty,
    COALESCE(NULLIF(trim(p_reason), ''), 'Manual stock adjustment'),
    COALESCE(p_acted_by, auth.uid())
  );

  RETURN v_inv;
END;
$$;

-- =====================================================
-- 20. Database triggers
-- =====================================================
DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_product_images_updated_at ON public.product_images;
CREATE TRIGGER trg_product_images_updated_at BEFORE UPDATE ON public.product_images FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_product_variants_updated_at ON public.product_variants;
CREATE TRIGGER trg_product_variants_updated_at BEFORE UPDATE ON public.product_variants FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_product_option_groups_updated_at ON public.product_option_groups;
CREATE TRIGGER trg_product_option_groups_updated_at BEFORE UPDATE ON public.product_option_groups FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_product_options_updated_at ON public.product_options;
CREATE TRIGGER trg_product_options_updated_at BEFORE UPDATE ON public.product_options FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_inventory_updated_at ON public.inventory;
CREATE TRIGGER trg_inventory_updated_at BEFORE UPDATE ON public.inventory FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_customer_addresses_updated_at ON public.customer_addresses;
CREATE TRIGGER trg_customer_addresses_updated_at BEFORE UPDATE ON public.customer_addresses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_order_customizations_updated_at ON public.order_customizations;
CREATE TRIGGER trg_order_customizations_updated_at BEFORE UPDATE ON public.order_customizations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_coupons_updated_at ON public.coupons;
CREATE TRIGGER trg_coupons_updated_at BEFORE UPDATE ON public.coupons FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_tax_configurations_updated_at ON public.tax_configurations;
CREATE TRIGGER trg_tax_configurations_updated_at BEFORE UPDATE ON public.tax_configurations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_banners_updated_at ON public.banners;
CREATE TRIGGER trg_banners_updated_at BEFORE UPDATE ON public.banners FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_gallery_images_updated_at ON public.gallery_images;
CREATE TRIGGER trg_gallery_images_updated_at BEFORE UPDATE ON public.gallery_images FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_website_content_updated_at ON public.website_content;
CREATE TRIGGER trg_website_content_updated_at BEFORE UPDATE ON public.website_content FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_business_settings_updated_at ON public.business_settings;
CREATE TRIGGER trg_business_settings_updated_at BEFORE UPDATE ON public.business_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_operating_hours_updated_at ON public.operating_hours;
CREATE TRIGGER trg_operating_hours_updated_at BEFORE UPDATE ON public.operating_hours FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_delivery_settings_updated_at ON public.delivery_settings;
CREATE TRIGGER trg_delivery_settings_updated_at BEFORE UPDATE ON public.delivery_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_pickup_settings_updated_at ON public.pickup_settings;
CREATE TRIGGER trg_pickup_settings_updated_at BEFORE UPDATE ON public.pickup_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

DROP TRIGGER IF EXISTS trg_orders_status_history ON public.orders;
CREATE TRIGGER trg_orders_status_history
  AFTER INSERT OR UPDATE OF order_status ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.log_order_status_change();

-- =====================================================
-- 21. Row Level Security
-- =====================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_option_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_customizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_reference_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tax_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.operating_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pickup_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Profiles
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "profiles_update_own_safe" ON public.profiles;
CREATE POLICY "profiles_update_own_safe" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (auth.uid() = id AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid()))
  );

-- Public catalog / CMS read + Admin full management
DROP POLICY IF EXISTS "categories_public_read" ON public.categories;
CREATE POLICY "categories_public_read" ON public.categories
  FOR SELECT USING ((is_active = true AND is_archived = false) OR public.is_admin());
DROP POLICY IF EXISTS "categories_admin_all" ON public.categories;
CREATE POLICY "categories_admin_all" ON public.categories
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "products_public_read" ON public.products;
CREATE POLICY "products_public_read" ON public.products
  FOR SELECT USING ((is_active = true AND is_archived = false) OR public.is_admin());
DROP POLICY IF EXISTS "products_admin_all" ON public.products;
CREATE POLICY "products_admin_all" ON public.products
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "product_images_public_read" ON public.product_images;
CREATE POLICY "product_images_public_read" ON public.product_images
  FOR SELECT USING (true);
DROP POLICY IF EXISTS "product_images_admin_all" ON public.product_images;
CREATE POLICY "product_images_admin_all" ON public.product_images
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "product_variants_public_read" ON public.product_variants;
CREATE POLICY "product_variants_public_read" ON public.product_variants
  FOR SELECT USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS "product_variants_admin_all" ON public.product_variants;
CREATE POLICY "product_variants_admin_all" ON public.product_variants
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "option_groups_public_read" ON public.product_option_groups;
CREATE POLICY "option_groups_public_read" ON public.product_option_groups
  FOR SELECT USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS "option_groups_admin_all" ON public.product_option_groups;
CREATE POLICY "option_groups_admin_all" ON public.product_option_groups
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "options_public_read" ON public.product_options;
CREATE POLICY "options_public_read" ON public.product_options
  FOR SELECT USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS "options_admin_all" ON public.product_options;
CREATE POLICY "options_admin_all" ON public.product_options
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Admin-only tables
DROP POLICY IF EXISTS "inventory_admin_all" ON public.inventory;
CREATE POLICY "inventory_admin_all" ON public.inventory
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "stock_movements_admin_all" ON public.stock_movements;
CREATE POLICY "stock_movements_admin_all" ON public.stock_movements
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "coupons_admin_all" ON public.coupons;
CREATE POLICY "coupons_admin_all" ON public.coupons
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "coupon_redemptions_admin_or_own" ON public.coupon_redemptions;
CREATE POLICY "coupon_redemptions_admin_or_own" ON public.coupon_redemptions
  FOR SELECT USING (customer_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "tax_configurations_admin_all" ON public.tax_configurations;
CREATE POLICY "tax_configurations_admin_all" ON public.tax_configurations
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "notifications_admin_all" ON public.notifications;
CREATE POLICY "notifications_admin_all" ON public.notifications
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "activity_logs_admin_all" ON public.activity_logs;
CREATE POLICY "activity_logs_admin_all" ON public.activity_logs
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Customer addresses
DROP POLICY IF EXISTS "addresses_own_or_admin" ON public.customer_addresses;
CREATE POLICY "addresses_own_or_admin" ON public.customer_addresses
  FOR ALL USING (customer_id = auth.uid() OR public.is_admin())
  WITH CHECK (customer_id = auth.uid() OR public.is_admin());

-- Orders, items, customizations, history & invoices (Customer sees own; Admin sees/edits all)
DROP POLICY IF EXISTS "orders_own_or_admin_select" ON public.orders;
CREATE POLICY "orders_own_or_admin_select" ON public.orders
  FOR SELECT USING (customer_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "orders_admin_write" ON public.orders;
CREATE POLICY "orders_admin_write" ON public.orders
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "order_items_own_or_admin_select" ON public.order_items;
CREATE POLICY "order_items_own_or_admin_select" ON public.order_items
  FOR SELECT USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_id = auth.uid()
    )
  );
DROP POLICY IF EXISTS "order_items_admin_write" ON public.order_items;
CREATE POLICY "order_items_admin_write" ON public.order_items
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "order_customizations_own_or_admin_select" ON public.order_customizations;
CREATE POLICY "order_customizations_own_or_admin_select" ON public.order_customizations
  FOR SELECT USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_id = auth.uid()
    )
  );
DROP POLICY IF EXISTS "order_customizations_admin_write" ON public.order_customizations;
CREATE POLICY "order_customizations_admin_write" ON public.order_customizations
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "order_ref_images_own_or_admin_select" ON public.order_reference_images;
CREATE POLICY "order_ref_images_own_or_admin_select" ON public.order_reference_images
  FOR SELECT USING (
    public.is_admin() OR uploaded_by = auth.uid() OR EXISTS (
      SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_id = auth.uid()
    )
  );
DROP POLICY IF EXISTS "order_ref_images_admin_write" ON public.order_reference_images;
CREATE POLICY "order_ref_images_admin_write" ON public.order_reference_images
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "order_history_own_or_admin_select" ON public.order_status_history;
CREATE POLICY "order_history_own_or_admin_select" ON public.order_status_history
  FOR SELECT USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_id = auth.uid()
    )
  );
DROP POLICY IF EXISTS "order_history_admin_write" ON public.order_status_history;
CREATE POLICY "order_history_admin_write" ON public.order_status_history
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "invoices_own_or_admin_select" ON public.invoices;
CREATE POLICY "invoices_own_or_admin_select" ON public.invoices
  FOR SELECT USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_id = auth.uid()
    )
  );
DROP POLICY IF EXISTS "invoices_admin_write" ON public.invoices;
CREATE POLICY "invoices_admin_write" ON public.invoices
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "invoice_items_own_or_admin_select" ON public.invoice_items;
CREATE POLICY "invoice_items_own_or_admin_select" ON public.invoice_items
  FOR SELECT USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.invoices inv
      JOIN public.orders o ON o.id = inv.order_id
      WHERE inv.id = invoice_id AND o.customer_id = auth.uid()
    )
  );
DROP POLICY IF EXISTS "invoice_items_admin_write" ON public.invoice_items;
CREATE POLICY "invoice_items_admin_write" ON public.invoice_items
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- CMS & Public Store Settings
DROP POLICY IF EXISTS "banners_public_read" ON public.banners;
CREATE POLICY "banners_public_read" ON public.banners FOR SELECT USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS "banners_admin_all" ON public.banners;
CREATE POLICY "banners_admin_all" ON public.banners FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "gallery_public_read" ON public.gallery_images;
CREATE POLICY "gallery_public_read" ON public.gallery_images FOR SELECT USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS "gallery_admin_all" ON public.gallery_images;
CREATE POLICY "gallery_admin_all" ON public.gallery_images FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "website_content_public_read" ON public.website_content;
CREATE POLICY "website_content_public_read" ON public.website_content FOR SELECT USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS "website_content_admin_all" ON public.website_content;
CREATE POLICY "website_content_admin_all" ON public.website_content FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "business_settings_public_read" ON public.business_settings;
CREATE POLICY "business_settings_public_read" ON public.business_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "business_settings_admin_all" ON public.business_settings;
CREATE POLICY "business_settings_admin_all" ON public.business_settings FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "operating_hours_public_read" ON public.operating_hours;
CREATE POLICY "operating_hours_public_read" ON public.operating_hours FOR SELECT USING (true);
DROP POLICY IF EXISTS "operating_hours_admin_all" ON public.operating_hours;
CREATE POLICY "operating_hours_admin_all" ON public.operating_hours FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "delivery_settings_public_read" ON public.delivery_settings;
CREATE POLICY "delivery_settings_public_read" ON public.delivery_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "delivery_settings_admin_all" ON public.delivery_settings;
CREATE POLICY "delivery_settings_admin_all" ON public.delivery_settings FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "pickup_settings_public_read" ON public.pickup_settings;
CREATE POLICY "pickup_settings_public_read" ON public.pickup_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "pickup_settings_admin_all" ON public.pickup_settings;
CREATE POLICY "pickup_settings_admin_all" ON public.pickup_settings FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- =====================================================
-- 22. Storage buckets and policies
-- =====================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-images', 'product-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('category-images', 'category-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('banners', 'banners', true, 8388608, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('gallery', 'gallery', true, 8388608, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('custom-cake-references', 'custom-cake-references', false, 8388608, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- Public read for storefront media buckets; admin-only write
DROP POLICY IF EXISTS "public_media_read" ON storage.objects;
CREATE POLICY "public_media_read" ON storage.objects
  FOR SELECT USING (bucket_id IN ('product-images', 'category-images', 'banners', 'gallery'));

DROP POLICY IF EXISTS "admin_media_write" ON storage.objects;
CREATE POLICY "admin_media_write" ON storage.objects
  FOR ALL USING (
    bucket_id IN ('product-images', 'category-images', 'banners', 'gallery', 'custom-cake-references')
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id IN ('product-images', 'category-images', 'banners', 'gallery', 'custom-cake-references')
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "customer_custom_ref_upload" ON storage.objects;
CREATE POLICY "customer_custom_ref_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'custom-cake-references'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "customer_custom_ref_read_own" ON storage.objects;
CREATE POLICY "customer_custom_ref_read_own" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'custom-cake-references'
    AND (public.is_admin() OR (storage.foldername(name))[1] = auth.uid()::text)
  );

-- =====================================================
-- 23. Initial configuration and seed records
-- =====================================================
-- Seed the 7 confirmed Cream & Crumbs categories
INSERT INTO public.categories (name, slug, description, display_order, is_active)
VALUES
  ('Birthday Cakes', 'birthday-cakes', 'Celebration cakes crafted for birthdays of every age.', 1, true),
  ('Wedding Cakes', 'wedding-cakes', 'Traditional, designer, and multi-tier wedding cakes.', 2, true),
  ('Anniversary Cakes', 'anniversary-cakes', 'Romantic and personalised cakes for milestone anniversaries.', 3, true),
  ('Cupcakes', 'cupcakes', 'Freshly baked cupcakes in classic and assorted flavours.', 4, true),
  ('Customised Cakes', 'customised-cakes', 'Made-to-order photo, theme, and designer cakes.', 5, true),
  ('Dessert Boxes', 'dessert-boxes', 'Curated brownie, cupcake, and assorted dessert boxes.', 6, true),
  ('Pastries and Brownies', 'pastries-and-brownies', 'Rich chocolate pastries, red velvet slices, and brownies.', 7, true)
ON CONFLICT (slug) DO NOTHING;

-- Seed default editable configuration rows (no fabricated address, GSTIN, or tax rates)
INSERT INTO public.business_settings (
  singleton_key, bakery_name, currency_code, currency_symbol, price_display_mode
) VALUES (
  'default', 'Cream & Crumbs', 'INR', '₹', 'exclusive'
) ON CONFLICT (singleton_key) DO NOTHING;

INSERT INTO public.delivery_settings (singleton_key, is_enabled)
VALUES ('default', true)
ON CONFLICT (singleton_key) DO NOTHING;

INSERT INTO public.pickup_settings (singleton_key, is_enabled)
VALUES ('default', true)
ON CONFLICT (singleton_key) DO NOTHING;

INSERT INTO public.tax_configurations (
  name, tax_mode, cgst_rate, sgst_rate, igst_rate, is_default, is_active
)
SELECT 'Default GST (Unconfigured)', 'exclusive', 0.00, 0.00, 0.00, true, true
WHERE NOT EXISTS (SELECT 1 FROM public.tax_configurations WHERE is_default = true);

INSERT INTO public.operating_hours (day_of_week, day_name, open_time, close_time, is_closed)
VALUES
  (0, 'Sunday', '09:00', '21:00', false),
  (1, 'Monday', '09:00', '21:00', false),
  (2, 'Tuesday', '09:00', '21:00', false),
  (3, 'Wednesday', '09:00', '21:00', false),
  (4, 'Thursday', '09:00', '21:00', false),
  (5, 'Friday', '09:00', '21:00', false),
  (6, 'Saturday', '09:00', '21:00', false)
ON CONFLICT (day_of_week) DO NOTHING;

-- =====================================================
-- 24. Database verification queries (Run selectively)
-- =====================================================
-- 1) Check created tables:
-- SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;
--
-- 2) Check columns:
-- SELECT table_name, column_name, data_type, is_nullable FROM information_schema.columns WHERE table_schema = 'public' ORDER BY table_name, ordinal_position;
--
-- 3) Check foreign keys:
-- SELECT tc.table_name, kcu.column_name, ccu.table_name AS foreign_table, ccu.column_name AS foreign_column
-- FROM information_schema.table_constraints tc
-- JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name
-- JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name = tc.constraint_name
-- WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public';
--
-- 4) Check indexes:
-- SELECT tablename, indexname FROM pg_indexes WHERE schemaname = 'public' ORDER BY tablename, indexname;
--
-- 5) Check RLS enabled:
-- SELECT relname, relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND relkind = 'r' ORDER BY relname;
--
-- 6) Check RLS policies:
-- SELECT tablename, policyname, cmd FROM pg_policies WHERE schemaname = 'public' ORDER BY tablename, policyname;
--
-- 7) Check functions & triggers:
-- SELECT routine_name FROM information_schema.routines WHERE routine_schema = 'public' ORDER BY routine_name;
-- SELECT event_object_table, trigger_name FROM information_schema.triggers WHERE trigger_schema = 'public' ORDER BY event_object_table;
--
-- 8) Check storage buckets & seed records:
-- SELECT id, name, public FROM storage.buckets ORDER BY id;
-- SELECT name, slug, display_order FROM public.categories ORDER BY display_order;
-- SELECT bakery_name, currency_code, currency_symbol FROM public.business_settings;
