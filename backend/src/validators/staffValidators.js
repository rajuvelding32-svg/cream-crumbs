import { z } from 'zod';

export const staffSelfProfileSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name is required').max(120),
  phone: z.string().trim().max(30).nullable().optional(),
});

export const staffOrderStatusSchema = z.object({
  order_status: z.enum([
    'pending',
    'confirmed',
    'preparing',
    'ready_for_pickup',
    'out_for_delivery',
    'delivered',
    'cancelled',
  ]),
  note: z.string().trim().max(500).optional(),
});

export const staffOrderNotesSchema = z.object({
  admin_notes: z.string().trim().max(2000).nullable(),
});

export const staffDeliveryStatusSchema = z.object({
  delivery_status: z.enum([
    'awaiting_assignment',
    'assigned',
    'preparing_for_dispatch',
    'out_for_delivery',
    'delivered',
    'delivery_failed',
  ]),
  notes: z.string().trim().max(500).optional(),
});

export const staffTaskUpdateSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'completed']).optional(),
  comment: z.string().trim().min(1).max(600).optional(),
});

export const staffSupportUpdateSchema = z.object({
  status: z.enum(['new', 'in_progress', 'resolved', 'closed']).optional(),
  note: z.string().trim().min(1).max(1000).optional(),
});

export const staffProductAvailabilitySchema = z.object({
  is_available: z.boolean(),
});

export const adminCreateStaffSchema = z
  .object({
    email: z.string().trim().email(),
    full_name: z.string().trim().min(2).max(120),
    phone: z.string().trim().max(30).nullable().optional(),
    department: z.string().trim().min(2).max(80).default('General'),
    designation: z.string().trim().min(2).max(80).default('Staff Member'),
    role_ids: z.array(z.string().uuid()).min(1, 'Select at least one role'),
    status: z.enum(['invited', 'active', 'inactive']).optional(),
    provision_mode: z.enum(['invite', 'password']).default('invite'),
    temporary_password: z.string().min(8).max(128).optional(),
    individual_permissions: z
      .array(
        z.object({
          permission_id: z.string().uuid(),
          effect: z.enum(['allow', 'deny']),
        })
      )
      .optional(),
  })
  .refine(
    (d) => d.provision_mode === 'invite' || Boolean(d.temporary_password),
    {
      message: 'Temporary password (min 8 chars) is required when provisioning directly',
      path: ['temporary_password'],
    }
  );

export const adminUpdateStaffSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).nullable().optional(),
  department: z.string().trim().min(2).max(80),
  designation: z.string().trim().min(2).max(80),
  status: z.enum(['invited', 'active', 'inactive', 'suspended']),
  role_ids: z.array(z.string().uuid()).optional(),
  avatar_url: z.string().trim().max(500).nullable().optional(),
});

export const adminStaffStatusSchema = z.object({
  status: z.enum(['active', 'inactive', 'suspended']),
});

export const adminAssignPermissionsSchema = z.object({
  user_id: z.string().uuid(),
  overrides: z.array(
    z.object({
      permission_id: z.string().uuid(),
      effect: z.enum(['allow', 'deny', 'inherit']),
    })
  ),
});

export const adminRoleSchema = z.object({
  name: z.string().trim().min(2).max(80),
  key: z.string().trim().min(2).max(60).optional(),
  description: z.string().trim().max(400).nullable().optional(),
  is_active: z.boolean().default(true),
  permission_ids: z.array(z.string().uuid()).default([]),
});

export const adminTaskSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1500).nullable().optional(),
  assigned_to: z.string().uuid(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  status: z.enum(['pending', 'in_progress', 'completed', 'cancelled']).default('pending'),
  due_at: z.string().datetime({ offset: true }).nullable().optional(),
});

export const adminOrderAssignSchema = z.object({
  staff_user_id: z.string().uuid(),
  assignment_type: z.enum(['order', 'production', 'delivery', 'custom_cake']).default('order'),
  notes: z.string().trim().max(500).nullable().optional(),
});
