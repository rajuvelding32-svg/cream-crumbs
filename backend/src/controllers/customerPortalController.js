import crypto from 'node:crypto';
import { getSupabaseAdmin } from '../config/supabase.js';
import { createNotification, logActivity } from '../services/activityLogService.js';
import {
  calculateCheckoutSummary,
  createAtomicCustomerOrder,
  validateCouponForCustomer,
} from '../services/checkoutService.js';
import { loadStaffContext } from '../services/rbacService.js';
import { getSignedUrl, uploadImageToBucket } from '../services/storageService.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';

// Shared Profile (Authenticated any-role)
export const getMyProfile = asyncHandler(async (req, res) => {
  if (req.user.role === 'staff') {
    const supabase = getSupabaseAdmin();
    const { staffProfile, roles, permissions } = await loadStaffContext(supabase, req.user.id);
    if (!staffProfile || staffProfile.status !== 'active') {
      throw new AppError(
        403,
        'STAFF_ACCOUNT_INACTIVE',
        `Your staff account is currently "${staffProfile?.status || 'inactive'}". Contact the bakery administrator.`
      );
    }
    return sendSuccess(res, {
      user: {
        ...req.user,
        staff_profile: staffProfile,
        staff_roles: roles,
        permissions: Array.from(permissions),
      },
    });
  }
  return sendSuccess(res, { user: req.user });
});

export const updateMyProfile = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { full_name, phone } = req.validatedBody;
  const { data, error } = await supabase
    .from('profiles')
    .update({ full_name, phone: phone || null })
    .eq('id', req.user.id)
    .select('id, email, full_name, phone, role, avatar_url, is_active')
    .single();
  if (error) throw new AppError(400, 'PROFILE_UPDATE_FAILED', error.message);
  return sendSuccess(res, { user: data });
});

// Addresses CRUD (Customer isolated)
export const listMyAddresses = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('customer_addresses')
    .select('*')
    .eq('customer_id', req.user.id)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, data || []);
});

export const createMyAddress = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const payload = { ...req.validatedBody, customer_id: req.user.id };
  if (payload.is_default) {
    await supabase.from('customer_addresses').update({ is_default: false }).eq('customer_id', req.user.id);
  }
  const { data, error } = await supabase
    .from('customer_addresses')
    .insert(payload)
    .select('*')
    .single();
  if (error) throw new AppError(400, 'ADDRESS_CREATE_FAILED', error.message);
  return sendSuccess(res, data, 201);
});

export const updateMyAddress = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const payload = { ...req.validatedBody };
  if (payload.is_default) {
    await supabase.from('customer_addresses').update({ is_default: false }).eq('customer_id', req.user.id);
  }
  const { data, error } = await supabase
    .from('customer_addresses')
    .update(payload)
    .eq('id', id)
    .eq('customer_id', req.user.id)
    .select('*')
    .single();
  if (error || !data) throw new AppError(404, 'NOT_FOUND', 'Address not found');
  return sendSuccess(res, data);
});

export const deleteMyAddress = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { error } = await supabase
    .from('customer_addresses')
    .delete()
    .eq('id', id)
    .eq('customer_id', req.user.id);
  if (error) throw new AppError(400, 'ADDRESS_DELETE_FAILED', error.message);
  return sendSuccess(res, { deleted: true, id });
});

export const setDefaultAddress = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  await supabase.from('customer_addresses').update({ is_default: false }).eq('customer_id', req.user.id);
  const { data, error } = await supabase
    .from('customer_addresses')
    .update({ is_default: true })
    .eq('id', id)
    .eq('customer_id', req.user.id)
    .select('*')
    .single();
  if (error || !data) throw new AppError(404, 'NOT_FOUND', 'Address not found');
  return sendSuccess(res, data);
});

// Wishlist
export const listMyWishlist = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('wishlists')
    .select(
      `id, product_id, created_at,
      product:products(id, name, slug, short_description, base_price, discount_price, mrp, is_active, is_archived, is_available,
        images:product_images(image_url, is_primary, display_order),
        variants:product_variants(id, variant_name, selling_price, is_active)
      )`
    )
    .eq('customer_id', req.user.id)
    .order('created_at', { ascending: false });
  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  const valid = (data || []).filter((w) => w.product && !w.product.is_archived && w.product.is_active);
  return sendSuccess(res, valid);
});

export const addToWishlist = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { product_id } = req.validatedBody;
  const { data, error } = await supabase
    .from('wishlists')
    .upsert({ customer_id: req.user.id, product_id }, { onConflict: 'customer_id,product_id' })
    .select('*')
    .single();
  if (error) throw new AppError(400, 'WISHLIST_ADD_FAILED', error.message);
  return sendSuccess(res, data, 201);
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { productId } = req.params;
  const { error } = await supabase
    .from('wishlists')
    .delete()
    .eq('customer_id', req.user.id)
    .eq('product_id', productId);
  if (error) throw new AppError(400, 'WISHLIST_REMOVE_FAILED', error.message);
  return sendSuccess(res, { removed: true, product_id: productId });
});

// Persistent Shopping Cart
export const listMyCart = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('cart_items')
    .select(
      `*,
      product:products(id, name, slug, base_price, discount_price, mrp, is_active, is_archived, is_available,
        images:product_images(image_url, is_primary, display_order),
        variants:product_variants(id, variant_name, selling_price, is_active)
      ),
      variant:product_variants(id, variant_name, size_label, flavour, selling_price, is_active)`
    )
    .eq('customer_id', req.user.id)
    .order('created_at', { ascending: true });
  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, (data || []).filter((c) => c.product && !c.product.is_archived && c.product.is_active));
});

export const addMyCartItem = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { product_id, variant_id, selected_options, custom_message, quantity } = req.validatedBody;

  const { data: existingRows } = await supabase
    .from('cart_items')
    .select('*')
    .eq('customer_id', req.user.id)
    .eq('product_id', product_id);

  const match = (existingRows || []).find(
    (row) =>
      (row.variant_id || null) === (variant_id || null) &&
      (row.custom_message || '') === (custom_message || '') &&
      JSON.stringify(row.selected_options || []) === JSON.stringify(selected_options || [])
  );

  if (match) {
    const { data, error } = await supabase
      .from('cart_items')
      .update({ quantity: Math.min(50, match.quantity + quantity) })
      .eq('id', match.id)
      .select('*')
      .single();
    if (error) throw new AppError(400, 'CART_UPDATE_FAILED', error.message);
    return sendSuccess(res, data);
  }

  const { data, error } = await supabase
    .from('cart_items')
    .insert({
      customer_id: req.user.id,
      product_id,
      variant_id: variant_id || null,
      selected_options,
      custom_message: custom_message || null,
      quantity,
    })
    .select('*')
    .single();
  if (error) throw new AppError(400, 'CART_ADD_FAILED', error.message);
  return sendSuccess(res, data, 201);
});

export const updateMyCartItem = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { variant_id, quantity } = req.validatedBody;

  const patch = { quantity };
  if (variant_id !== undefined) patch.variant_id = variant_id;

  const { data, error } = await supabase
    .from('cart_items')
    .update(patch)
    .eq('id', id)
    .eq('customer_id', req.user.id)
    .select('*')
    .single();
  if (error || !data) throw new AppError(404, 'NOT_FOUND', 'Cart item not found');
  return sendSuccess(res, data);
});

export const deleteMyCartItem = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { error } = await supabase
    .from('cart_items')
    .delete()
    .eq('id', id)
    .eq('customer_id', req.user.id);
  if (error) throw new AppError(400, 'CART_DELETE_FAILED', error.message);
  return sendSuccess(res, { deleted: true, id });
});

export const mergeGuestCart = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  for (const item of req.validatedBody.items || []) {
    await supabase.from('cart_items').insert({
      customer_id: req.user.id,
      product_id: item.product_id,
      variant_id: item.variant_id || null,
      selected_options: item.selected_options || [],
      custom_message: item.custom_message || null,
      quantity: item.quantity,
    });
  }
  return sendSuccess(res, { merged: true });
});

// Coupons & Checkout Preview / Order Creation
export const validateCustomerCoupon = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { code, subtotal = 0 } = req.validatedBody;
  const result = await validateCouponForCustomer({
    supabase,
    code,
    customerId: req.user.id,
    subtotal,
  });
  return sendSuccess(res, {
    code: result.coupon.code,
    offer_name: result.coupon.offer_name,
    discount_type: result.coupon.discount_type,
    discount_value: result.coupon.discount_value,
    min_order_amount: result.coupon.min_order_amount,
    discount_amount: result.discountAmount,
  });
});

export const previewCheckout = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const summary = await calculateCheckoutSummary({
    supabase,
    items: req.validatedBody.items,
    fulfilment_method: req.validatedBody.fulfilment_method,
    coupon_code: req.validatedBody.coupon_code,
    customerId: req.user.id,
  });

  return sendSuccess(res, {
    totals: summary.totals,
    applied_coupon: summary.appliedCoupon
      ? { code: summary.appliedCoupon.code, offer_name: summary.appliedCoupon.offer_name }
      : null,
    items: summary.items.map((i) => ({
      product_id: i.product.id,
      name: i.product.name,
      variant_id: i.variant?.id || null,
      variant_label: i.variant_label_snapshot,
      quantity: i.quantity,
      unit_price: i.unit_price,
      tax_rate: i.tax_rate_snapshot,
      tax_amount: i.tax_amount,
      line_total: i.line_total,
    })),
  });
});

export const placeCustomerOrder = asyncHandler(async (req, res) => {
  const { order, duplicate } = await createAtomicCustomerOrder({
    user: req.user,
    payload: req.validatedBody,
  });
  return sendSuccess(res, { order, duplicate }, duplicate ? 200 : 201);
});

// Custom Cake Request Submission (Private Reference Image + Quote-First Order)
export const submitCustomCakeRequest = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const body = req.validatedBody;

  const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  const orderNumber = `CC-CUST-${stamp}-${suffix}`;

  const { data: order, error: orderErr } = await supabase
    .from('orders')
    .insert({
      order_number: orderNumber,
      customer_id: req.user.id,
      customer_name_snapshot: body.contact_name,
      customer_email_snapshot: req.user.email,
      customer_phone_snapshot: body.contact_phone,
      order_type: 'custom',
      fulfilment_method: body.fulfilment_method,
      order_status: 'pending',
      payment_status: 'pending',
      currency: 'INR',
      subtotal: 0,
      discount_amount: 0,
      delivery_charge: 0,
      tax_total: 0,
      grand_total: 0,
      scheduled_date: body.preferred_date,
      customer_notes: body.extra_notes || null,
    })
    .select('*')
    .single();

  if (orderErr) throw new AppError(400, 'CUSTOM_ORDER_FAILED', orderErr.message);

  const toppingsList = body.toppings
    ? body.toppings.split(',').map((t) => t.trim()).filter(Boolean)
    : [];

  const { data: customization, error: custErr } = await supabase
    .from('order_customizations')
    .insert({
      order_id: order.id,
      flavour: body.flavour,
      size_label: body.size_label,
      design_theme: `${body.cake_type} — ${body.design_theme}`,
      toppings: toppingsList,
      personalised_message: body.personalised_message || null,
      extra_notes: body.extra_notes || null,
      review_status: 'pending',
    })
    .select('*')
    .single();

  if (custErr) throw new AppError(400, 'CUSTOMIZATION_SAVE_FAILED', custErr.message);

  if (req.file) {
    const uploaded = await uploadImageToBucket({
      bucket: 'custom-cake-references',
      folder: req.user.id,
      file: req.file,
    });
    await supabase.from('order_reference_images').insert({
      order_id: order.id,
      customization_id: customization.id,
      storage_path: uploaded.storagePath,
      file_name: req.file.originalname,
      mime_type: req.file.mimetype,
      file_size_bytes: req.file.size,
      uploaded_by: req.user.id,
    });
  }

  await createNotification({
    type: 'custom_cake_request',
    title: `Custom Cake Request ${order.order_number}`,
    message: `${body.contact_name} requested a custom ${body.flavour} cake for ${body.preferred_date}.`,
    entityType: 'order',
    entityId: order.id,
  });

  await logActivity({
    actor: req.user,
    action: 'custom_cake_requested',
    entityType: 'order',
    entityId: order.id,
  });

  return sendSuccess(res, { order, customization }, 201);
});

// Customer Order History & Tracking
export const listMyOrders = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('orders')
    .select(
      `*,
      items:order_items(id, product_name_snapshot, variant_label_snapshot, quantity, unit_price, line_total),
      customizations:order_customizations(*)`
    )
    .eq('customer_id', req.user.id)
    .order('created_at', { ascending: false });
  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, data || []);
});

export const getMyOrderDetail = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;

  const { data: order, error } = await supabase
    .from('orders')
    .select(
      `*,
      items:order_items(*),
      customizations:order_customizations(*),
      reference_images:order_reference_images(*),
      status_history:order_status_history(id, from_status, to_status, note, created_at),
      invoice:invoices(*, items:invoice_items(*))`
    )
    .eq('id', id)
    .eq('customer_id', req.user.id)
    .single();

  if (error || !order) throw new AppError(404, 'NOT_FOUND', 'Order not found');

  if (Array.isArray(order.reference_images) && order.reference_images.length) {
    order.reference_images = await Promise.all(
      order.reference_images.map(async (img) => ({
        ...img,
        signed_url: await getSignedUrl('custom-cake-references', img.storage_path, 3600),
      }))
    );
  }

  order.status_history = (order.status_history || []).sort(
    (a, b) => new Date(b.created_at) - new Date(a.created_at)
  );

  return sendSuccess(res, order);
});

// Customer Product Ratings & Reviews
export const submitOrUpdateReview = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { product_id, rating, title, review_text } = req.validatedBody;

  // Verify if the authenticated customer has an actual non-cancelled order for this product
  const { data: purchasedItem } = await supabase
    .from('order_items')
    .select('order_id, order:orders!inner(id, customer_id, order_status)')
    .eq('product_id', product_id)
    .eq('order.customer_id', req.user.id)
    .neq('order.order_status', 'cancelled')
    .limit(1)
    .maybeSingle();

  const { data, error } = await supabase
    .from('product_reviews')
    .upsert(
      {
        product_id,
        customer_id: req.user.id,
        order_id: purchasedItem?.order_id || null,
        rating,
        title: title || null,
        review_text,
        is_verified_purchase: Boolean(purchasedItem),
      },
      { onConflict: 'product_id,customer_id' }
    )
    .select('*')
    .single();

  if (error) throw new AppError(400, 'REVIEW_SAVE_FAILED', error.message);
  return sendSuccess(res, data, 201);
});

export const listMyReviews = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('product_reviews')
    .select('*, product:products(id, name, slug)')
    .eq('customer_id', req.user.id)
    .order('created_at', { ascending: false });
  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, data || []);
});

export const deleteMyReview = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { error } = await supabase
    .from('product_reviews')
    .delete()
    .eq('id', id)
    .eq('customer_id', req.user.id);
  if (error) throw new AppError(400, 'REVIEW_DELETE_FAILED', error.message);
  return sendSuccess(res, { deleted: true, id });
});
