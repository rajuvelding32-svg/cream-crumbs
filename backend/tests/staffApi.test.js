import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetUser = vi.fn();
const mockFrom = vi.fn();
const mockInviteUser = vi.fn();
const mockCreateUser = vi.fn();
const mockUpdateAuthUser = vi.fn();

vi.mock('../src/config/supabase.js', () => ({
  getSupabaseAuthClient: () => ({
    auth: { getUser: mockGetUser },
  }),
  getSupabaseAdmin: () => ({
    from: mockFrom,
    auth: {
      admin: {
        inviteUserByEmail: mockInviteUser,
        createUser: mockCreateUser,
        updateUserById: mockUpdateAuthUser,
      },
    },
    storage: {
      from: () => ({
        upload: vi.fn(),
        remove: vi.fn(),
        getPublicUrl: () => ({ data: { publicUrl: '' } }),
        createSignedUrl: vi.fn(),
      }),
    },
  }),
}));

const { createApp } = await import('../src/app.js');
const { resolveEffectivePermissions } = await import('../src/services/rbacService.js');

function createChain(result, onUpdate = null) {
  const chain = {
    select: () => chain,
    insert: () => chain,
    update: (payload) => {
      if (onUpdate) onUpdate(payload);
      return chain;
    },
    upsert: () => chain,
    delete: () => chain,
    eq: () => chain,
    neq: () => chain,
    gte: () => chain,
    lte: () => chain,
    or: () => chain,
    in: () => chain,
    order: () => chain,
    range: () => chain,
    limit: () => chain,
    single: () => Promise.resolve(result),
    maybeSingle: () => Promise.resolve(result),
    then: (resolve) => Promise.resolve(result).then(resolve),
  };
  return chain;
}

function mockStaffDb({
  profile = {
    id: 'staff-1',
    email: 'baker@creamandcrumbs.com',
    full_name: 'Aria Baker',
    phone: '9876543210',
    role: 'staff',
    is_active: true,
  },
  staffProfile = {
    id: 'sp-1',
    user_id: 'staff-1',
    employee_code: 'CC-EMP-001',
    department: 'Bakery Kitchen',
    designation: 'Pastry Chef',
    status: 'active',
  },
  rolePermissions = ['dashboard.view', 'orders.view_assigned'],
  overrides = [],
  onProfileUpdate = null,
  assignment = null,
} = {}) {
  mockFrom.mockImplementation((table) => {
    if (table === 'profiles') {
      return createChain({ data: profile, error: null }, onProfileUpdate);
    }
    if (table === 'staff_profiles') {
      return createChain({ data: staffProfile, error: null });
    }
    if (table === 'user_roles') {
      return createChain({
        data: [
          {
            id: 'ur-1',
            is_active: true,
            role: {
              id: 'role-1',
              key: 'baker_kitchen_staff',
              name: 'Baker / Kitchen Staff',
              is_active: true,
              role_permissions: rolePermissions.map((key) => ({
                permission: { id: `perm-${key}`, key, module: key.split('.')[0], name: key },
              })),
            },
          },
        ],
        error: null,
      });
    }
    if (table === 'user_permissions') {
      return createChain({
        data: overrides.map((o, idx) => ({
          id: `up-${idx}`,
          effect: o.effect,
          permission_id: `perm-${o.key}`,
          permission: { id: `perm-${o.key}`, key: o.key, module: o.key.split('.')[0], name: o.key },
        })),
        error: null,
      });
    }
    if (table === 'staff_order_assignments') {
      return createChain({ data: assignment, error: null });
    }
    if (table === 'staff_tasks' || table === 'staff_notifications' || table === 'staff_activity_logs') {
      return createChain({ data: [], count: 0, error: null });
    }
    return createChain({ data: [], count: 0, error: null });
  });
}

describe('Cream & Crumbs Staff Panel RBAC & Security API', () => {
  const app = createApp();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('resolves effective permissions with strict deny > allow > role > default-deny precedence', () => {
    const effective = resolveEffectivePermissions({
      rolePermissions: ['dashboard.view', 'orders.view_assigned', 'orders.update_status'],
      userOverrides: [
        { key: 'inventory.view', effect: 'allow' },
        { key: 'orders.update_status', effect: 'deny' },
        { key: 'inventory.view', effect: 'deny' },
      ],
    });

    expect(effective.has('dashboard.view')).toBe(true);
    expect(effective.has('orders.view_assigned')).toBe(true);
    expect(effective.has('orders.update_status')).toBe(false);
    expect(effective.has('inventory.view')).toBe(false);
    expect(effective.has('orders.view_all')).toBe(false);
  });

  it('blocks customers and admins from /api/v1/staff/me (403 FORBIDDEN)', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'cust-1' } }, error: null });
    mockStaffDb({
      profile: { id: 'cust-1', email: 'c@example.com', role: 'customer', is_active: true },
    });

    const custRes = await request(app)
      .get('/api/v1/staff/me')
      .set('Authorization', 'Bearer token');
    expect(custRes.status).toBe(403);

    mockStaffDb({
      profile: { id: 'adm-1', email: 'admin@example.com', role: 'admin', is_active: true },
    });
    const adminRes = await request(app)
      .get('/api/v1/staff/me')
      .set('Authorization', 'Bearer token');
    expect(adminRes.status).toBe(403);
  });

  it('blocks inactive and suspended staff accounts with 403 STAFF_ACCOUNT_INACTIVE', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'staff-1' } }, error: null });
    mockStaffDb({
      staffProfile: { id: 'sp-1', user_id: 'staff-1', status: 'suspended' },
    });

    const res = await request(app)
      .get('/api/v1/staff/me')
      .set('Authorization', 'Bearer staff-token');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('STAFF_ACCOUNT_INACTIVE');
  });

  it('enforces granular permission denial on /api/v1/staff/dashboard (403 PERMISSION_DENIED)', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'staff-1' } }, error: null });
    mockStaffDb({
      rolePermissions: ['dashboard.view', 'orders.view_assigned'],
      overrides: [{ key: 'dashboard.view', effect: 'deny' }],
    });

    const res = await request(app)
      .get('/api/v1/staff/dashboard')
      .set('Authorization', 'Bearer staff-token');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('PERMISSION_DENIED');
  });

  it('blocks staff accounts from accessing /api/v1/admin/staff and /api/v1/admin/dashboard', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'staff-1' } }, error: null });
    mockStaffDb();

    const adminDash = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', 'Bearer staff-token');
    expect(adminDash.status).toBe(403);
    expect(adminDash.body.error.code).toBe('FORBIDDEN');

    const adminStaff = await request(app)
      .get('/api/v1/admin/staff')
      .set('Authorization', 'Bearer staff-token');
    expect(adminStaff.status).toBe(403);
    expect(adminStaff.body.error.code).toBe('FORBIDDEN');
  });

  it('blocks unassigned order access when staff lacks orders.view_all', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'staff-1' } }, error: null });
    mockStaffDb({
      rolePermissions: ['dashboard.view', 'orders.view_assigned'],
      assignment: null,
    });

    const res = await request(app)
      .get('/api/v1/staff/orders/00000000-0000-4000-8000-000000000001')
      .set('Authorization', 'Bearer staff-token');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('prevents privilege escalation via PUT /api/v1/staff/profile by stripping role/status', async () => {
    let updatedPayload = null;
    mockGetUser.mockResolvedValue({ data: { user: { id: 'staff-1' } }, error: null });
    mockStaffDb({
      onProfileUpdate: (payload) => {
        updatedPayload = payload;
      },
    });

    const res = await request(app)
      .put('/api/v1/staff/profile')
      .set('Authorization', 'Bearer staff-token')
      .send({
        full_name: 'Aria Chef',
        phone: '9998887776',
        role: 'admin',
        is_active: false,
      });

    expect(res.status).toBe(200);
    expect(updatedPayload).toEqual({
      full_name: 'Aria Chef',
      phone: '9998887776',
    });
    expect(updatedPayload.role).toBeUndefined();
    expect(updatedPayload.is_active).toBeUndefined();
  });

  it('allows authorized active staff to load /api/v1/staff/me and /api/v1/staff/dashboard', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'staff-1' } }, error: null });
    mockStaffDb({
      rolePermissions: ['dashboard.view', 'tasks.view', 'notifications.view'],
    });

    const meRes = await request(app)
      .get('/api/v1/staff/me')
      .set('Authorization', 'Bearer staff-token');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.permissions).toContain('dashboard.view');

    const dashRes = await request(app)
      .get('/api/v1/staff/dashboard')
      .set('Authorization', 'Bearer staff-token');
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.staff.staff_profile.employee_code).toBe('CC-EMP-001');
  });

  it('blocks soft-deleted/archived staff accounts with 403 STAFF_ACCOUNT_INACTIVE', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'staff-1' } }, error: null });
    mockStaffDb({
      staffProfile: {
        id: 'sp-1',
        user_id: 'staff-1',
        status: 'active',
        deleted_at: '2026-12-04T12:00:00Z',
      },
    });

    const res = await request(app)
      .get('/api/v1/staff/me')
      .set('Authorization', 'Bearer staff-token');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('STAFF_ACCOUNT_INACTIVE');
  });

  it('protects Super Admin accounts from modification or soft-deletion via /api/v1/admin/staff/:id', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'admin-1' } }, error: null });
    mockFrom.mockImplementation((table) => {
      if (table === 'profiles') {
        return createChain({
          data: { id: 'admin-1', email: 'owner@creamandcrumbs.com', role: 'admin', is_active: true },
          error: null,
        });
      }
      return createChain({ data: [], error: null });
    });

    const delRes = await request(app)
      .delete('/api/v1/admin/staff/admin-1')
      .set('Authorization', 'Bearer admin-token');
    expect(delRes.status).toBe(403);
    expect(delRes.body.error.code).toBe('SUPER_ADMIN_PROTECTED');

    const permRes = await request(app)
      .post('/api/v1/admin/permissions/assign')
      .set('Authorization', 'Bearer admin-token')
      .send({
        user_id: '00000000-0000-4000-8000-000000000099',
        overrides: [{ permission_id: '00000000-0000-4000-8000-000000000001', effect: 'allow' }],
      });
    expect(permRes.status).toBe(403);
    expect(permRes.body.error.code).toBe('SUPER_ADMIN_PROTECTED');
  });

  it('soft-deletes staff, revokes access, and protects historical records', async () => {
    const updates = [];
    mockGetUser.mockResolvedValue({ data: { user: { id: 'admin-1' } }, error: null });
    let profileCalls = 0;
    mockFrom.mockImplementation((table) => {
      if (table === 'profiles') {
        profileCalls += 1;
        // 1st call: requireAuth loads admin actor; 2nd call: assertManagedStaffTarget loads staff target
        const row =
          profileCalls === 1
            ? { id: 'admin-1', email: 'owner@creamandcrumbs.com', role: 'admin', is_active: true }
            : { id: 'staff-1', email: 'baker@creamandcrumbs.com', role: 'staff', is_active: true };
        return createChain({ data: row, error: null }, (payload) => updates.push({ table, payload }));
      }
      return createChain({ data: null, error: null }, (payload) => updates.push({ table, payload }));
    });

    const res = await request(app)
      .delete('/api/v1/admin/staff/staff-1')
      .set('Authorization', 'Bearer admin-token');

    expect(res.status).toBe(200);
    expect(res.body.data.soft_deleted).toBe(true);
    expect(updates.some((u) => u.table === 'profiles' && u.payload.is_active === false)).toBe(true);
    expect(updates.some((u) => u.table === 'staff_profiles' && u.payload.status === 'inactive' && u.payload.deleted_at)).toBe(true);
    expect(updates.some((u) => u.table === 'user_roles' && u.payload.is_active === false)).toBe(true);
  });

  it('prevents deleting active in-use roles or protected system roles', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'admin-1' } }, error: null });
    mockFrom.mockImplementation((table) => {
      if (table === 'profiles') {
        return createChain({
          data: { id: 'admin-1', email: 'owner@creamandcrumbs.com', role: 'admin', is_active: true },
          error: null,
        });
      }
      if (table === 'roles') {
        return createChain({ data: { id: 'role-1', name: 'Order Manager', is_system: false }, error: null });
      }
      if (table === 'user_roles') {
        return createChain({ data: null, count: 2, error: null });
      }
      return createChain({ data: null, error: null });
    });

    const res = await request(app)
      .delete('/api/v1/admin/roles/role-1')
      .set('Authorization', 'Bearer admin-token');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ROLE_IN_USE');
  });

  it('filters staff activity logs by search, module, and date range', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'admin-1' } }, error: null });
    mockFrom.mockImplementation((table) => {
      if (table === 'profiles') {
        return createChain({
          data: { id: 'admin-1', email: 'owner@creamandcrumbs.com', role: 'admin', is_active: true },
          error: null,
        });
      }
      if (table === 'staff_activity_logs') {
        return createChain({
          data: [
            {
              id: 'log-1',
              action: 'permissions_updated_by_admin',
              module: 'permissions',
              entity_type: 'user_permissions',
              created_at: '2026-12-04T15:00:00Z',
              staff: { id: 'staff-1', full_name: 'Aria Baker', email: 'aria@creamandcrumbs.com' },
            },
            {
              id: 'log-2',
              action: 'staff_login',
              module: 'auth',
              created_at: '2026-12-04T14:00:00Z',
              staff: { id: 'staff-2', full_name: 'Leo Driver', email: 'leo@creamandcrumbs.com' },
            },
          ],
          count: 2,
          error: null,
        });
      }
      return createChain({ data: [], error: null });
    });

    const res = await request(app)
      .get('/api/v1/admin/staff/activity?search=Aria&module=permissions&from_date=2026-12-01&to_date=2026-12-05')
      .set('Authorization', 'Bearer admin-token');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].staff.full_name).toBe('Aria Baker');
  });
});
