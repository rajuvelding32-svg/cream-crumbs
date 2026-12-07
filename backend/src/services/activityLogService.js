import { getSupabaseAdmin } from '../config/supabase.js';

/**
 * Records non-sensitive administrative actions in activity_logs.
 * Never logs passwords, tokens, or secret credentials.
 */
export async function logActivity({ actor, action, entityType, entityId = null, metadata = {} }) {
  try {
    const supabase = getSupabaseAdmin();
    if (!supabase) return;

    await supabase.from('activity_logs').insert({
      actor_id: actor?.id || null,
      actor_email: actor?.email || null,
      action,
      entity_type: entityType,
      entity_id: entityId,
      metadata,
    });
  } catch (err) {
    // Audit logging should not crash primary business transactions, but must surface in server logs
    console.error('[ActivityLogError]', err.message);
  }
}

export async function createNotification({ type, title, message, entityType = null, entityId = null }) {
  try {
    const supabase = getSupabaseAdmin();
    if (!supabase) return;

    await supabase.from('notifications').insert({
      type,
      title,
      message,
      entity_type: entityType,
      entity_id: entityId,
    });
  } catch (err) {
    console.error('[NotificationError]', err.message);
  }
}
