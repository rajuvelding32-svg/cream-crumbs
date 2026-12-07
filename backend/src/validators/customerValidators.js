import { z } from 'zod';

const optionalUuid = z.string().uuid().nullable().optional();

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(1, 'Full name is required').max(120),
  phone: z.string().trim().max(30).nullable().optional(),
});

export const addressSchema = z.object({
  label: z.string().trim().max(60).nullable().optional(),
  recipient_name: z.string().trim().min(2, 'Recipient name is required').max(120),
  phone: z.string().trim().min(7, 'Valid phone number is required').max(25),
  address_line1: z.string().trim().min(3, 'House / street address is required').max(250),
  address_line2: z.string().trim().max(250).nullable().optional(),
  landmark: z.string().trim().max(160).nullable().optional(),
  city: z.string().trim().min(2, 'City is required').max(120),
  state: z.string().trim().max(120).nullable().optional(),
  postal_code: z.string().trim().min(4, 'PIN code is required').max(20),
  is_default: z.boolean().default(false),
});

export const cartItemSchema = z.object({
  product_id: z.string().uuid(),
  variant_id: optionalUuid,
  selected_options: z
    .array(
      z.object({
        option_id: z.string().uuid().optional(),
        group_name: z.string().trim().max(100),
        label: z.string().trim().max(120),
        price_adjustment: z.coerce.number().min(-99999).max(99999).default(0),
      })
    )
    .default([]),
  custom_message: z.string().trim().max(200).nullable().optional(),
  quantity: z.coerce.number().int().min(1).max(50),
});

export const cartUpdateSchema = z.object({
  variant_id: optionalUuid,
  quantity: z.coerce.number().int().min(1).max(50),
});

export const cartMergeSchema = z.object({
  items: z.array(cartItemSchema).max(50),
});

export const wishlistToggleSchema = z.object({
  product_id: z.string().uuid(),
});

export const couponValidateSchema = z.object({
  code: z.string().trim().min(2).max(40),
  subtotal: z.coerce.number().min(0).optional(),
});

export const checkoutItemInputSchema = z.object({
  product_id: z.string().uuid(),
  variant_id: optionalUuid,
  selected_option_ids: z.array(z.string().uuid()).default([]),
  custom_message: z.string().trim().max(200).nullable().optional(),
  quantity: z.coerce.number().int().min(1).max(50),
});

export const checkoutPreviewSchema = z.object({
  items: z.array(checkoutItemInputSchema).min(1, 'Cart cannot be empty').max(50),
  fulfilment_method: z.enum(['home_delivery', 'store_pickup']),
  coupon_code: z.string().trim().max(40).nullable().optional(),
});

export const placeOrderSchema = checkoutPreviewSchema.extend({
  customer_name: z.string().trim().min(2).max(120),
  customer_phone: z.string().trim().min(7).max(25),
  address_id: optionalUuid,
  delivery_address: addressSchema.omit({ is_default: true }).nullable().optional(),
  scheduled_date: z.string().trim().min(8).max(20),
  scheduled_time_slot: z.string().trim().max(80).nullable().optional(),
  customer_notes: z.string().trim().max(1000).nullable().optional(),
  idempotency_key: z.string().trim().min(8).max(120).optional(),
});

export const customCakeRequestSchema = z.object({
  cake_type: z.string().trim().min(2).max(100),
  flavour: z.string().trim().min(2).max(100),
  size_label: z.string().trim().min(1).max(80),
  design_theme: z.string().trim().min(2).max(180),
  toppings: z.string().trim().max(500).optional().default(''),
  personalised_message: z.string().trim().max(240).optional().default(''),
  preferred_date: z.string().trim().min(8).max(20),
  fulfilment_method: z.enum(['home_delivery', 'store_pickup']).default('store_pickup'),
  contact_name: z.string().trim().min(2).max(120),
  contact_phone: z.string().trim().min(7).max(25),
  extra_notes: z.string().trim().max(1500).optional().default(''),
});

export const reviewSchema = z.object({
  product_id: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(160).nullable().optional(),
  review_text: z.string().trim().min(3, 'Please write a short review').max(2000),
});

export const contactInquirySchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z.string().trim().max(30).nullable().optional(),
  subject: z.string().trim().max(180).nullable().optional(),
  message: z.string().trim().min(5).max(3000),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

export const adminQuoteSchema = z.object({
  quoted_price: z.coerce.number().min(0).max(9999999.99),
  admin_notes: z.string().trim().max(2000).nullable().optional(),
});
