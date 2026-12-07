import crypto from 'node:crypto';
import { getSupabaseAdmin, getSupabaseAuthClient } from '../config/supabase.js';
import { loadStaffContext } from '../services/rbacService.js';
import { AppError } from '../utils/apiResponse.js';

/**
 * Verifies the Bearer JWT with Supabase Auth and loads the user's profile.
 */
export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'UNAUTHORIZED', 'Missing or invalid Authorization header');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication token is empty');
    }

    const authClient = getSupabaseAuthClient();
    const adminClient = getSupabaseAdmin();
    if (!authClient || !adminClient) {
      throw new AppError(503, 'SUPABASE_NOT_CONFIGURED', 'Supabase credentials are not configured on the server');
    }

    const { data: userData, error: authError } = await authClient.auth.getUser(token);
    if (authError || !userData?.user) {
      throw new AppError(401, 'INVALID_TOKEN', 'Session expired or invalid token');
    }

    const { data: profile, error: profileError } = await adminClient
      .from('profiles')
      .select('id, email, full_name, phone, role, avatar_url, is_active')
      .eq('id', userData.user.id)
      .single();

    if (profileError || !profile) {
      throw new AppError(403, 'PROFILE_NOT_FOUND', 'User profile record does not exist');
    }

    if (!profile.is_active) {
      throw new AppError(403, 'ACCOUNT_DISABLED', 'This account has been deactivated');
    }

    req.user = profile;
    req.correlationId = req.headers['x-request-id'] || crypto.randomUUID();
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Restricts route access to users with allowed roles.
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError(403, 'FORBIDDEN', 'You do not have permission to perform this action'));
    }
    return next();
  };
}

export const requireAdmin = [requireAuth, requireRole('admin')];

/**
 * Verifies authenticated active staff account and resolves RBAC permissions.
 * Rejects invited, inactive, or suspended staff accounts.
 */
export async function requireStaffMember(req, _res, next) {
  try {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }
    if (req.user.role !== 'staff') {
      throw new AppError(403, 'FORBIDDEN', 'Staff account access is required');
    }

    const supabase = getSupabaseAdmin();
    const { staffProfile, roles, overrides, permissions } = await loadStaffContext(
      supabase,
      req.user.id
    );

    if (!staffProfile) {
      throw new AppError(403, 'STAFF_PROFILE_MISSING', 'Staff profile has not been provisioned');
    }
    if (staffProfile.deleted_at) {
      throw new AppError(
        403,
        'STAFF_ACCOUNT_INACTIVE',
        'This staff account has been archived or deactivated. Contact the bakery administrator.'
      );
    }
    if (staffProfile.status !== 'active') {
      throw new AppError(
        403,
        'STAFF_ACCOUNT_INACTIVE',
        `Your staff account is currently "${staffProfile.status}". Contact the bakery administrator.`
      );
    }

    req.staffProfile = staffProfile;
    req.staffRoles = roles;
    req.staffOverrides = overrides;
    req.permissions = permissions;
    next();
  } catch (err) {
    next(err);
  }
}

export const requireActiveStaff = [requireAuth, requireStaffMember];

/**
 * Enforces that the authenticated staff member holds at least one of the specified permission keys.
 */
export function requireAnyPermission(...permissionKeys) {
  return (req, _res, next) => {
    if (!req.permissions) {
      return next(new AppError(403, 'PERMISSION_DENIED', 'No resolved permissions found'));
    }
    const allowed = permissionKeys.some((key) => req.permissions.has(key));
    if (!allowed) {
      return next(
        new AppError(
          403,
          'PERMISSION_DENIED',
          `Missing required permission: ${permissionKeys.join(' or ')}`
        )
      );
    }
    return next();
  };
}

export function requirePermission(permissionKey) {
  return requireAnyPermission(permissionKey);
}
