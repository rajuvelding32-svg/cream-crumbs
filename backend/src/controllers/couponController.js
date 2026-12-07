import { getSupabaseAdmin } from '../config/supabase.js';
import { logActivity } from '../services/activityLogService.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';

export const listCoupons = asyncHandler(async (_req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('coupons')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, data || []);
});

export const createCoupon = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const payload = req.validatedBody;
  if (payload.discount_type === 'percentage' && payload.discount_value > 100) {
    throw new AppError(400, 'INVALID_COUPON', 'Percentage discount cannot exceed 100%');
  }

  const { data, error } = await supabase
    .from('coupons')
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    throw new AppError(error.code === '23505' ? 409 : 400, 'COUPON_CREATE_FAILED', error.message);
  }

  await logActivity({
    actor: req.user,
    action: 'coupon_created',
    entityType: 'coupon',
    entityId: data.id,
    metadata: { code: data.code },
  });

  return sendSuccess(res, data, 201);
});

export const updateCoupon = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const payload = req.validatedBody;
  if (payload.discount_type === 'percentage' && payload.discount_value > 100) {
    throw new AppError(400, 'INVALID_COUPON', 'Percentage discount cannot exceed 100%');
  }

  const { data, error } = await supabase
    .from('coupons')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) throw new AppError(400, 'COUPON_UPDATE_FAILED', error?.message || 'Not found');

  await logActivity({
    actor: req.user,
    action: 'coupon_updated',
    entityType: 'coupon',
    entityId: data.id,
    metadata: { code: data.code },
  });

  return sendSuccess(res, data);
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;

  const { count } = await supabase
    .from('coupon_redemptions')
    .select('id', { count: 'exact', head: true })
    .eq('coupon_id', id);

  if ((count || 0) > 0) {
    const { data } = await supabase
      .from('coupons')
      .update({ is_active: false })
      .eq('id', id)
      .select('*')
      .single();
    return sendSuccess(res, { deactivated: true, coupon: data });
  }

  const { error } = await supabase.from('coupons').delete().eq('id', id);
  if (error) throw new AppError(400, 'COUPON_DELETE_FAILED', error.message);

  await logActivity({
    actor: req.user,
    action: 'coupon_deleted',
    entityType: 'coupon',
    entityId: id,
  });

  return sendSuccess(res, { deleted: true, id });
});
