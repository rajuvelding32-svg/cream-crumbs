import crypto from 'node:crypto';

/**
 * Pure permission resolution following strict precedence:
 * 1. Role grants (union of active roles)
 * 2. Individual 'allow' overrides add permissions
 * 3. Individual 'deny' overrides ALWAYS take priority over any grant/allow
 * 4. Missing permissions default to denied
 */
export function resolveEffectivePermissions({ rolePermissions = [], userOverrides = [] }) {
  const granted = new Set(rolePermissions);

  for (const ov of userOverrides) {
    if (ov.effect === 'allow' && ov.key) {
      granted.add(ov.key);
    }
  }
  for (const ov of userOverrides) {
    if (ov.effect === 'deny' && ov.key) {
      granted.delete(ov.key);
    }
  }

  return granted;
}

export async function loadStaffContext(supabase, userId) {
  const [staffRes, userRolesRes, userPermsRes] = await Promise.all([
    supabase
      .from('staff_profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('user_roles')
      .select(
        `id, is_active,
        role:roles(id, key, name, is_active,
          role_permissions(permission:permissions(id, key, module, name))
        )`
      )
      .eq('user_id', userId)
      .eq('is_active', true),
    supabase
      .from('user_permissions')
      .select('id, effect, permission_id, permission:permissions(id, key, module, name)')
      .eq('user_id', userId),
  ]);

  const staffProfile = staffRes.data || null;
  const activeRoles = (userRolesRes.data || [])
    .map((ur) => ur.role)
    .filter((r) => r && r.is_active);

  const rolePermissionKeys = [];
  for (const role of activeRoles) {
    for (const rp of role.role_permissions || []) {
      if (rp.permission?.key) {
        rolePermissionKeys.push(rp.permission.key);
      }
    }
  }

  const overrides = (userPermsRes.data || [])
    .filter((up) => up.permission?.key)
    .map((up) => ({
      permission_id: up.permission_id,
      key: up.permission.key,
      effect: up.effect,
    }));

  const permissions = resolveEffectivePermissions({
    rolePermissions: rolePermissionKeys,
    userOverrides: overrides,
  });

  return {
    staffProfile,
    roles: activeRoles.map((r) => ({ id: r.id, key: r.key, name: r.name })),
    rolePermissions: [...new Set(rolePermissionKeys)],
    overrides,
    permissions,
  };
}

export async function recordStaffActivity({
  supabase,
  staffUserId,
  action,
  module,
  entityType = null,
  entityId = null,
  previousValues = null,
  newValues = null,
  correlationId = null,
}) {
  try {
    if (!supabase || !staffUserId) return;
    await supabase.from('staff_activity_logs').insert({
      staff_user_id: staffUserId,
      action,
      module,
      entity_type: entityType,
      entity_id: entityId,
      previous_values: previousValues,
      new_values: newValues,
      correlation_id: correlationId || crypto.randomUUID(),
    });
  } catch (err) {
    console.error('[StaffActivityLogError]', err.message);
  }
}

export async function notifyStaff({
  supabase,
  recipientUserId,
  type,
  title,
  message,
  linkPath = null,
  entityType = null,
  entityId = null,
}) {
  try {
    if (!supabase || !recipientUserId) return;
    await supabase.from('staff_notifications').insert({
      recipient_user_id: recipientUserId,
      type,
      title,
      message,
      link_path: linkPath,
      entity_type: entityType,
      entity_id: entityId,
    });
  } catch (err) {
    console.error('[StaffNotificationError]', err.message);
  }
}
