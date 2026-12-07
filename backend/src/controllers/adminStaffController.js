import { getSupabaseAdmin } from '../config/supabase.js';
import { logActivity } from '../services/activityLogService.js';
import { loadStaffContext, notifyStaff, recordStaffActivity } from '../services/rbacService.js';
import { uploadImageToBucket } from '../services/storageService.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { parsePagination, slugify } from '../utils/helpers.js';

async function assertManagedStaffTarget(supabase, userId) {
  const { data: target } = await supabase
    .from('profiles')
    .select('id, email, full_name, phone, avatar_url, role, is_active, created_at')
    .eq('id', userId)
    .maybeSingle();

  if (!target) {
    throw new AppError(404, 'NOT_FOUND', 'Staff member not found');
  }
  if (target.role === 'admin') {
    throw new AppError(
      403,
      'SUPER_ADMIN_PROTECTED',
      'Super Admin accounts cannot be modified, demoted, or deleted via Staff Management'
    );
  }
  if (target.role !== 'staff') {
    throw new AppError(404, 'NOT_FOUND', 'Target account is not a staff member');
  }
  return target;
}

async function assertAssignableStaffRoles(supabase, roleIds = []) {
  if (!roleIds?.length) return;
  const { data: selectedRoles, error } = await supabase
    .from('roles')
    .select('id, key, name, is_system, is_active')
    .in('id', roleIds);

  if (error) {
    throw new AppError(500, 'DB_ERROR', error.message);
  }
  const blocked = (selectedRoles || []).find((r) => r.is_system || r.key === 'super_admin');
  if (blocked) {
    throw new AppError(
      403,
      'SYSTEM_ROLE_PROTECTED',
      `Protected role "${blocked.name}" cannot be assigned to staff accounts`
    );
  }
}

function throwIfMigrationMissing(error) {
  if (!error) return;
  const msg = error.message || '';
  if (
    msg.includes('schema cache') ||
    msg.includes('does not exist') ||
    msg.includes('Could not find the table')
  ) {
    throw new AppError(
      503,
      'PHASE3_MIGRATION_REQUIRED',
      `Database migration required: ${msg}. Please execute migration_phase3_staff.sql in Supabase Dashboard → SQL Editor.`
    );
  }
  throw new AppError(500, 'DB_ERROR', msg);
}

async function fetchProfilesMap(supabase, userIds = []) {
  const uniqueIds = [...new Set((userIds || []).filter(Boolean))];
  if (!uniqueIds.length) return new Map();
  const { data } = await supabase
    .from('profiles')
    .select('id, email, full_name, phone, avatar_url, role, is_active, created_at')
    .in('id', uniqueIds);
  const map = new Map();
  for (const row of data || []) {
    map.set(row.id, row);
  }
  return map;
}

export const listStaffMembers = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const {
    status,
    role_id,
    department,
    search,
    sort_by = 'created_at',
    sort_dir = 'desc',
    include_archived,
  } = req.query;
  const hasExplicitPagination = req.query.page !== undefined || req.query.limit !== undefined;
  const { page, limit } = parsePagination(req.query, 15);

  const { data: staffRows, error } = await supabase
    .from('staff_profiles')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throwIfMigrationMissing(error);

  const userIds = (staffRows || []).map((s) => s.user_id);
  const [{ data: roleLinks }, profilesMap] = await Promise.all([
    userIds.length
      ? supabase
          .from('user_roles')
          .select('user_id, is_active, role:roles(id, key, name)')
          .in('user_id', userIds)
          .eq('is_active', true)
      : Promise.resolve({ data: [] }),
    fetchProfilesMap(supabase, userIds),
  ]);

  const rolesMap = new Map();
  for (const link of roleLinks || []) {
    if (!link.role) continue;
    const arr = rolesMap.get(link.user_id) || [];
    arr.push(link.role);
    rolesMap.set(link.user_id, arr);
  }

  let enriched = (staffRows || []).map((s) => ({
    ...s,
    profile: profilesMap.get(s.user_id) || null,
    roles: rolesMap.get(s.user_id) || [],
  }));

  const departments = [...new Set(enriched.map((s) => s.department).filter(Boolean))].sort();

  if (status === 'archived') {
    enriched = enriched.filter((s) => Boolean(s.deleted_at));
  } else {
    if (include_archived !== 'true') {
      enriched = enriched.filter((s) => !s.deleted_at);
    }
    if (status) {
      enriched = enriched.filter((s) => s.status === status);
    }
  }

  if (role_id) {
    enriched = enriched.filter((s) => s.roles.some((r) => r.id === role_id));
  }
  if (department) {
    const deptLower = String(department).toLowerCase();
    enriched = enriched.filter((s) => (s.department || '').toLowerCase() === deptLower);
  }
  if (search && String(search).trim()) {
    const q = String(search).trim().toLowerCase();
    enriched = enriched.filter(
      (s) =>
        s.profile?.full_name?.toLowerCase().includes(q) ||
        s.profile?.email?.toLowerCase().includes(q) ||
        s.staff_code?.toLowerCase().includes(q) ||
        s.department?.toLowerCase().includes(q) ||
        s.designation?.toLowerCase().includes(q)
    );
  }

  const dir = String(sort_dir).toLowerCase() === 'asc' ? 1 : -1;
  enriched.sort((a, b) => {
    if (sort_by === 'full_name') {
      return (a.profile?.full_name || '').localeCompare(b.profile?.full_name || '') * dir;
    }
    if (sort_by === 'department') {
      return (a.department || '').localeCompare(b.department || '') * dir;
    }
    if (sort_by === 'joined_at' || sort_by === 'last_login_at' || sort_by === 'created_at') {
      const av = a[sort_by] ? new Date(a[sort_by]).getTime() : 0;
      const bv = b[sort_by] ? new Date(b[sort_by]).getTime() : 0;
      return (av - bv) * dir;
    }
    return 0;
  });

  const total = enriched.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const rows = hasExplicitPagination
    ? enriched.slice((page - 1) * limit, (page - 1) * limit + limit)
    : enriched;

  return sendSuccess(res, rows, 200, {
    page,
    limit,
    total,
    totalPages,
    departments,
  });
});

export const getStaffMemberDetail = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params; // user_id
  const profile = await assertManagedStaffTarget(supabase, id);

  const [ctx, activitiesRes, tasksRes, assignmentsRes] = await Promise.all([
    loadStaffContext(supabase, id),
    supabase
      .from('staff_activity_logs')
      .select('*')
      .eq('staff_user_id', id)
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('staff_tasks')
      .select('*')
      .eq('assigned_to', id)
      .order('created_at', { ascending: false })
      .limit(15),
    supabase
      .from('staff_order_assignments')
      .select('*, order:orders(order_number, order_status)')
      .eq('staff_user_id', id)
      .order('assigned_at', { ascending: false })
      .limit(15),
  ]);

  return sendSuccess(res, {
    profile,
    staff_profile: ctx.staffProfile,
    roles: ctx.roles,
    role_permissions: ctx.rolePermissions || [],
    overrides: ctx.overrides,
    effective_permissions: Array.from(ctx.permissions),
    activities: activitiesRes.data || [],
    tasks: tasksRes.data || [],
    assignments: assignmentsRes.data || [],
  });
});

export const createStaffMember = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const {
    email,
    full_name,
    phone,
    department,
    designation,
    role_ids,
    status,
    provision_mode,
    temporary_password,
    individual_permissions,
  } = req.validatedBody;

  const normalizedEmail = email.toLowerCase();

  // Prevent overwriting an existing admin or customer account silently
  const { data: existingProfile } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('email', normalizedEmail)
    .maybeSingle();

  if (existingProfile) {
    throw new AppError(
      409,
      'EMAIL_ALREADY_EXISTS',
      `An account (${existingProfile.role}) already exists with email ${normalizedEmail}.`
    );
  }

  await assertAssignableStaffRoles(supabase, role_ids);

  let authUserId = null;
  if (provision_mode === 'invite') {
    const { data: inviteData, error: inviteErr } = await supabase.auth.admin.inviteUserByEmail(
      normalizedEmail,
      { data: { full_name } }
    );
    if (inviteErr || !inviteData?.user) {
      throw new AppError(400, 'STAFF_INVITE_FAILED', inviteErr?.message || 'Failed to invite staff user');
    }
    authUserId = inviteData.user.id;
  } else {
    const { data: createdData, error: createErr } = await supabase.auth.admin.createUser({
      email: normalizedEmail,
      password: temporary_password,
      email_confirm: true,
      user_metadata: { full_name },
    });
    if (createErr || !createdData?.user) {
      throw new AppError(400, 'STAFF_CREATE_FAILED', createErr?.message || 'Failed to create staff user');
    }
    authUserId = createdData.user.id;
  }

  const initialStatus = status || (provision_mode === 'invite' ? 'invited' : 'active');
  const isProfileActive = initialStatus === 'active' || initialStatus === 'invited';

  const rollbackAuthUser = async () => {
    if (authUserId && supabase.auth?.admin?.deleteUser) {
      await supabase.auth.admin.deleteUser(authUserId).catch(() => {});
    }
  };

  // Ensure profile row exists and is explicitly set to role = 'staff'
  const { error: profileErr } = await supabase.from('profiles').upsert(
    {
      id: authUserId,
      email: normalizedEmail,
      full_name,
      phone: phone || null,
      role: 'staff',
      is_active: isProfileActive,
    },
    { onConflict: 'id' }
  );
  if (profileErr) {
    await rollbackAuthUser();
    throw new AppError(400, 'STAFF_PROFILE_FAILED', profileErr.message);
  }

  const { data: staffProfile, error: spErr } = await supabase
    .from('staff_profiles')
    .insert({
      user_id: authUserId,
      department,
      designation,
      status: initialStatus,
      created_by: req.user.id,
    })
    .select('*')
    .single();
  if (spErr) {
    await supabase.from('profiles').delete().eq('id', authUserId).catch(() => {});
    await rollbackAuthUser();
    throw new AppError(400, 'STAFF_RECORD_FAILED', spErr.message);
  }

  if (role_ids?.length) {
    await supabase.from('user_roles').insert(
      role_ids.map((roleId) => ({
        user_id: authUserId,
        role_id: roleId,
        assigned_by: req.user.id,
        is_active: true,
      }))
    );
  }

  if (individual_permissions?.length) {
    await supabase.from('user_permissions').upsert(
      individual_permissions.map((ov) => ({
        user_id: authUserId,
        permission_id: ov.permission_id,
        effect: ov.effect,
        assigned_by: req.user.id,
      })),
      { onConflict: 'user_id,permission_id' }
    );
  }

  await Promise.all([
    logActivity({
      actor: req.user,
      action: 'staff_created',
      entityType: 'staff_profile',
      entityId: staffProfile.id,
      metadata: { email: normalizedEmail, department, designation, provision_mode, status: initialStatus },
    }),
    recordStaffActivity({
      supabase,
      staffUserId: authUserId,
      action: 'staff_account_created',
      module: 'staff',
      entityType: 'staff_profile',
      entityId: staffProfile.id,
      newValues: { department, designation, status: initialStatus, created_by: req.user.email },
      correlationId: req.correlationId,
    }),
  ]);

  return sendSuccess(res, { user_id: authUserId, staff_profile: staffProfile }, 201);
});

export const uploadStaffAvatar = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  await assertManagedStaffTarget(supabase, id);

  if (!req.file) {
    throw new AppError(400, 'FILE_REQUIRED', 'Please choose a profile image to upload');
  }

  const uploaded = await uploadImageToBucket({
    bucket: 'staff-avatars',
    folder: id,
    file: req.file,
  });

  const { data, error } = await supabase
    .from('profiles')
    .update({ avatar_url: uploaded.publicUrl })
    .eq('id', id)
    .select('id, avatar_url')
    .single();
  if (error) throwIfMigrationMissing(error);

  await logActivity({
    actor: req.user,
    action: 'staff_avatar_updated',
    entityType: 'profile',
    entityId: id,
  });

  return sendSuccess(res, data);
});

export const updateStaffMember = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params; // user_id
  const { full_name, phone, department, designation, status, role_ids, avatar_url } = req.validatedBody;
  await assertManagedStaffTarget(supabase, id);
  if (Array.isArray(role_ids) && role_ids.length) {
    await assertAssignableStaffRoles(supabase, role_ids);
  }

  const isProfileActive = status === 'active' || status === 'invited';
  const profilePatch = { full_name, phone: phone || null, is_active: isProfileActive };
  if (avatar_url !== undefined) profilePatch.avatar_url = avatar_url;

  const staffPatch = { department, designation, status };
  if (isProfileActive) {
    staffPatch.deleted_at = null;
  }

  await Promise.all([
    supabase.from('profiles').update(profilePatch).eq('id', id),
    supabase.from('staff_profiles').update(staffPatch).eq('user_id', id),
  ]);

  if (Array.isArray(role_ids)) {
    await supabase.from('user_roles').delete().eq('user_id', id);
    if (role_ids.length > 0) {
      await supabase.from('user_roles').insert(
        role_ids.map((roleId) => ({
          user_id: id,
          role_id: roleId,
          assigned_by: req.user.id,
          is_active: true,
        }))
      );
    }
  }

  await Promise.all([
    logActivity({
      actor: req.user,
      action: 'staff_updated',
      entityType: 'staff_profile',
      entityId: id,
      metadata: { department, designation, status },
    }),
    recordStaffActivity({
      supabase,
      staffUserId: id,
      action: 'staff_details_updated',
      module: 'staff',
      entityType: 'staff_profile',
      entityId: id,
      newValues: { department, designation, status, updated_by: req.user.email },
      correlationId: req.correlationId,
    }),
  ]);

  return sendSuccess(res, { updated: true, user_id: id });
});

export const updateStaffStatus = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { status } = req.validatedBody;
  const target = await assertManagedStaffTarget(supabase, id);

  const isActive = status === 'active';
  const staffPatch = { status };
  if (isActive) staffPatch.deleted_at = null;

  await Promise.all([
    supabase.from('profiles').update({ is_active: isActive }).eq('id', id),
    supabase.from('staff_profiles').update(staffPatch).eq('user_id', id),
  ]);

  if (supabase.auth?.admin?.updateUserById) {
    try {
      await supabase.auth.admin.updateUserById(id, {
        ban_duration: isActive ? 'none' : '876000h',
      });
    } catch {
      // Non-fatal in mocked or local auth setups
    }
  }

  await Promise.all([
    logActivity({
      actor: req.user,
      action: isActive ? 'staff_activated' : 'staff_deactivated',
      entityType: 'staff_profile',
      entityId: id,
      metadata: { email: target.email, status },
    }),
    recordStaffActivity({
      supabase,
      staffUserId: id,
      action: isActive ? 'staff_account_activated' : 'staff_account_deactivated',
      module: 'staff',
      entityType: 'staff_profile',
      entityId: id,
      newValues: { status, updated_by: req.user.email },
      correlationId: req.correlationId,
    }),
  ]);

  return sendSuccess(res, { updated: true, user_id: id, status });
});

export const deleteStaffMember = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const target = await assertManagedStaffTarget(supabase, id);
  const nowIso = new Date().toISOString();

  // Safe soft deletion: block login, revoke roles & granted overrides, preserve orders & audit history
  await Promise.all([
    supabase.from('profiles').update({ is_active: false }).eq('id', id),
    supabase
      .from('staff_profiles')
      .update({ status: 'inactive', deleted_at: nowIso })
      .eq('user_id', id),
    supabase.from('user_roles').update({ is_active: false }).eq('user_id', id),
    supabase.from('user_permissions').delete().eq('user_id', id).eq('effect', 'allow'),
  ]);

  if (supabase.auth?.admin?.updateUserById) {
    try {
      await supabase.auth.admin.updateUserById(id, { ban_duration: '876000h' });
    } catch {
      // Non-fatal if auth ban call is unavailable
    }
  }

  await Promise.all([
    logActivity({
      actor: req.user,
      action: 'staff_soft_deleted',
      entityType: 'staff_profile',
      entityId: id,
      metadata: { email: target.email, deleted_at: nowIso },
    }),
    recordStaffActivity({
      supabase,
      staffUserId: id,
      action: 'staff_account_archived',
      module: 'staff',
      entityType: 'staff_profile',
      entityId: id,
      newValues: { deleted_at: nowIso, archived_by: req.user.email },
      correlationId: req.correlationId,
    }),
  ]);

  return sendSuccess(res, { deleted: true, soft_deleted: true, user_id: id, deleted_at: nowIso });
});

export const assignIndividualPermissions = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { user_id, overrides } = req.validatedBody;
  await assertManagedStaffTarget(supabase, user_id);

  for (const ov of overrides) {
    if (ov.effect === 'inherit') {
      await supabase
        .from('user_permissions')
        .delete()
        .eq('user_id', user_id)
        .eq('permission_id', ov.permission_id);
    } else {
      await supabase.from('user_permissions').upsert(
        {
          user_id,
          permission_id: ov.permission_id,
          effect: ov.effect,
          assigned_by: req.user.id,
        },
        { onConflict: 'user_id,permission_id' }
      );
    }
  }

  await Promise.all([
    logActivity({
      actor: req.user,
      action: 'staff_permissions_updated',
      entityType: 'user_permissions',
      entityId: user_id,
      metadata: { override_count: overrides.length },
    }),
    recordStaffActivity({
      supabase,
      staffUserId: user_id,
      action: 'permissions_updated_by_admin',
      module: 'permissions',
      entityType: 'user_permissions',
      entityId: user_id,
      newValues: {
        allow_count: overrides.filter((o) => o.effect === 'allow').length,
        deny_count: overrides.filter((o) => o.effect === 'deny').length,
        updated_by: req.user.email,
      },
      correlationId: req.correlationId,
    }),
  ]);

  const ctx = await loadStaffContext(supabase, user_id);
  return sendSuccess(res, {
    role_permissions: ctx.rolePermissions || [],
    overrides: ctx.overrides,
    effective_permissions: Array.from(ctx.permissions),
  });
});

// Roles & Permissions Catalog
export const listRoles = asyncHandler(async (_req, res) => {
  const supabase = getSupabaseAdmin();
  const [{ data, error }, { data: roleMembers }] = await Promise.all([
    supabase
      .from('roles')
      .select('*, role_permissions(permission_id, permission:permissions(id, key, module, name))')
      .order('created_at', { ascending: true }),
    supabase
      .from('user_roles')
      .select('role_id, user_id, is_active')
      .eq('is_active', true),
  ]);

  if (error) throwIfMigrationMissing(error);

  const memberProfilesMap = await fetchProfilesMap(
    supabase,
    (roleMembers || []).map((rm) => rm.user_id)
  );

  const membersByRole = new Map();
  for (const rm of roleMembers || []) {
    const profile = memberProfilesMap.get(rm.user_id);
    if (!profile) continue;
    const arr = membersByRole.get(rm.role_id) || [];
    arr.push({
      id: profile.id,
      full_name: profile.full_name,
      email: profile.email,
      avatar_url: profile.avatar_url,
      is_active: profile.is_active,
    });
    membersByRole.set(rm.role_id, arr);
  }

  const enriched = (data || []).map((role) => {
    const assigned = membersByRole.get(role.id) || [];
    return {
      ...role,
      staff_count: assigned.length,
      assigned_staff: assigned,
    };
  });

  return sendSuccess(res, enriched);
});

export const listPermissionsCatalog = asyncHandler(async (_req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('permissions')
    .select('*')
    .order('module', { ascending: true })
    .order('key', { ascending: true });
  if (error) throwIfMigrationMissing(error);
  return sendSuccess(res, data || []);
});

export const createRole = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { name, key, description, is_active, permission_ids } = req.validatedBody;
  const roleKey = slugify(key || name).replace(/-/g, '_');

  if (roleKey === 'super_admin') {
    throw new AppError(403, 'SYSTEM_ROLE_PROTECTED', 'super_admin key is reserved');
  }

  const { data: role, error } = await supabase
    .from('roles')
    .insert({ name, key: roleKey, description: description || null, is_active, is_system: false })
    .select('*')
    .single();
  if (error) {
    throw new AppError(error.code === '23505' ? 409 : 400, 'ROLE_CREATE_FAILED', error.message);
  }

  if (permission_ids?.length) {
    await supabase.from('role_permissions').insert(
      permission_ids.map((pid) => ({ role_id: role.id, permission_id: pid }))
    );
  }

  await logActivity({
    actor: req.user,
    action: 'role_created',
    entityType: 'role',
    entityId: role.id,
    metadata: { name: role.name, key: role.key },
  });

  return sendSuccess(res, role, 201);
});

export const updateRole = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { name, description, is_active, permission_ids } = req.validatedBody;

  const { data: existingRole } = await supabase
    .from('roles')
    .select('id, key, is_system')
    .eq('id', id)
    .maybeSingle();
  if (!existingRole) throw new AppError(404, 'NOT_FOUND', 'Role not found');
  if (existingRole.key === 'super_admin' || existingRole.is_system) {
    throw new AppError(403, 'SYSTEM_ROLE_PROTECTED', 'Protected system roles cannot be modified');
  }

  const { data: role, error } = await supabase
    .from('roles')
    .update({ name, description: description || null, is_active })
    .eq('id', id)
    .select('*')
    .single();
  if (error || !role) throw new AppError(404, 'NOT_FOUND', error?.message || 'Role not found');

  await supabase.from('role_permissions').delete().eq('role_id', id);
  if (permission_ids?.length) {
    await supabase.from('role_permissions').insert(
      permission_ids.map((pid) => ({ role_id: id, permission_id: pid }))
    );
  }

  await logActivity({
    actor: req.user,
    action: 'role_updated',
    entityType: 'role',
    entityId: id,
    metadata: { name: role.name },
  });

  return sendSuccess(res, role);
});

export const deleteRole = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;

  const [{ data: role }, { count: assignedCount }] = await Promise.all([
    supabase.from('roles').select('id, name, is_system').eq('id', id).single(),
    supabase
      .from('user_roles')
      .select('id', { count: 'exact', head: true })
      .eq('role_id', id)
      .eq('is_active', true),
  ]);

  if (!role) throw new AppError(404, 'NOT_FOUND', 'Role not found');
  if (role.is_system) throw new AppError(403, 'SYSTEM_ROLE_PROTECTED', 'System roles cannot be deleted');
  if ((assignedCount || 0) > 0) {
    throw new AppError(409, 'ROLE_IN_USE', `Cannot delete role assigned to ${assignedCount} active staff member(s).`);
  }

  await supabase.from('roles').delete().eq('id', id);
  return sendSuccess(res, { deleted: true, id });
});

// Order Assignment
export const listOrderAssignments = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('staff_order_assignments')
    .select('*, staff:profiles!staff_order_assignments_staff_user_id_fkey(id, full_name, email)')
    .eq('order_id', req.params.id)
    .order('assigned_at', { ascending: false });
  if (error) throwIfMigrationMissing(error);
  return sendSuccess(res, data || []);
});

export const assignOrderToStaff = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const orderId = req.params.id;
  const { staff_user_id, assignment_type, notes } = req.validatedBody;

  const [{ data: order }, { data: staff }] = await Promise.all([
    supabase.from('orders').select('id, order_number').eq('id', orderId).single(),
    supabase.from('profiles').select('id, role').eq('id', staff_user_id).single(),
  ]);

  if (!order) throw new AppError(404, 'NOT_FOUND', 'Order not found');
  if (!staff || staff.role !== 'staff') throw new AppError(400, 'INVALID_STAFF', 'Target user is not a staff member');

  const { data, error } = await supabase
    .from('staff_order_assignments')
    .upsert(
      {
        order_id: orderId,
        staff_user_id,
        assignment_type,
        delivery_status: assignment_type === 'delivery' ? 'assigned' : 'awaiting_assignment',
        assigned_by: req.user.id,
        notes: notes || null,
      },
      { onConflict: 'order_id,staff_user_id,assignment_type' }
    )
    .select('*')
    .single();
  if (error) throw new AppError(400, 'ASSIGNMENT_FAILED', error.message);

  await notifyStaff({
    supabase,
    recipientUserId: staff_user_id,
    type: assignment_type === 'delivery' ? 'delivery_assigned' : 'order_assigned',
    title: `Order ${order.order_number} Assigned`,
    message: `You were assigned to ${assignment_type.replace('_', ' ')} for order ${order.order_number}.`,
    linkPath: assignment_type === 'delivery' ? '/staff/deliveries' : `/staff/orders/${orderId}`,
    entityType: 'order',
    entityId: orderId,
  });

  await logActivity({
    actor: req.user,
    action: 'order_assigned_to_staff',
    entityType: 'staff_order_assignment',
    entityId: data.id,
    metadata: { order_id: orderId, staff_user_id, assignment_type },
  });

  return sendSuccess(res, data, 201);
});

// Admin Staff Task Management
export const listAdminTasks = asyncHandler(async (_req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('staff_tasks')
    .select('*, assignee:profiles!staff_tasks_assigned_to_fkey(id, full_name, email)')
    .order('created_at', { ascending: false });
  if (error) throwIfMigrationMissing(error);
  return sendSuccess(res, data || []);
});

export const createAdminTask = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const payload = { ...req.validatedBody, assigned_by: req.user.id };

  const { data: staff } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('id', payload.assigned_to)
    .single();
  if (!staff || staff.role !== 'staff') {
    throw new AppError(400, 'INVALID_STAFF', 'Tasks can only be assigned to staff accounts');
  }

  const { data, error } = await supabase
    .from('staff_tasks')
    .insert(payload)
    .select('*')
    .single();
  if (error) throw new AppError(400, 'TASK_CREATE_FAILED', error.message);

  await notifyStaff({
    supabase,
    recipientUserId: payload.assigned_to,
    type: 'task_assigned',
    title: `New Task: ${data.title}`,
    message: `Priority: ${data.priority.toUpperCase()}${data.due_at ? ` · Due ${new Date(data.due_at).toLocaleDateString('en-IN')}` : ''}`,
    linkPath: '/staff/tasks',
    entityType: 'staff_task',
    entityId: data.id,
  });

  return sendSuccess(res, data, 201);
});

export const updateAdminTask = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('staff_tasks')
    .update(req.validatedBody)
    .eq('id', req.params.id)
    .select('*')
    .single();
  if (error || !data) throw new AppError(404, 'NOT_FOUND', error?.message || 'Task not found');
  return sendSuccess(res, data);
});

export const deleteAdminTask = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from('staff_tasks').delete().eq('id', req.params.id);
  if (error) throw new AppError(400, 'TASK_DELETE_FAILED', error.message);
  return sendSuccess(res, { deleted: true, id: req.params.id });
});

// Staff Activity Logs & Real Performance Reports
export const listAdminStaffActivity = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { page, limit, from, to } = parsePagination(req.query);
  const { staff_user_id, module, action, search, from_date, to_date } = req.query;

  let query = supabase
    .from('staff_activity_logs')
    .select('*, staff:profiles(id, full_name, email, avatar_url)', { count: 'exact' })
    .order('created_at', { ascending: false });

  if (staff_user_id) query = query.eq('staff_user_id', staff_user_id);
  if (module) query = query.eq('module', module);
  if (action) query = query.eq('action', action);
  if (from_date) query = query.gte('created_at', `${from_date}T00:00:00.000Z`);
  if (to_date) query = query.lte('created_at', `${to_date}T23:59:59.999Z`);

  if (!search || !String(search).trim()) {
    query = query.range(from, to);
  } else {
    query = query.limit(200);
  }

  const { data, error, count } = await query;
  if (error) throwIfMigrationMissing(error);

  let rows = data || [];
  let total = count || rows.length;

  if (search && String(search).trim()) {
    const q = String(search).trim().toLowerCase();
    rows = rows.filter(
      (r) =>
        r.staff?.full_name?.toLowerCase().includes(q) ||
        r.staff?.email?.toLowerCase().includes(q) ||
        r.action?.toLowerCase().includes(q) ||
        r.module?.toLowerCase().includes(q) ||
        r.entity_type?.toLowerCase().includes(q)
    );
    total = rows.length;
    rows = rows.slice(from, to + 1);
  }

  return sendSuccess(res, rows, 200, {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit) || 1,
  });
});

export const getAdminStaffReports = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const period = req.query.period || 'weekly'; // daily | weekly | monthly
  const days = period === 'daily' ? 1 : period === 'monthly' ? 30 : 7;
  const sinceDate = new Date();
  sinceDate.setDate(sinceDate.getDate() - days);
  const sinceIso = sinceDate.toISOString();

  const [staffRes, tasksRes, assignmentsRes, movementsRes, logsRes] = await Promise.all([
    supabase.from('staff_profiles').select('user_id, department, designation, status'),
    supabase.from('staff_tasks').select('id, assigned_to, status, due_at, created_at').gte('created_at', sinceIso),
    supabase.from('staff_order_assignments').select('id, staff_user_id, assignment_type, delivery_status, assigned_at').gte('assigned_at', sinceIso),
    supabase.from('stock_movements').select('id, acted_by, created_at').gte('created_at', sinceIso),
    supabase.from('staff_activity_logs').select('id, staff_user_id, action, module, created_at').gte('created_at', sinceIso),
  ]);

  const rawStaffList = staffRes.data || [];
  const reportProfilesMap = await fetchProfilesMap(
    supabase,
    rawStaffList.map((s) => s.user_id)
  );
  const staffList = rawStaffList.map((s) => ({
    ...s,
    profile: reportProfilesMap.get(s.user_id) || null,
  }));
  const tasks = tasksRes.data || [];
  const assignments = assignmentsRes.data || [];
  const movements = movementsRes.data || [];
  const logs = logsRes.data || [];
  const now = new Date();

  const byStaff = staffList.map((s) => {
    const uid = s.user_id;
    const sTasks = tasks.filter((t) => t.assigned_to === uid);
    const sAssign = assignments.filter((a) => a.staff_user_id === uid);
    const sMoves = movements.filter((m) => m.acted_by === uid);
    const sLogs = logs.filter((l) => l.staff_user_id === uid);

    return {
      user_id: uid,
      full_name: s.profile?.full_name || s.profile?.email || 'Staff',
      email: s.profile?.email,
      department: s.department,
      designation: s.designation,
      status: s.status,
      tasks_assigned: sTasks.length,
      tasks_completed: sTasks.filter((t) => t.status === 'completed').length,
      tasks_pending: sTasks.filter((t) => t.status === 'pending' || t.status === 'in_progress').length,
      tasks_cancelled: sTasks.filter((t) => t.status === 'cancelled').length,
      tasks_overdue: sTasks.filter((t) => t.due_at && new Date(t.due_at) < now && !['completed', 'cancelled'].includes(t.status)).length,
      orders_handled: sAssign.filter((a) => a.assignment_type !== 'delivery').length,
      deliveries_assigned: sAssign.filter((a) => a.assignment_type === 'delivery').length,
      deliveries_completed: sAssign.filter((a) => a.assignment_type === 'delivery' && a.delivery_status === 'delivered').length,
      inventory_adjustments: sMoves.length,
      activity_count: sLogs.length,
    };
  });

  const deptMap = new Map();
  for (const row of byStaff) {
    const prev = deptMap.get(row.department) || {
      department: row.department,
      staff_count: 0,
      tasks_completed: 0,
      orders_handled: 0,
      deliveries_completed: 0,
    };
    prev.staff_count += 1;
    prev.tasks_completed += row.tasks_completed;
    prev.orders_handled += row.orders_handled;
    prev.deliveries_completed += row.deliveries_completed;
    deptMap.set(row.department, prev);
  }

  return sendSuccess(res, {
    period,
    since: sinceIso,
    until: now.toISOString(),
    staff_summary: byStaff,
    department_summary: Array.from(deptMap.values()),
  });
});
