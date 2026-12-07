import { getSupabaseAdmin } from '../config/supabase.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { parsePagination } from '../utils/helpers.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { page, limit, from, to } = parsePagination(req.query);
  const { unreadOnly } = req.query;

  let query = supabase
    .from('notifications')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (unreadOnly === 'true') {
    query = query.eq('is_read', false);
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

export const markNotificationRead = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;

  const { data, error } = await supabase
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) throw new AppError(404, 'NOT_FOUND', 'Notification not found');
  return sendSuccess(res, data);
});

export const markAllNotificationsRead = asyncHandler(async (_req, res) => {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('is_read', false);

  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, { updated: true });
});

export const listActivityLogs = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { page, limit, from, to } = parsePagination(req.query);
  const { entity_type } = req.query;

  let query = supabase
    .from('activity_logs')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (entity_type) {
    query = query.eq('entity_type', entity_type);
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
