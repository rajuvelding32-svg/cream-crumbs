import { getSupabaseAdmin } from '../config/supabase.js';
import { createNotification, logActivity } from '../services/activityLogService.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { parsePagination } from '../utils/helpers.js';

export const listInventory = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { lowStockOnly, search } = req.query;

  const { data, error } = await supabase
    .from('inventory')
    .select(
      `*,
      product:products(id, name, sku, is_active, is_archived),
      variant:product_variants(id, variant_name, sku, size_label, flavour)`
    )
    .order('updated_at', { ascending: false });

  if (error) throw new AppError(500, 'DB_ERROR', error.message);

  let rows = (data || []).filter((item) => !item.product?.is_archived);
  if (lowStockOnly === 'true') {
    rows = rows.filter(
      (item) => Number(item.stock_quantity) <= Number(item.low_stock_threshold)
    );
  }
  if (search && String(search).trim()) {
    const q = String(search).trim().toLowerCase();
    rows = rows.filter(
      (item) =>
        item.product?.name?.toLowerCase().includes(q) ||
        item.product?.sku?.toLowerCase().includes(q) ||
        item.variant?.variant_name?.toLowerCase().includes(q)
    );
  }

  return sendSuccess(res, rows);
});

export const upsertInventoryConfig = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const payload = req.validatedBody;

  const { data, error } = await supabase
    .from('inventory')
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    throw new AppError(error.code === '23505' ? 409 : 400, 'INVENTORY_CREATE_FAILED', error.message);
  }

  return sendSuccess(res, data, 201);
});

export const updateInventorySettings = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { unit, low_stock_threshold, allow_negative_stock, track_inventory } = req.body;

  const { data, error } = await supabase
    .from('inventory')
    .update({
      ...(unit ? { unit } : {}),
      ...(low_stock_threshold !== undefined ? { low_stock_threshold: Number(low_stock_threshold) } : {}),
      ...(allow_negative_stock !== undefined ? { allow_negative_stock: Boolean(allow_negative_stock) } : {}),
      ...(track_inventory !== undefined ? { track_inventory: Boolean(track_inventory) } : {}),
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) throw new AppError(404, 'NOT_FOUND', error?.message || 'Inventory record not found');
  return sendSuccess(res, data);
});

export const adjustStock = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { quantity_change, movement_type, reason } = req.validatedBody;

  const { data, error } = await supabase.rpc('adjust_inventory_stock', {
    p_inventory_id: id,
    p_quantity_change: quantity_change,
    p_movement_type: movement_type,
    p_reason: reason,
    p_acted_by: req.user.id,
  });

  if (error) {
    throw new AppError(400, 'STOCK_ADJUST_FAILED', error.message);
  }

  if (data?.track_inventory && Number(data.stock_quantity) <= Number(data.low_stock_threshold)) {
    await createNotification({
      type: 'low_stock',
      title: 'Low Stock Alert',
      message: `Inventory item is at ${data.stock_quantity} ${data.unit}.`,
      entityType: 'inventory',
      entityId: data.id,
    });
  }

  await logActivity({
    actor: req.user,
    action: 'stock_adjusted',
    entityType: 'inventory',
    entityId: id,
    metadata: { quantity_change, movement_type, reason },
  });

  return sendSuccess(res, data);
});

export const listStockMovements = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { page, limit, from, to } = parsePagination(req.query);

  let query = supabase
    .from('stock_movements')
    .select(
      `*,
      product:products(id, name),
      variant:product_variants(id, variant_name),
      actor:profiles(id, full_name, email)`,
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (req.query.inventory_id) {
    query = query.eq('inventory_id', req.query.inventory_id);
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
