import { getSupabaseAdmin } from '../config/supabase.js';
import { logActivity } from '../services/activityLogService.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';

export const getAllSettings = asyncHandler(async (_req, res) => {
  const supabase = getSupabaseAdmin();
  const [businessRes, hoursRes, deliveryRes, pickupRes] = await Promise.all([
    supabase.from('business_settings').select('*').eq('singleton_key', 'default').maybeSingle(),
    supabase.from('operating_hours').select('*').order('day_of_week', { ascending: true }),
    supabase.from('delivery_settings').select('*').eq('singleton_key', 'default').maybeSingle(),
    supabase.from('pickup_settings').select('*').eq('singleton_key', 'default').maybeSingle(),
  ]);

  return sendSuccess(res, {
    business: businessRes.data || null,
    operating_hours: hoursRes.data || [],
    delivery: deliveryRes.data || null,
    pickup: pickupRes.data || null,
  });
});

export const updateBusinessSettings = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const payload = { ...req.validatedBody, singleton_key: 'default' };
  if (payload.contact_email === '') payload.contact_email = null;

  const { data, error } = await supabase
    .from('business_settings')
    .upsert(payload, { onConflict: 'singleton_key' })
    .select('*')
    .single();

  if (error) throw new AppError(400, 'SETTINGS_UPDATE_FAILED', error.message);

  await logActivity({
    actor: req.user,
    action: 'business_settings_updated',
    entityType: 'business_settings',
    entityId: data.id,
  });

  return sendSuccess(res, data);
});

export const updateOperatingHours = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { hours } = req.validatedBody;
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const rows = hours.map((item) => ({
    day_of_week: item.day_of_week,
    day_name: dayNames[item.day_of_week],
    open_time: item.is_closed ? null : item.open_time || null,
    close_time: item.is_closed ? null : item.close_time || null,
    is_closed: Boolean(item.is_closed),
  }));

  const { data, error } = await supabase
    .from('operating_hours')
    .upsert(rows, { onConflict: 'day_of_week' })
    .select('*')
    .order('day_of_week', { ascending: true });

  if (error) throw new AppError(400, 'HOURS_UPDATE_FAILED', error.message);

  await logActivity({
    actor: req.user,
    action: 'operating_hours_updated',
    entityType: 'operating_hours',
  });

  return sendSuccess(res, data);
});

export const updateDeliverySettings = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const payload = { ...req.validatedBody, singleton_key: 'default' };
  if (payload.order_cutoff_time === '') payload.order_cutoff_time = null;

  const { data, error } = await supabase
    .from('delivery_settings')
    .upsert(payload, { onConflict: 'singleton_key' })
    .select('*')
    .single();

  if (error) throw new AppError(400, 'DELIVERY_UPDATE_FAILED', error.message);

  await logActivity({
    actor: req.user,
    action: 'delivery_settings_updated',
    entityType: 'delivery_settings',
    entityId: data.id,
  });

  return sendSuccess(res, data);
});

export const updatePickupSettings = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const payload = { ...req.validatedBody, singleton_key: 'default' };

  const { data, error } = await supabase
    .from('pickup_settings')
    .upsert(payload, { onConflict: 'singleton_key' })
    .select('*')
    .single();

  if (error) throw new AppError(400, 'PICKUP_UPDATE_FAILED', error.message);

  await logActivity({
    actor: req.user,
    action: 'pickup_settings_updated',
    entityType: 'pickup_settings',
    entityId: data.id,
  });

  return sendSuccess(res, data);
});
