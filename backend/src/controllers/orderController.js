import { getSupabaseAdmin } from '../config/supabase.js';
import { createNotification, logActivity } from '../services/activityLogService.js';
import { getSignedUrl } from '../services/storageService.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { parsePagination } from '../utils/helpers.js';
import { VALID_ORDER_TRANSITIONS } from '../validators/adminValidators.js';

export const listOrders = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { page, limit, from, to } = parsePagination(req.query);
  const { order_status, payment_status, fulfilment_method, order_type, search } = req.query;

  let query = supabase
    .from('orders')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (order_status) query = query.eq('order_status', order_status);
  if (payment_status) query = query.eq('payment_status', payment_status);
  if (fulfilment_method) query = query.eq('fulfilment_method', fulfilment_method);
  if (order_type) query = query.eq('order_type', order_type);
  if (search && String(search).trim()) {
    const q = String(search).trim();
    query = query.or(
      `order_number.ilike.%${q}%,customer_name_snapshot.ilike.%${q}%,customer_phone_snapshot.ilike.%${q}%`
    );
  }

  const { data, error, count } = await query;
  if (error) throw new AppError(500, 'DB_ERROR', error.message);

  return sendSuccess(res, data || [], 200, {
    page,
    limit,
    total: count || 0,
    totalPages: Math.ceil((count || 0) / limit) || 1,
  });
});

export const getOrderById = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;

  const { data: order, error } = await supabase
    .from('orders')
    .select(
      `*,
      customer:profiles(id, full_name, email, phone),
      items:order_items(*),
      customizations:order_customizations(*),
      reference_images:order_reference_images(*),
      status_history:order_status_history(*, actor:profiles(id, full_name, email)),
      invoice:invoices(*, invoice_items(*))`
    )
    .eq('id', id)
    .single();

  if (error || !order) throw new AppError(404, 'NOT_FOUND', 'Order not found');

  // Generate short-lived signed URLs for private custom-cake reference images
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

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { order_status: nextStatus, note, cancelled_reason } = req.validatedBody;

  const { data: existing, error: fetchError } = await supabase
    .from('orders')
    .select('id, order_number, order_status, fulfilment_method')
    .eq('id', id)
    .single();

  if (fetchError || !existing) throw new AppError(404, 'NOT_FOUND', 'Order not found');

  const allowedNext = VALID_ORDER_TRANSITIONS[existing.order_status] || [];
  if (existing.order_status === nextStatus) {
    throw new AppError(400, 'SAME_STATUS', `Order is already in "${nextStatus}" status`);
  }
  if (!allowedNext.includes(nextStatus)) {
    throw new AppError(
      400,
      'INVALID_STATUS_TRANSITION',
      `Cannot transition order from "${existing.order_status}" to "${nextStatus}". Allowed: ${allowedNext.join(', ') || 'none'}`
    );
  }

  const updateData = { order_status: nextStatus };
  if (nextStatus === 'cancelled' && cancelled_reason) {
    updateData.cancelled_reason = cancelled_reason;
  }

  const { data: updated, error: updateErr } = await supabase
    .from('orders')
    .update(updateData)
    .eq('id', id)
    .select('*')
    .single();

  if (updateErr) throw new AppError(400, 'ORDER_UPDATE_FAILED', updateErr.message);

  // Enrich the latest trigger-created history row with actor & note
  const { data: latestHist } = await supabase
    .from('order_status_history')
    .select('id')
    .eq('order_id', id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (latestHist) {
    await supabase
      .from('order_status_history')
      .update({
        changed_by: req.user.id,
        note: note || (nextStatus === 'cancelled' ? cancelled_reason || 'Order cancelled by admin' : `Marked as ${nextStatus}`),
      })
      .eq('id', latestHist.id);
  }

  await createNotification({
    type: 'order_status_changed',
    title: `Order ${existing.order_number} Updated`,
    message: `Status changed from ${existing.order_status} to ${nextStatus}.`,
    entityType: 'order',
    entityId: id,
  });

  await logActivity({
    actor: req.user,
    action: 'order_status_updated',
    entityType: 'order',
    entityId: id,
    metadata: { from: existing.order_status, to: nextStatus, note },
  });

  return sendSuccess(res, updated);
});

export const updateOrderNotes = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { admin_notes } = req.validatedBody;

  const { data, error } = await supabase
    .from('orders')
    .update({ admin_notes })
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) throw new AppError(404, 'NOT_FOUND', 'Order not found');
  return sendSuccess(res, data);
});

export const setCustomCakeQuote = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { quoted_price, admin_notes } = req.validatedBody;

  const { data: order, error: fetchErr } = await supabase
    .from('orders')
    .select('id, order_number, order_type')
    .eq('id', id)
    .single();

  if (fetchErr || !order) throw new AppError(404, 'NOT_FOUND', 'Order not found');

  await supabase
    .from('order_customizations')
    .update({ quoted_price, review_status: 'quoted' })
    .eq('order_id', id);

  const { data: updated, error: updateErr } = await supabase
    .from('orders')
    .update({
      subtotal: quoted_price,
      grand_total: quoted_price,
      ...(admin_notes !== undefined ? { admin_notes } : {}),
    })
    .eq('id', id)
    .select('*')
    .single();

  if (updateErr) throw new AppError(400, 'QUOTE_UPDATE_FAILED', updateErr.message);

  await logActivity({
    actor: req.user,
    action: 'custom_cake_quoted',
    entityType: 'order',
    entityId: id,
    metadata: { quoted_price },
  });

  return sendSuccess(res, updated);
});
