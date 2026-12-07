import { getSupabaseAdmin } from '../config/supabase.js';
import { logActivity } from '../services/activityLogService.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';

export const getAdminProfile = asyncHandler(async (req, res) => {
  return sendSuccess(res, { user: req.user });
});

export const updateAdminProfile = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { full_name, phone } = req.validatedBody;

  const { data, error } = await supabase
    .from('profiles')
    .update({ full_name, phone: phone || null })
    .eq('id', req.user.id)
    .select('id, email, full_name, phone, role, avatar_url, is_active')
    .single();

  if (error) {
    throw new AppError(400, 'PROFILE_UPDATE_FAILED', error.message);
  }

  await logActivity({
    actor: req.user,
    action: 'admin_profile_updated',
    entityType: 'profile',
    entityId: req.user.id,
  });

  return sendSuccess(res, { user: data });
});
