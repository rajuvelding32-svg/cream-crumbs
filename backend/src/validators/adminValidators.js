import { z } from 'zod';

const optionalUuid = z.string().uuid().nullable().optional();
const moneyValue = z.coerce.number().min(0).max(9999999.99);
const optionalMoney = moneyValue.nullable().optional();

export const adminProfileUpdateSchema = z.object({
  full_name: z.string().trim().min(1).max(120),
  phone: z.string().trim().max(30).nullable().optional(),
});

export const categorySchema = z.object({
  parent_id: optionalUuid,
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(140).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  display_order: z.coerce.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
  is_archived: z.boolean().default(false),
});

export const productSchema = z.object({
  category_id: z.string().uuid('Valid category is required'),
  subcategory_id: optionalUuid,
  tax_configuration_id: optionalUuid,
  name: z.string().trim().min(2).max(180),
  slug: z.string().trim().max(200).optional(),
  sku: z.string().trim().max(80).nullable().optional(),
  short_description: z.string().trim().max(400).nullable().optional(),
  full_description: z.string().trim().max(5000).nullable().optional(),
  product_type: z.enum(['ready_made', 'customizable', 'both']).default('ready_made'),
  base_price: moneyValue,
  mrp: optionalMoney,
  discount_price: optionalMoney,
  prep_time_hours: z.coerce.number().int().min(0).max(720).default(24),
  ingredients: z.string().trim().max(3000).nullable().optional(),
  allergen_info: z.string().trim().max(1000).nullable().optional(),
  is_eggless_available: z.boolean().default(false),
  is_featured: z.boolean().default(false),
  is_available: z.boolean().default(true),
  is_active: z.boolean().default(true),
  is_archived: z.boolean().default(false),
});

export const variantSchema = z.object({
  product_id: z.string().uuid(),
  sku: z.string().trim().max(80).nullable().optional(),
  variant_name: z.string().trim().min(1).max(120),
  size_label: z.string().trim().max(60).nullable().optional(),
  weight_grams: z.coerce.number().int().positive().nullable().optional(),
  flavour: z.string().trim().max(80).nullable().optional(),
  price_adjustment: z.coerce.number().min(-999999).max(999999).default(0),
  selling_price: moneyValue,
  mrp: optionalMoney,
  is_default: z.boolean().default(false),
  is_active: z.boolean().default(true),
});

export const optionGroupSchema = z.object({
  product_id: optionalUuid,
  name: z.string().trim().min(1).max(100),
  option_type: z.string().trim().min(1).max(50).default('custom'),
  is_required: z.boolean().default(false),
  allow_multiple: z.boolean().default(false),
  display_order: z.coerce.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
});

export const optionItemSchema = z.object({
  group_id: z.string().uuid(),
  label: z.string().trim().min(1).max(120),
  price_adjustment: z.coerce.number().min(-999999).max(999999).default(0),
  display_order: z.coerce.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
});

export const inventoryCreateSchema = z.object({
  product_id: z.string().uuid(),
  variant_id: optionalUuid,
  stock_quantity: z.coerce.number().min(0).default(0),
  unit: z.enum(['pcs', 'box', 'kg', 'g', 'l']).default('pcs'),
  low_stock_threshold: z.coerce.number().min(0).default(5),
  allow_negative_stock: z.boolean().default(false),
  track_inventory: z.boolean().default(true),
});

export const stockAdjustSchema = z.object({
  quantity_change: z.coerce.number().refine((v) => v !== 0, 'Quantity change cannot be 0'),
  movement_type: z.enum(['initial', 'restock', 'adjustment', 'sale', 'return', 'damage']),
  reason: z.string().trim().min(2).max(300),
});

export const VALID_ORDER_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'ready_for_pickup', 'out_for_delivery', 'cancelled'],
  preparing: ['ready_for_pickup', 'out_for_delivery', 'cancelled'],
  ready_for_pickup: ['delivered', 'cancelled'],
  out_for_delivery: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

export const orderStatusUpdateSchema = z.object({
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
  cancelled_reason: z.string().trim().max(500).optional(),
});

export const orderNotesSchema = z.object({
  admin_notes: z.string().trim().max(2000).nullable(),
});

export const couponSchema = z.object({
  code: z.string().trim().min(2).max(40).transform((s) => s.toUpperCase()),
  offer_name: z.string().trim().min(2).max(140),
  description: z.string().trim().max(600).nullable().optional(),
  discount_type: z.enum(['percentage', 'fixed']),
  discount_value: z.coerce.number().positive(),
  min_order_amount: moneyValue.default(0),
  max_discount_amount: optionalMoney,
  starts_at: z.string().datetime({ offset: true }).nullable().optional(),
  ends_at: z.string().datetime({ offset: true }).nullable().optional(),
  usage_limit: z.coerce.number().int().positive().nullable().optional(),
  per_customer_limit: z.coerce.number().int().positive().nullable().optional(),
  is_festival_offer: z.boolean().default(false),
  is_active: z.boolean().default(true),
});

export const taxConfigSchema = z.object({
  name: z.string().trim().min(2).max(120),
  tax_mode: z.enum(['exclusive', 'inclusive']).default('exclusive'),
  gstin: z.string().trim().max(20).nullable().optional(),
  legal_business_name: z.string().trim().max(180).nullable().optional(),
  business_state: z.string().trim().max(100).nullable().optional(),
  hsn_sac_code: z.string().trim().max(20).nullable().optional(),
  cgst_rate: z.coerce.number().min(0).max(100).default(0),
  sgst_rate: z.coerce.number().min(0).max(100).default(0),
  igst_rate: z.coerce.number().min(0).max(100).default(0),
  is_default: z.boolean().default(false),
  is_active: z.boolean().default(true),
});

export const bannerSchema = z.object({
  title: z.string().trim().min(2).max(160),
  subtitle: z.string().trim().max(300).nullable().optional(),
  placement: z.string().trim().min(1).max(60).default('hero'),
  cta_label: z.string().trim().max(60).nullable().optional(),
  cta_destination: z.string().trim().max(240).nullable().optional(),
  display_order: z.coerce.number().int().min(0).default(0),
  starts_at: z.string().datetime({ offset: true }).nullable().optional(),
  ends_at: z.string().datetime({ offset: true }).nullable().optional(),
  is_active: z.boolean().default(true),
});

export const gallerySchema = z.object({
  title: z.string().trim().max(160).nullable().optional(),
  caption: z.string().trim().max(500).nullable().optional(),
  collection_name: z.string().trim().max(100).nullable().optional(),
  display_order: z.coerce.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
});

export const websiteContentSchema = z.object({
  section_key: z.string().trim().min(2).max(80),
  title: z.string().trim().max(200).nullable().optional(),
  subtitle: z.string().trim().max(300).nullable().optional(),
  body: z.string().trim().max(5000).nullable().optional(),
  media_url: z.string().trim().max(500).nullable().optional(),
  content_json: z.record(z.any()).default({}),
  is_active: z.boolean().default(true),
});

export const businessSettingsSchema = z.object({
  bakery_name: z.string().trim().min(2).max(160),
  tagline: z.string().trim().max(240).nullable().optional(),
  brand_description: z.string().trim().max(2000).nullable().optional(),
  logo_url: z.string().trim().max(500).nullable().optional(),
  contact_email: z.string().trim().email().nullable().or(z.literal('')).optional(),
  contact_phone: z.string().trim().max(30).nullable().optional(),
  address_line: z.string().trim().max(300).nullable().optional(),
  city: z.string().trim().max(120).nullable().optional(),
  state: z.string().trim().max(120).nullable().optional(),
  postal_code: z.string().trim().max(20).nullable().optional(),
  social_links: z.record(z.string()).default({}),
  currency_code: z.string().trim().min(3).max(6).default('INR'),
  currency_symbol: z.string().trim().min(1).max(6).default('₹'),
  price_display_mode: z.enum(['exclusive', 'inclusive']).default('exclusive'),
  order_prefix: z.string().trim().min(1).max(12).default('CC'),
  invoice_prefix: z.string().trim().min(1).max(16).default('CC-INV'),
  accepting_orders: z.boolean().default(true),
  default_prep_time_hours: z.coerce.number().int().min(0).max(720).default(24),
});

export const operatingHoursSchema = z.object({
  hours: z.array(
    z.object({
      day_of_week: z.coerce.number().int().min(0).max(6),
      open_time: z.string().nullable().optional(),
      close_time: z.string().nullable().optional(),
      is_closed: z.boolean().default(false),
    })
  ).length(7),
});

export const deliverySettingsSchema = z.object({
  is_enabled: z.boolean().default(true),
  operating_city: z.string().trim().max(120).nullable().optional(),
  service_areas: z.array(z.string().trim()).default([]),
  base_delivery_charge: moneyValue.default(0),
  free_delivery_above: optionalMoney,
  min_order_amount: moneyValue.default(0),
  default_prep_time_hours: z.coerce.number().int().min(0).max(720).default(24),
  order_cutoff_time: z.string().nullable().optional(),
  available_time_slots: z.array(z.string().trim()).default([]),
});

export const pickupSettingsSchema = z.object({
  is_enabled: z.boolean().default(true),
  pickup_address: z.string().trim().max(400).nullable().optional(),
  collection_instructions: z.string().trim().max(1000).nullable().optional(),
  default_prep_time_hours: z.coerce.number().int().min(0).max(720).default(4),
  available_time_slots: z.array(z.string().trim()).default([]),
});
