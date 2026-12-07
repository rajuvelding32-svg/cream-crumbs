-- =====================================================
-- CREAM & CRUMBS — PHASE 3 STAFF PANEL & RBAC MIGRATION
-- =====================================================
-- Run this incremental migration in Supabase SQL Editor
-- after database_setup.sql and migration_phase2_customer.sql.
--
-- Rollback note:
--   Drop tables in reverse dependency order (staff_activity_logs,
--   staff_notifications, staff_tasks, staff_order_assignments,
--   user_permissions, user_roles, role_permissions, permissions,
--   roles, staff_profiles), drop helper functions, and drop the 3
--   added columns on contact_inquiries.
-- =====================================================

-- 01. Staff Profiles
CREATE SEQUENCE IF NOT EXISTS public.staff_code_seq START 1;

CREATE TABLE IF NOT EXISTS public.staff_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  staff_code text UNIQUE,
  department text NOT NULL DEFAULT 'General',
  designation text NOT NULL DEFAULT 'Staff Member',
  status text NOT NULL DEFAULT 'invited'
    CHECK (status IN ('invited', 'active', 'inactive', 'suspended')),
  joined_at date NOT NULL DEFAULT CURRENT_DATE,
  last_login_at timestamptz,
  deleted_at timestamptz,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.staff_profiles
  ADD COLUMN IF NOT EXISTS id uuid UNIQUE DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS staff_code text UNIQUE,
  ADD COLUMN IF NOT EXISTS department text NOT NULL DEFAULT 'General',
  ADD COLUMN IF NOT EXISTS designation text NOT NULL DEFAULT 'Staff Member',
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'invited',
  ADD COLUMN IF NOT EXISTS joined_at date NOT NULL DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS last_login_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.staff_profiles'::regclass
      AND conname = 'staff_profiles_user_id_fkey'
      AND confrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.staff_profiles DROP CONSTRAINT IF EXISTS staff_profiles_user_id_fkey;
    ALTER TABLE public.staff_profiles
      ADD CONSTRAINT staff_profiles_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;

  -- Refresh status CHECK constraint in case an older template created a stricter constraint
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.staff_profiles'::regclass
      AND conname = 'staff_profiles_status_check'
  ) THEN
    ALTER TABLE public.staff_profiles DROP CONSTRAINT staff_profiles_status_check;
  END IF;
  ALTER TABLE public.staff_profiles
    ADD CONSTRAINT staff_profiles_status_check
    CHECK (status IN ('invited', 'active', 'inactive', 'suspended'));
END $$;

CREATE OR REPLACE FUNCTION public.assign_staff_code()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.staff_code IS NULL OR btrim(NEW.staff_code) = '' THEN
    NEW.staff_code := 'CC-EMP-' || lpad(nextval('public.staff_code_seq')::text, 4, '0');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_staff_profiles_code ON public.staff_profiles;
CREATE TRIGGER trg_staff_profiles_code
  BEFORE INSERT ON public.staff_profiles
  FOR EACH ROW EXECUTE FUNCTION public.assign_staff_code();

CREATE INDEX IF NOT EXISTS idx_staff_profiles_status ON public.staff_profiles(status);
CREATE INDEX IF NOT EXISTS idx_staff_profiles_dept ON public.staff_profiles(department);

-- 02. Configurable Roles & Permissions
CREATE TABLE IF NOT EXISTS public.roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  name text NOT NULL UNIQUE,
  description text,
  is_system boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.roles
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS is_system boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

UPDATE public.roles
SET is_system = true,
    description = COALESCE(description, 'Protected Super Admin system role')
WHERE key = 'super_admin';

CREATE TABLE IF NOT EXISTS public.permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  module text NOT NULL,
  name text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.role_permissions (
  role_id uuid NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  permission_id uuid NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_roles_user_role UNIQUE (user_id, role_id)
);

ALTER TABLE public.user_roles
  ADD COLUMN IF NOT EXISTS id uuid UNIQUE DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.user_roles'::regclass
      AND conname = 'user_roles_user_id_fkey'
      AND confrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_user_id_fkey;
    ALTER TABLE public.user_roles
      ADD CONSTRAINT user_roles_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.user_roles'::regclass
      AND conname = 'uq_user_roles_user_role'
  ) THEN
    ALTER TABLE public.user_roles
      ADD CONSTRAINT uq_user_roles_user_role UNIQUE (user_id, role_id);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_user_roles_user ON public.user_roles(user_id, is_active);

CREATE TABLE IF NOT EXISTS public.user_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  permission_id uuid NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  effect text NOT NULL CHECK (effect IN ('allow', 'deny')),
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_permissions_user_perm UNIQUE (user_id, permission_id)
);

CREATE INDEX IF NOT EXISTS idx_user_permissions_user ON public.user_permissions(user_id);

-- 03. Staff Order & Delivery Assignments (reuses existing orders table)
CREATE TABLE IF NOT EXISTS public.staff_order_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  staff_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assignment_type text NOT NULL DEFAULT 'order'
    CHECK (assignment_type IN ('order', 'production', 'delivery', 'custom_cake')),
  delivery_status text NOT NULL DEFAULT 'assigned'
    CHECK (delivery_status IN (
      'awaiting_assignment',
      'assigned',
      'preparing_for_dispatch',
      'out_for_delivery',
      'delivered',
      'delivery_failed'
    )),
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes text,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_staff_order_assignment UNIQUE (order_id, staff_user_id, assignment_type)
);

CREATE INDEX IF NOT EXISTS idx_staff_order_assign_staff ON public.staff_order_assignments(staff_user_id, assignment_type);
CREATE INDEX IF NOT EXISTS idx_staff_order_assign_order ON public.staff_order_assignments(order_id);

-- 04. Staff Task Management
CREATE TABLE IF NOT EXISTS public.staff_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  assigned_to uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  priority text NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
  due_at timestamptz,
  completed_at timestamptz,
  comments jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_staff_tasks_assigned ON public.staff_tasks(assigned_to, status, due_at);

-- 05. Staff Notifications (isolated per recipient)
CREATE TABLE IF NOT EXISTS public.staff_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  link_path text,
  entity_type text,
  entity_id uuid,
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_staff_notifications_recipient
  ON public.staff_notifications(recipient_user_id, is_read, created_at DESC);

-- 06. Immutable Staff Activity Logs (preserved even if staff deactivated)
CREATE TABLE IF NOT EXISTS public.staff_activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  action text NOT NULL,
  module text NOT NULL,
  entity_type text,
  entity_id uuid,
  previous_values jsonb,
  new_values jsonb,
  correlation_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_staff_activity_staff_date
  ON public.staff_activity_logs(staff_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_staff_activity_module_date
  ON public.staff_activity_logs(module, created_at DESC);

-- 07. Extend contact_inquiries for Customer Support assignment & notes
ALTER TABLE public.contact_inquiries
  ADD COLUMN IF NOT EXISTS assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS support_notes jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- 08. Updated-at Triggers
DROP TRIGGER IF EXISTS trg_staff_profiles_updated_at ON public.staff_profiles;
CREATE TRIGGER trg_staff_profiles_updated_at BEFORE UPDATE ON public.staff_profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_roles_updated_at ON public.roles;
CREATE TRIGGER trg_roles_updated_at BEFORE UPDATE ON public.roles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_user_permissions_updated_at ON public.user_permissions;
CREATE TRIGGER trg_user_permissions_updated_at BEFORE UPDATE ON public.user_permissions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_staff_order_assignments_updated_at ON public.staff_order_assignments;
CREATE TRIGGER trg_staff_order_assignments_updated_at BEFORE UPDATE ON public.staff_order_assignments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_staff_tasks_updated_at ON public.staff_tasks;
CREATE TRIGGER trg_staff_tasks_updated_at BEFORE UPDATE ON public.staff_tasks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_contact_inquiries_updated_at ON public.contact_inquiries;
CREATE TRIGGER trg_contact_inquiries_updated_at BEFORE UPDATE ON public.contact_inquiries FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 09. Security Helper Functions for RLS
CREATE OR REPLACE FUNCTION public.is_active_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN public.staff_profiles sp ON sp.user_id = p.id
    WHERE p.id = auth.uid()
      AND p.role = 'staff'
      AND p.is_active = true
      AND sp.status = 'active'
      AND sp.deleted_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.staff_has_permission(p_key text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_active_staff()
  AND NOT EXISTS (
    SELECT 1
    FROM public.user_permissions up
    JOIN public.permissions perm ON perm.id = up.permission_id
    WHERE up.user_id = auth.uid()
      AND perm.key = p_key
      AND up.effect = 'deny'
  )
  AND (
    EXISTS (
      SELECT 1
      FROM public.user_permissions up
      JOIN public.permissions perm ON perm.id = up.permission_id
      WHERE up.user_id = auth.uid()
        AND perm.key = p_key
        AND up.effect = 'allow'
    )
    OR EXISTS (
      SELECT 1
      FROM public.user_roles ur
      JOIN public.roles r ON r.id = ur.role_id
      JOIN public.role_permissions rp ON rp.role_id = r.id
      JOIN public.permissions perm ON perm.id = rp.permission_id
      WHERE ur.user_id = auth.uid()
        AND ur.is_active = true
        AND r.is_active = true
        AND perm.key = p_key
    )
  );
$$;

-- 10. Row Level Security
ALTER TABLE public.staff_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_order_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_activity_logs ENABLE ROW LEVEL SECURITY;

-- Staff profiles: own read or admin all
DROP POLICY IF EXISTS "staff_profiles_own_or_admin" ON public.staff_profiles;
CREATE POLICY "staff_profiles_own_or_admin" ON public.staff_profiles
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "staff_profiles_admin_write" ON public.staff_profiles;
CREATE POLICY "staff_profiles_admin_write" ON public.staff_profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Roles & permissions: admin all; active staff read own/active
DROP POLICY IF EXISTS "roles_read_staff_or_admin" ON public.roles;
CREATE POLICY "roles_read_staff_or_admin" ON public.roles
  FOR SELECT USING (public.is_admin() OR public.is_active_staff());
DROP POLICY IF EXISTS "roles_admin_write" ON public.roles;
CREATE POLICY "roles_admin_write" ON public.roles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "permissions_read_staff_or_admin" ON public.permissions;
CREATE POLICY "permissions_read_staff_or_admin" ON public.permissions
  FOR SELECT USING (public.is_admin() OR public.is_active_staff());
DROP POLICY IF EXISTS "permissions_admin_write" ON public.permissions;
CREATE POLICY "permissions_admin_write" ON public.permissions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "role_permissions_read" ON public.role_permissions;
CREATE POLICY "role_permissions_read" ON public.role_permissions
  FOR SELECT USING (public.is_admin() OR public.is_active_staff());
DROP POLICY IF EXISTS "role_permissions_admin_write" ON public.role_permissions;
CREATE POLICY "role_permissions_admin_write" ON public.role_permissions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "user_roles_own_or_admin" ON public.user_roles;
CREATE POLICY "user_roles_own_or_admin" ON public.user_roles
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "user_roles_admin_write" ON public.user_roles;
CREATE POLICY "user_roles_admin_write" ON public.user_roles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "user_permissions_own_or_admin" ON public.user_permissions;
CREATE POLICY "user_permissions_own_or_admin" ON public.user_permissions
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "user_permissions_admin_write" ON public.user_permissions;
CREATE POLICY "user_permissions_admin_write" ON public.user_permissions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Assignments, Tasks & Notifications
DROP POLICY IF EXISTS "staff_order_assignments_select" ON public.staff_order_assignments;
CREATE POLICY "staff_order_assignments_select" ON public.staff_order_assignments
  FOR SELECT USING (staff_user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "staff_order_assignments_admin_write" ON public.staff_order_assignments;
CREATE POLICY "staff_order_assignments_admin_write" ON public.staff_order_assignments
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "staff_tasks_select" ON public.staff_tasks;
CREATE POLICY "staff_tasks_select" ON public.staff_tasks
  FOR SELECT USING (assigned_to = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "staff_tasks_admin_write" ON public.staff_tasks;
CREATE POLICY "staff_tasks_admin_write" ON public.staff_tasks
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "staff_notifications_own_or_admin" ON public.staff_notifications;
CREATE POLICY "staff_notifications_own_or_admin" ON public.staff_notifications
  FOR SELECT USING (recipient_user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "staff_notifications_own_update" ON public.staff_notifications;
CREATE POLICY "staff_notifications_own_update" ON public.staff_notifications
  FOR UPDATE USING (recipient_user_id = auth.uid() OR public.is_admin())
  WITH CHECK (recipient_user_id = auth.uid() OR public.is_admin());

-- Activity logs: immutable for staff; readable by admin only
DROP POLICY IF EXISTS "staff_activity_logs_admin_select" ON public.staff_activity_logs;
CREATE POLICY "staff_activity_logs_admin_select" ON public.staff_activity_logs
  FOR SELECT USING (public.is_admin());

-- 11. Seed Permission Catalog & Starter Roles
INSERT INTO public.permissions (key, module, name, description) VALUES
  ('dashboard.view', 'dashboard', 'View Staff Dashboard', 'Access staff dashboard overview'),
  ('orders.view', 'orders', 'View Orders', 'Access orders module'),
  ('orders.view_all', 'orders', 'View All Orders', 'View all bakery orders beyond assigned ones'),
  ('orders.view_assigned', 'orders', 'View Assigned Orders', 'View orders assigned to the staff member'),
  ('orders.update_status', 'orders', 'Update Order Status', 'Advance permitted order workflow statuses'),
  ('orders.confirm', 'orders', 'Confirm Orders', 'Confirm pending orders'),
  ('orders.cancel', 'orders', 'Cancel Orders', 'Cancel permitted orders'),
  ('products.view', 'products', 'View Products', 'View bakery products and variants'),
  ('products.create', 'products', 'Create Products', 'Create new products'),
  ('products.update', 'products', 'Update Products', 'Update permitted product availability/details'),
  ('products.delete', 'products', 'Archive/Delete Products', 'Archive or delete products'),
  ('inventory.view', 'inventory', 'View Inventory', 'View stock quantities and low-stock alerts'),
  ('inventory.update', 'inventory', 'Update Inventory Settings', 'Update thresholds and units'),
  ('inventory.adjust', 'inventory', 'Adjust Stock', 'Record stock adjustments with reason'),
  ('custom_orders.view', 'custom_orders', 'View Custom Cake Orders', 'View assigned custom cake specifications'),
  ('custom_orders.update', 'custom_orders', 'Update Custom Cake Orders', 'Update custom cake preparation notes'),
  ('custom_orders.assign', 'custom_orders', 'Assign Custom Cakes', 'Assign custom cakes to bakers'),
  ('customers.view', 'customers', 'View Customers', 'Search and view permitted customer profiles'),
  ('customers.view_contact', 'customers', 'View Customer Contact', 'View customer phone/email for fulfilment/support'),
  ('customers.support', 'customers', 'Customer Support', 'View and respond to customer inquiries'),
  ('delivery.view', 'delivery', 'View Deliveries', 'View assigned delivery schedule and addresses'),
  ('delivery.assign', 'delivery', 'Assign Deliveries', 'Assign deliveries to staff'),
  ('delivery.update_status', 'delivery', 'Update Delivery Status', 'Update delivery progress and completion'),
  ('tasks.view', 'tasks', 'View Assigned Tasks', 'View tasks assigned to you'),
  ('tasks.create', 'tasks', 'Create Tasks', 'Create staff tasks'),
  ('tasks.update', 'tasks', 'Update Tasks', 'Update progress and comments on tasks'),
  ('tasks.complete', 'tasks', 'Complete Tasks', 'Mark assigned tasks as completed'),
  ('reports.view', 'reports', 'View Staff Reports', 'View staff activity/performance reports'),
  ('reports.export', 'reports', 'Export Reports', 'Export operational reports'),
  ('notifications.view', 'notifications', 'View Notifications', 'View staff notifications'),
  ('notifications.manage', 'notifications', 'Manage Notifications', 'Mark notifications read'),
  ('activity_logs.view', 'activity_logs', 'View Activity Logs', 'View staff audit activity logs'),
  ('staff.view', 'staff', 'View Staff', 'View staff directory and profiles'),
  ('staff.add', 'staff', 'Add Staff', 'Create or invite new staff accounts'),
  ('staff.edit', 'staff', 'Edit Staff', 'Edit staff details and assignments'),
  ('staff.deactivate', 'staff', 'Deactivate Staff', 'Activate or deactivate staff accounts'),
  ('staff.delete', 'staff', 'Delete Staff', 'Soft-delete or archive staff accounts'),
  ('staff.manage_roles', 'staff', 'Manage Roles', 'Create, update, and assign staff roles'),
  ('staff.manage_permissions', 'staff', 'Manage Permissions', 'Assign or remove individual staff permissions'),
  ('staff.view_activity_logs', 'staff', 'View Staff Activity Logs', 'Monitor staff activity logs')
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.roles (key, name, description, is_system, is_active) VALUES
  ('order_manager', 'Order Manager', 'Manages assigned orders, confirmations, and custom cake workflows.', false, true),
  ('inventory_manager', 'Inventory Manager', 'Monitors stock levels, alerts, and stock adjustments.', false, true),
  ('bakery_production', 'Bakery Production Staff', 'Prepares cakes and updates baking/pickup readiness.', false, true),
  ('delivery_staff', 'Delivery Staff', 'Handles assigned city deliveries and delivery confirmations.', false, true),
  ('customer_support', 'Customer Support Staff', 'Handles customer inquiries and order support.', false, true),
  ('general_staff', 'General Staff', 'Minimal baseline role customized per employee by Admin.', false, true)
ON CONFLICT (key) DO NOTHING;

-- Map starter permissions for each role
WITH role_map(role_key, perm_key) AS (
  VALUES
    ('order_manager', 'dashboard.view'),
    ('order_manager', 'orders.view'),
    ('order_manager', 'orders.view_assigned'),
    ('order_manager', 'orders.confirm'),
    ('order_manager', 'orders.update_status'),
    ('order_manager', 'custom_orders.view'),
    ('order_manager', 'custom_orders.update'),
    ('order_manager', 'tasks.view'),
    ('order_manager', 'tasks.update'),
    ('order_manager', 'tasks.complete'),
    ('order_manager', 'notifications.view'),
    ('order_manager', 'notifications.manage'),

    ('inventory_manager', 'dashboard.view'),
    ('inventory_manager', 'products.view'),
    ('inventory_manager', 'inventory.view'),
    ('inventory_manager', 'inventory.update'),
    ('inventory_manager', 'inventory.adjust'),
    ('inventory_manager', 'tasks.view'),
    ('inventory_manager', 'tasks.update'),
    ('inventory_manager', 'tasks.complete'),
    ('inventory_manager', 'notifications.view'),
    ('inventory_manager', 'notifications.manage'),

    ('bakery_production', 'dashboard.view'),
    ('bakery_production', 'orders.view'),
    ('bakery_production', 'orders.view_assigned'),
    ('bakery_production', 'orders.update_status'),
    ('bakery_production', 'custom_orders.view'),
    ('bakery_production', 'custom_orders.update'),
    ('bakery_production', 'products.view'),
    ('bakery_production', 'tasks.view'),
    ('bakery_production', 'tasks.update'),
    ('bakery_production', 'tasks.complete'),
    ('bakery_production', 'notifications.view'),
    ('bakery_production', 'notifications.manage'),

    ('delivery_staff', 'dashboard.view'),
    ('delivery_staff', 'delivery.view'),
    ('delivery_staff', 'delivery.update_status'),
    ('delivery_staff', 'customers.view_contact'),
    ('delivery_staff', 'tasks.view'),
    ('delivery_staff', 'tasks.update'),
    ('delivery_staff', 'tasks.complete'),
    ('delivery_staff', 'notifications.view'),
    ('delivery_staff', 'notifications.manage'),

    ('customer_support', 'dashboard.view'),
    ('customer_support', 'orders.view'),
    ('customer_support', 'orders.view_all'),
    ('customer_support', 'customers.view'),
    ('customer_support', 'customers.view_contact'),
    ('customer_support', 'customers.support'),
    ('customer_support', 'tasks.view'),
    ('customer_support', 'tasks.update'),
    ('customer_support', 'tasks.complete'),
    ('customer_support', 'notifications.view'),
    ('customer_support', 'notifications.manage'),

    ('general_staff', 'dashboard.view'),
    ('general_staff', 'tasks.view'),
    ('general_staff', 'notifications.view'),
    ('general_staff', 'notifications.manage')
)
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM role_map rm
JOIN public.roles r ON r.key = rm.role_key
JOIN public.permissions p ON p.key = rm.perm_key
ON CONFLICT DO NOTHING;

-- 12. Staff Avatar Storage Bucket & Policies
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('staff-avatars', 'staff-avatars', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "staff_avatars_public_read" ON storage.objects;
CREATE POLICY "staff_avatars_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'staff-avatars');

DROP POLICY IF EXISTS "staff_avatars_admin_write" ON storage.objects;
CREATE POLICY "staff_avatars_admin_write" ON storage.objects
  FOR ALL USING (bucket_id = 'staff-avatars' AND public.is_admin())
  WITH CHECK (bucket_id = 'staff-avatars' AND public.is_admin());

-- Refresh PostgREST schema cache immediately
NOTIFY pgrst, 'reload schema';
