import { ArrowLeft, Calendar, Check, FileText, Shield, Upload, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DataTable } from '../../components/common/DataTable.jsx';
import {
  Button,
  EmptyState,
  ErrorState,
  FormInput,
  FormSelect,
  LoadingState,
  Pagination,
  SearchBar,
} from '../../components/common/UiComponents.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest, formatDateTime } from '../../services/api.js';

export const MODULE_LABELS = {
  dashboard: 'Dashboard',
  orders: 'Orders',
  products: 'Products',
  inventory: 'Inventory',
  customers: 'Customers',
  delivery: 'Delivery',
  custom_orders: 'Custom Cake Orders',
  reports: 'Reports',
  tasks: 'Tasks',
  staff: 'Staff Management',
  notifications: 'Notifications',
  activity_logs: 'Activity Logs',
};

export function groupPermissionsByModule(permissions = []) {
  const groups = new Map();
  for (const p of permissions) {
    const mod = p.module || 'other';
    const list = groups.get(mod) || [];
    list.push(p);
    groups.set(mod, list);
  }
  return Array.from(groups.entries()).map(([moduleKey, items]) => ({
    moduleKey,
    label: MODULE_LABELS[moduleKey] || moduleKey.replace(/_/g, ' '),
    items,
  }));
}

export function StaffAvatar({ name, avatarUrl, size = 'md' }) {
  const initials = (name || 'S')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
  const sizeClass =
    size === 'lg' ? 'w-16 h-16 text-lg' : size === 'sm' ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-xs';

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name || 'Staff avatar'}
        className={`${sizeClass} rounded-full object-cover border border-border bg-surface shrink-0`}
      />
    );
  }
  return (
    <div
      className={`${sizeClass} rounded-full border border-border bg-surface flex items-center justify-center font-semibold text-primary shrink-0`}
      aria-hidden="true"
    >
      {initials || 'S'}
    </div>
  );
}

export function AdminStaffCreatePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [overrideMap, setOverrideMap] = useState({});
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    department: 'Bakery Production',
    designation: 'Staff Member',
    role_ids: [],
    status: 'invited',
    provision_mode: 'invite',
    temporary_password: '',
  });

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [rolesRes, permsRes] = await Promise.all([
        apiRequest('/admin/roles'),
        apiRequest('/admin/permissions'),
      ]);
      setRoles(rolesRes.data || []);
      setPermissions(permsRes.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const groupedPermissions = useMemo(
    () => groupPermissionsByModule(permissions),
    [permissions]
  );

  const toggleRole = (roleId) => {
    setForm((prev) => ({
      ...prev,
      role_ids: prev.role_ids.includes(roleId)
        ? prev.role_ids.filter((r) => r !== roleId)
        : [...prev.role_ids, roleId],
    }));
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.role_ids.length) {
      toast.error('Select at least one role for this staff member.');
      return;
    }

    setSaving(true);
    try {
      const individual_permissions = Object.entries(overrideMap)
        .filter(([, effect]) => effect === 'allow' || effect === 'deny')
        .map(([permission_id, effect]) => ({ permission_id, effect }));

      const res = await apiRequest('/admin/staff', {
        method: 'POST',
        body: {
          ...form,
          phone: form.phone.trim() || null,
          temporary_password:
            form.provision_mode === 'password' ? form.temporary_password : undefined,
          individual_permissions,
        },
      });

      const createdUserId = res.data?.user_id;
      if (avatarFile && createdUserId) {
        const fd = new FormData();
        fd.append('image', avatarFile);
        await apiRequest(`/admin/staff/${createdUserId}/avatar`, {
          method: 'POST',
          body: fd,
          isFormData: true,
        }).catch(() => {
          toast.error('Staff account created, but profile image upload failed.');
        });
      }

      toast.success('Staff account created successfully.');
      navigate(createdUserId ? `/admin/staff/${createdUserId}` : '/admin/staff');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading roles & permission catalog..." />;
  if (error) return <ErrorState message={error} onRetry={loadCatalog} />;

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center gap-3">
        <Link to="/admin/staff">
          <Button variant="secondary" size="sm">
            <ArrowLeft className="w-4 h-4" /> Back to All Staff
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-display font-semibold text-text">Add New Staff</h1>
          <p className="text-sm text-text-muted">
            Provision a secure staff account via Supabase Auth invitation or temporary password, assign roles, and customize permissions.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-5">
          <h2 className="text-xl font-display font-semibold text-text">Staff Profile &amp; Account Setup</h2>

          <div className="flex flex-wrap items-center gap-4 pb-2 border-b border-border/70">
            <StaffAvatar name={form.full_name || 'Staff'} avatarUrl={avatarPreview} size="lg" />
            <div>
              <label className="inline-flex items-center gap-2 rounded-full border border-border bg-page px-4 py-2 text-xs font-medium text-text hover:bg-surface cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {avatarFile ? 'Change Profile Image' : 'Upload Profile Image (Optional)'}
                <input type="file" accept="image/*" onChange={handleAvatarChange} className="sr-only" />
              </label>
              <p className="text-xs text-text-muted mt-1">JPG, PNG, or WEBP up to 5 MB.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              label="Full Name"
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder="e.g., Ananya Sharma"
            />
            <FormInput
              label="Email Address"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="staff@creamandcrumbs.com"
            />
            <FormInput
              label="Phone Number"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98765 43210"
            />
            <FormSelect
              label="Account Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="invited">Invited (Pending Setup)</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </FormSelect>
            <FormInput
              label="Department"
              required
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              placeholder="e.g., Bakery Production"
            />
            <FormInput
              label="Designation"
              required
              value={form.designation}
              onChange={(e) => setForm({ ...form, designation: e.target.value })}
              placeholder="e.g., Head Pastry Chef"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/70">
            <FormSelect
              label="Authentication Provisioning"
              value={form.provision_mode}
              onChange={(e) => {
                const mode = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  provision_mode: mode,
                  status: mode === 'invite' ? 'invited' : 'active',
                }));
              }}
            >
              <option value="invite">Send Invitation / Password Setup Email</option>
              <option value="password">Set Temporary Password (Never Stored Plaintext)</option>
            </FormSelect>
            {form.provision_mode === 'password' && (
              <FormInput
                label="Temporary Password (min 8 chars)"
                type="password"
                required
                minLength={8}
                value={form.temporary_password}
                onChange={(e) => setForm({ ...form, temporary_password: e.target.value })}
              />
            )}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-4">
          <h2 className="text-xl font-display font-semibold text-text">Assigned Role(s) *</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {roles
              .filter((r) => !r.is_system && r.key !== 'super_admin' && r.is_active !== false)
              .map((r) => (
              <label
                key={r.id}
                className={`flex items-start gap-2.5 rounded-xl border p-3 text-sm cursor-pointer transition-colors ${
                  form.role_ids.includes(r.id) ? 'border-primary bg-surface' : 'border-border bg-page'
                }`}
              >
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={form.role_ids.includes(r.id)}
                  onChange={() => toggleRole(r.id)}
                />
                <div>
                  <p className="font-semibold text-text">{r.name}</p>
                  {r.description && <p className="text-xs text-text-muted mt-0.5">{r.description}</p>}
                </div>
              </label>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-4">
          <div>
            <h2 className="text-xl font-display font-semibold text-text">
              Optional Individual Permissions
            </h2>
            <p className="text-xs text-text-muted">
              Leave on <strong>Inherit Role</strong> to follow selected roles, or grant/block specific permissions explicitly.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {groupedPermissions.map((group) => (
              <div key={group.moduleKey} className="rounded-xl border border-border bg-page p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-accent flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" /> {group.label}
                </p>
                {group.items.map((perm) => {
                  const val = overrideMap[perm.id] || 'inherit';
                  return (
                    <div key={perm.id} className="flex items-center justify-between gap-2 text-xs py-1.5 border-t border-border/50">
                      <span className="font-medium text-text">{perm.name}</span>
                      <select
                        value={val}
                        onChange={(e) => setOverrideMap((prev) => ({ ...prev, [perm.id]: e.target.value }))}
                        className="rounded border border-input-border bg-surface-raised px-2 py-1 text-xs"
                      >
                        <option value="inherit">Inherit</option>
                        <option value="allow">Allow</option>
                        <option value="deny">Deny</option>
                      </select>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </section>

        <div className="flex items-center justify-end gap-3">
          <Link to="/admin/staff">
            <Button variant="secondary">Cancel</Button>
          </Link>
          <Button type="submit" loading={saving}>
            <UserPlus className="w-4 h-4" /> Create Staff Account
          </Button>
        </div>
      </form>
    </div>
  );
}

export function AdminStaffActivityLogsPage() {
  const [logs, setLogs] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [staffId, setStaffId] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search.trim()) params.set('search', search.trim());
      if (staffId) params.set('staff_user_id', staffId);
      if (moduleFilter) params.set('module', moduleFilter);
      if (actionFilter) params.set('action', actionFilter);
      if (fromDate) params.set('from_date', fromDate);
      if (toDate) params.set('to_date', toDate);

      const [logRes, staffRes] = await Promise.all([
        apiRequest(`/admin/staff/activity?${params.toString()}`),
        apiRequest('/admin/staff?include_archived=true'),
      ]);
      setLogs(logRes.data || []);
      setMeta(logRes.meta || { page: 1, totalPages: 1, total: 0 });
      setStaffList(staffRes.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, search, staffId, moduleFilter, actionFilter, fromDate, toDate]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const columns = [
    {
      key: 'staff',
      label: 'Staff Name',
      render: (r) => (
        <div className="flex items-center gap-2.5">
          <StaffAvatar name={r.staff?.full_name || r.staff?.email} avatarUrl={r.staff?.avatar_url} size="sm" />
          <div>
            <p className="font-semibold text-text">{r.staff?.full_name || 'Staff Member'}</p>
            <p className="text-xs text-text-muted">{r.staff?.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'action',
      label: 'Activity',
      render: (r) => <span className="capitalize font-medium text-text">{r.action?.replace(/_/g, ' ')}</span>,
    },
    {
      key: 'module',
      label: 'Module',
      render: (r) => (
        <span className="inline-flex items-center rounded-full bg-surface px-2.5 py-0.5 text-xs font-medium capitalize text-text">
          {r.module}
        </span>
      ),
    },
    {
      key: 'related',
      label: 'Related Record',
      render: (r) => (
        <span className="text-xs text-text-muted">
          {r.entity_type ? `${r.entity_type.replace(/_/g, ' ')}${r.entity_id ? ` · ${r.entity_id.slice(0, 8)}…` : ''}` : '—'}
        </span>
      ),
    },
    {
      key: 'created_at',
      label: 'Date and Time',
      render: (r) => <span className="text-xs text-text-muted whitespace-nowrap">{formatDateTime(r.created_at)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-semibold text-text">Staff Activity Logs</h1>
        <p className="text-sm text-text-muted mt-1">
          Immutable audit trail generated by backend operations across logins, orders, inventory, deliveries, tasks, and permission changes.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-surface-raised p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search staff name, email, activity, record..."
          />
        </div>
        <FormSelect
          aria-label="Filter by staff"
          value={staffId}
          onChange={(e) => {
            setStaffId(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Staff</option>
          {staffList.map((s) => (
            <option key={s.user_id} value={s.user_id}>
              {s.profile?.full_name || s.profile?.email}
            </option>
          ))}
        </FormSelect>
        <FormSelect
          aria-label="Filter by module"
          value={moduleFilter}
          onChange={(e) => {
            setModuleFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Modules</option>
          <option value="auth">Auth (Login/Logout)</option>
          <option value="orders">Orders</option>
          <option value="inventory">Inventory</option>
          <option value="products">Products</option>
          <option value="delivery">Delivery</option>
          <option value="tasks">Tasks</option>
          <option value="permissions">Permissions</option>
          <option value="staff">Staff Lifecycle</option>
          <option value="support">Customer Support</option>
        </FormSelect>
        <FormInput
          type="date"
          aria-label="From date"
          value={fromDate}
          onChange={(e) => {
            setFromDate(e.target.value);
            setPage(1);
          }}
        />
        <FormInput
          type="date"
          aria-label="To date"
          value={toDate}
          onChange={(e) => {
            setToDate(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {actionFilter && (
        <div className="flex items-center gap-2 text-xs text-text-muted">
          <span>Activity filter: <strong>{actionFilter}</strong></span>
          <button type="button" className="text-primary underline cursor-pointer" onClick={() => setActionFilter('')}>
            Clear
          </button>
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading immutable staff activity logs..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadLogs} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={logs}
            emptyState={
              <EmptyState
                icon={FileText}
                title="No matching staff activity records"
                description="Activity logs appear automatically when staff sign in, update orders/inventory/deliveries/tasks, or when admins change permissions."
              />
            }
          />
          <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
