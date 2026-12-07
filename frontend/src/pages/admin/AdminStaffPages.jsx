import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Eye,
  KeyRound,
  Plus,
  Power,
  Shield,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ConfirmationDialog, DataTable, Modal } from '../../components/common/DataTable.jsx';
import {
  Button,
  EmptyState,
  ErrorState,
  FormInput,
  FormSelect,
  FormTextarea,
  LoadingState,
  Pagination,
  SearchBar,
  StatusBadge,
} from '../../components/common/UiComponents.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest, formatDateOnly, formatDateTime } from '../../services/api.js';
import {
  groupPermissionsByModule,
  StaffAvatar,
} from './AdminStaffEnhancementPages.jsx';

export function AdminStaffListPage() {
  const toast = useToast();
  const [staff, setStaff] = useState([]);
  const [roles, setRoles] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    full_name: '',
    phone: '',
    department: '',
    designation: '',
    status: 'active',
    role_ids: [],
  });
  const [editAvatarFile, setEditAvatarFile] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
        sort_by: sortBy,
        sort_dir: sortDir,
      });
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      if (roleFilter) params.set('role_id', roleFilter);
      if (departmentFilter) params.set('department', departmentFilter);

      const [staffRes, rolesRes] = await Promise.all([
        apiRequest(`/admin/staff?${params.toString()}`),
        apiRequest('/admin/roles'),
      ]);
      setStaff(staffRes.data || []);
      setMeta(staffRes.meta || { page: 1, totalPages: 1, total: 0 });
      setDepartments(staffRes.meta?.departments || []);
      setRoles(rolesRes.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, roleFilter, departmentFilter, sortBy, sortDir]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openEditModal = (row) => {
    setEditTarget(row);
    setEditAvatarFile(null);
    setEditForm({
      full_name: row.profile?.full_name || '',
      phone: row.profile?.phone || '',
      department: row.department || '',
      designation: row.designation || '',
      status: row.status || 'active',
      role_ids: (row.roles || []).map((r) => r.id),
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setSavingEdit(true);
    try {
      await apiRequest(`/admin/staff/${editTarget.user_id}`, {
        method: 'PATCH',
        body: {
          ...editForm,
          phone: editForm.phone?.trim() || null,
        },
      });
      if (editAvatarFile) {
        const fd = new FormData();
        fd.append('image', editAvatarFile);
        await apiRequest(`/admin/staff/${editTarget.user_id}/avatar`, {
          method: 'POST',
          body: fd,
          isFormData: true,
        });
      }
      toast.success('Staff details updated successfully.');
      setEditTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleStatus = async (row) => {
    const nextStatus = row.status === 'active' ? 'inactive' : 'active';
    try {
      await apiRequest(`/admin/staff/${row.user_id}/status`, {
        method: 'PATCH',
        body: { status: nextStatus },
      });
      toast.success(
        nextStatus === 'active'
          ? 'Staff account activated successfully.'
          : 'Staff account deactivated successfully.'
      );
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/admin/staff/${deleteTarget.user_id}`, { method: 'DELETE' });
      toast.success('Staff account deactivated and archived safely.');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'staff_code',
      label: 'Staff ID',
      render: (r) => (
        <span className="font-mono text-xs text-text-muted">
          {r.staff_code || r.user_id?.slice(0, 8)}
        </span>
      ),
    },
    {
      key: 'avatar',
      label: 'Profile Image',
      render: (r) => (
        <StaffAvatar name={r.profile?.full_name || r.profile?.email} avatarUrl={r.profile?.avatar_url} size="sm" />
      ),
    },
    {
      key: 'full_name',
      label: 'Full Name',
      render: (r) => <span className="font-semibold text-text whitespace-nowrap">{r.profile?.full_name || 'Staff'}</span>,
    },
    {
      key: 'email',
      label: 'Email',
      render: (r) => <span className="text-xs text-text-muted">{r.profile?.email}</span>,
    },
    {
      key: 'phone',
      label: 'Phone Number',
      render: (r) => <span className="text-xs text-text-muted whitespace-nowrap">{r.profile?.phone || '—'}</span>,
    },
    {
      key: 'department',
      label: 'Department',
      render: (r) => <span className="text-xs font-medium text-text">{r.department}</span>,
    },
    {
      key: 'designation',
      label: 'Designation',
      render: (r) => <span className="text-xs text-text-muted">{r.designation}</span>,
    },
    {
      key: 'roles',
      label: 'Assigned Role',
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          {(r.roles || []).length ? (
            r.roles.map((rl) => (
              <span key={rl.id} className="px-2 py-0.5 rounded-full bg-page border border-border text-[11px] font-medium text-text">
                {rl.name}
              </span>
            ))
          ) : (
            <span className="text-xs text-text-muted">Unassigned</span>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Account Status',
      render: (r) => <StatusBadge status={r.deleted_at ? 'archived' : r.status} />,
    },
    {
      key: 'joined_at',
      label: 'Joining Date',
      render: (r) => <span className="text-xs text-text-muted whitespace-nowrap">{formatDateOnly(r.joined_at)}</span>,
    },
    {
      key: 'last_login_at',
      label: 'Last Login',
      render: (r) => <span className="text-xs text-text-muted whitespace-nowrap">{formatDateTime(r.last_login_at)}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1 whitespace-nowrap">
          <Link to={`/admin/staff/${r.user_id}`} title="View Details">
            <Button variant="ghost" size="sm" aria-label={`View details for ${r.profile?.full_name}`}>
              <Eye className="w-3.5 h-3.5" />
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => openEditModal(r)}
            title="Edit Staff"
            aria-label={`Edit ${r.profile?.full_name}`}
          >
            <Edit3 className="w-3.5 h-3.5" />
          </Button>
          <Link to={`/admin/staff/${r.user_id}#permissions`} title="Manage Permissions">
            <Button variant="ghost" size="sm" aria-label={`Manage permissions for ${r.profile?.full_name}`}>
              <KeyRound className="w-3.5 h-3.5" />
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleToggleStatus(r)}
            title={r.status === 'active' ? 'Deactivate Staff' : 'Activate Staff'}
            aria-label={r.status === 'active' ? `Deactivate ${r.profile?.full_name}` : `Activate ${r.profile?.full_name}`}
          >
            <Power className={`w-3.5 h-3.5 ${r.status === 'active' ? 'text-success' : 'text-text-muted'}`} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-error"
            onClick={() => setDeleteTarget(r)}
            title="Delete Staff"
            aria-label={`Delete ${r.profile?.full_name}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold text-text">All Staff</h1>
          <p className="text-sm text-text-muted mt-1">
            View, search, filter, activate/deactivate, assign roles, and manage granular permissions for bakery staff.
          </p>
        </div>
        <Link to="/admin/staff/new">
          <Button>
            <Plus className="w-4 h-4" /> + Add Staff
          </Button>
        </Link>
      </div>

      <div className="rounded-xl border border-border bg-surface-raised p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search by staff name, email, ID..."
          />
        </div>
        <FormSelect
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Roles</option>
          {roles.map((rl) => (
            <option key={rl.id} value={rl.id}>{rl.name}</option>
          ))}
        </FormSelect>
        <FormSelect
          aria-label="Filter by department"
          value={departmentFilter}
          onChange={(e) => {
            setDepartmentFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Departments</option>
          {departments.map((dept) => (
            <option key={dept} value={dept}>{dept}</option>
          ))}
        </FormSelect>
        <FormSelect
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="invited">Invited</option>
          <option value="inactive">Inactive</option>
          <option value="suspended">Suspended</option>
          <option value="archived">Archived</option>
        </FormSelect>
        <FormSelect
          aria-label="Sort staff records"
          value={`${sortBy}:${sortDir}`}
          onChange={(e) => {
            const [field, dir] = e.target.value.split(':');
            setSortBy(field);
            setSortDir(dir);
            setPage(1);
          }}
        >
          <option value="created_at:desc">Newest First</option>
          <option value="full_name:asc">Name (A → Z)</option>
          <option value="full_name:desc">Name (Z → A)</option>
          <option value="joined_at:desc">Joining Date (Latest)</option>
          <option value="joined_at:asc">Joining Date (Oldest)</option>
          <option value="last_login_at:desc">Recent Login</option>
          <option value="department:asc">Department (A → Z)</option>
        </FormSelect>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={staff}
            emptyState={
              <EmptyState
                title="No staff members found"
                description="Create a staff account or adjust your active filters."
                action={
                  <Link to="/admin/staff/new">
                    <Button size="sm"><Plus className="w-4 h-4" /> + Add Staff</Button>
                  </Link>
                }
              />
            }
          />
          <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />
        </>
      )}

      {/* Edit Staff Modal */}
      <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit Staff Information">
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="flex items-center gap-3 pb-2 border-b border-border/70">
            <StaffAvatar
              name={editForm.full_name}
              avatarUrl={editAvatarFile ? URL.createObjectURL(editAvatarFile) : editTarget?.profile?.avatar_url}
            />
            <label className="inline-flex items-center gap-2 rounded-full border border-border bg-page px-3.5 py-1.5 text-xs font-medium text-text hover:bg-surface cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Update Profile Image
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => setEditAvatarFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput
              label="Full Name"
              required
              value={editForm.full_name}
              onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
            />
            <FormInput
              label="Phone Number"
              value={editForm.phone}
              onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
            />
            <FormInput
              label="Department"
              required
              value={editForm.department}
              onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
            />
            <FormInput
              label="Designation"
              required
              value={editForm.designation}
              onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })}
            />
          </div>
          <FormSelect
            label="Account Status"
            value={editForm.status}
            onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
          >
            <option value="active">Active</option>
            <option value="invited">Invited</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </FormSelect>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-text mb-2">Assigned Roles</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {roles
                .filter((r) => !r.is_system && r.key !== 'super_admin' && r.is_active !== false)
                .map((r) => (
                <label key={r.id} className="flex items-center gap-2 text-xs rounded-lg border border-border p-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editForm.role_ids.includes(r.id)}
                    onChange={() =>
                      setEditForm((prev) => ({
                        ...prev,
                        role_ids: prev.role_ids.includes(r.id)
                          ? prev.role_ids.filter((x) => x !== r.id)
                          : [...prev.role_ids, r.id],
                      }))
                    }
                  />
                  <span>{r.name}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button variant="secondary" onClick={() => setEditTarget(null)}>Cancel</Button>
            <Button type="submit" loading={savingEdit}>Save Changes</Button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete Staff Account"
        confirmLabel="Confirm Delete"
        message={`Are you sure you want to delete this staff account? (${deleteTarget?.profile?.full_name || deleteTarget?.profile?.email || ''}) Access and permissions will be revoked while historical orders and audit records remain preserved.`}
      />
    </div>
  );
}

export function AdminStaffDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const [detail, setDetail] = useState(null);
  const [roles, setRoles] = useState([]);
  const [permissionsCatalog, setPermissionsCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    department: '',
    designation: '',
    status: 'active',
    role_ids: [],
  });
  const [overrideMap, setOverrideMap] = useState({});

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [detRes, rolesRes, permsRes] = await Promise.all([
        apiRequest(`/admin/staff/${id}`),
        apiRequest('/admin/roles'),
        apiRequest('/admin/permissions'),
      ]);
      const d = detRes.data;
      setDetail(d);
      setRoles(rolesRes.data || []);
      setPermissionsCatalog(permsRes.data || []);
      setForm({
        full_name: d.profile.full_name || '',
        phone: d.profile.phone || '',
        department: d.staff_profile.department || '',
        designation: d.staff_profile.designation || '',
        status: d.staff_profile.status || 'active',
        role_ids: (d.roles || []).map((r) => r.id),
      });
      const ov = {};
      for (const item of d.overrides || []) {
        ov[item.permission_id] = item.effect;
      }
      setOverrideMap(ov);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const groupedPermissions = useMemo(
    () => groupPermissionsByModule(permissionsCatalog),
    [permissionsCatalog]
  );

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      await apiRequest(`/admin/staff/${id}/avatar`, { method: 'POST', body: fd, isFormData: true });
      toast.success('Profile image updated.');
      loadDetail();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveStaff = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest(`/admin/staff/${id}`, { method: 'PATCH', body: form });
      toast.success('Staff details updated successfully.');
      loadDetail();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOverrides = async () => {
    setSaving(true);
    try {
      const overrides = permissionsCatalog.map((p) => ({
        permission_id: p.id,
        effect: overrideMap[p.id] || 'inherit',
      }));
      await apiRequest('/admin/permissions/assign', {
        method: 'POST',
        body: { user_id: id, overrides },
      });
      toast.success('Permissions updated successfully.');
      loadDetail();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState />;
  if (error || !detail) return <ErrorState message={error || 'Staff not found'} onRetry={loadDetail} />;

  const roleGrantedKeys = detail.role_permissions || [];
  const allowOverrides = (detail.overrides || []).filter((o) => o.effect === 'allow');
  const denyOverrides = (detail.overrides || []).filter((o) => o.effect === 'deny');
  const completedTasks = (detail.tasks || []).filter((t) => t.status === 'completed');

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link to="/admin/staff">
            <Button variant="secondary" size="sm"><ArrowLeft className="w-4 h-4" /> Back</Button>
          </Link>
          <StaffAvatar name={detail.profile.full_name} avatarUrl={detail.profile.avatar_url} size="lg" />
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-3xl font-display font-semibold text-text">{detail.profile.full_name}</h1>
              <StatusBadge status={detail.staff_profile.deleted_at ? 'archived' : detail.staff_profile.status} />
            </div>
            <p className="text-xs text-text-muted">
              {detail.staff_profile.staff_code ? `${detail.staff_profile.staff_code} · ` : ''}
              {detail.profile.email} · {detail.profile.phone || 'No phone'}
            </p>
            <p className="text-xs text-text-muted">
              Joined {formatDateOnly(detail.staff_profile.joined_at)} · Last login: {formatDateTime(detail.staff_profile.last_login_at)}
            </p>
          </div>
        </div>
        <label className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-raised px-4 py-2 text-xs font-medium text-text hover:bg-surface cursor-pointer">
          <Upload className="w-3.5 h-3.5" /> Update Photo
          <input type="file" accept="image/*" onChange={handleAvatarUpload} className="sr-only" />
        </label>
      </div>

      {/* Access Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-border bg-surface-raised p-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
            Assigned Role Permissions ({roleGrantedKeys.length})
          </p>
          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
            {roleGrantedKeys.length ? (
              roleGrantedKeys.map((k) => (
                <span key={k} className="px-2 py-0.5 rounded-full bg-page border border-border text-[11px]">
                  {k}
                </span>
              ))
            ) : (
              <span className="text-xs text-text-muted">None inherited from roles.</span>
            )}
          </div>
        </div>
        <div className="rounded-xl border border-success/30 bg-surface-raised p-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-success">
            Additional Individual Permissions ({allowOverrides.length})
          </p>
          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
            {allowOverrides.length ? (
              allowOverrides.map((o) => (
                <span key={o.permission_id} className="px-2 py-0.5 rounded-full bg-success/10 text-success text-[11px] font-medium">
                  + {o.key}
                </span>
              ))
            ) : (
              <span className="text-xs text-text-muted">No individual additions.</span>
            )}
          </div>
        </div>
        <div className="rounded-xl border border-error/30 bg-surface-raised p-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-error">
            Restricted Permissions ({denyOverrides.length})
          </p>
          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
            {denyOverrides.length ? (
              denyOverrides.map((o) => (
                <span key={o.permission_id} className="px-2 py-0.5 rounded-full bg-error/10 text-error text-[11px] font-medium">
                  ✕ {o.key}
                </span>
              ))
            ) : (
              <span className="text-xs text-text-muted">No explicit denials.</span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSaveStaff} className="lg:col-span-4 rounded-xl border border-border bg-surface-raised p-6 space-y-4 h-fit">
          <h2 className="text-xl font-display font-semibold text-text">Personal, Employment &amp; Roles</h2>
          <FormInput label="Full Name" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          <FormInput label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Department" required value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
            <FormInput label="Designation" required value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
          </div>
          <FormSelect label="Account Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="active">Active</option>
            <option value="invited">Invited</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended (Blocked)</option>
          </FormSelect>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-text mb-2">Assigned Roles</p>
            <div className="space-y-1.5">
              {roles
                .filter((r) => !r.is_system && r.key !== 'super_admin' && r.is_active !== false)
                .map((r) => (
                <label key={r.id} className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.role_ids.includes(r.id)}
                    onChange={() =>
                      setForm((prev) => ({
                        ...prev,
                        role_ids: prev.role_ids.includes(r.id)
                          ? prev.role_ids.filter((x) => x !== r.id)
                          : [...prev.role_ids, r.id],
                      }))
                    }
                  />
                  {r.name}
                </label>
              ))}
            </div>
          </div>
          <Button type="submit" loading={saving} className="w-full">Save Profile &amp; Roles</Button>
        </form>

        {/* Individual Permission Management Matrix */}
        <section id="permissions" className="lg:col-span-8 rounded-xl border border-border bg-surface-raised p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-display font-semibold text-text">Individual Permission Control</h2>
              <p className="text-xs text-text-muted">
                Default access is denied. Explicit <strong>Deny</strong> always overrides role grants &amp; individual allows.
              </p>
            </div>
            <Button size="sm" onClick={handleSaveOverrides} loading={saving}>Save Permissions</Button>
          </div>

          <div className="space-y-4 max-h-[38rem] overflow-y-auto pr-1">
            {groupedPermissions.map((group) => (
              <div key={group.moduleKey} className="rounded-xl border border-border bg-page p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-accent">{group.label}</p>
                {group.items.map((p) => {
                  const val = overrideMap[p.id] || 'inherit';
                  const isEffective = detail.effective_permissions.includes(p.key);
                  return (
                    <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 text-xs py-1.5 border-t border-border/50">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-text">{p.name}</span>
                        <span className="text-text-muted">({p.key})</span>
                        {isEffective && (
                          <span className="inline-flex items-center gap-0.5 text-success font-semibold">
                            <CheckCircle2 className="w-3 h-3" /> Active
                          </span>
                        )}
                      </div>
                      <div className="inline-flex rounded-lg border border-border bg-surface-raised p-0.5 gap-0.5" role="group" aria-label={`Permission state for ${p.name}`}>
                        {[
                          { key: 'inherit', label: 'Role' },
                          { key: 'allow', label: 'Allow' },
                          { key: 'deny', label: 'Deny' },
                        ].map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => setOverrideMap((prev) => ({ ...prev, [p.id]: opt.key }))}
                            className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                              val === opt.key
                                ? opt.key === 'deny'
                                  ? 'bg-error text-white'
                                  : opt.key === 'allow'
                                    ? 'bg-success text-white'
                                    : 'bg-primary text-footer-text'
                                : 'text-text-muted hover:text-text'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Orders Handled, Tasks Completed & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="rounded-xl border border-border bg-surface-raised p-5 space-y-3">
          <h2 className="text-xl font-display font-semibold text-text">
            Orders Handled ({detail.assignments?.length || 0})
          </h2>
          {!detail.assignments?.length ? (
            <p className="text-sm text-text-muted">No orders assigned yet.</p>
          ) : (
            <div className="divide-y divide-border/70 text-xs">
              {detail.assignments.map((a) => (
                <div key={a.id} className="py-2 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-text">{a.order?.order_number || 'Order'}</p>
                    <p className="text-text-muted capitalize">{a.assignment_type.replace(/_/g, ' ')}</p>
                  </div>
                  <StatusBadge status={a.order?.order_status || a.delivery_status} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-border bg-surface-raised p-5 space-y-3">
          <h2 className="text-xl font-display font-semibold text-text">
            Tasks ({completedTasks.length}/{detail.tasks?.length || 0} Completed)
          </h2>
          {!detail.tasks?.length ? (
            <p className="text-sm text-text-muted">No tasks assigned yet.</p>
          ) : (
            <div className="divide-y divide-border/70 text-xs">
              {detail.tasks.map((t) => (
                <div key={t.id} className="py-2 flex items-center justify-between gap-2">
                  <span className="font-medium text-text">{t.title}</span>
                  <StatusBadge status={t.status} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-border bg-surface-raised p-5 space-y-3">
          <h2 className="text-xl font-display font-semibold text-text">Recent Activity</h2>
          {!detail.activities?.length ? (
            <p className="text-sm text-text-muted">No staff activity recorded yet.</p>
          ) : (
            <div className="divide-y divide-border/70 text-xs">
              {detail.activities.map((a) => (
                <div key={a.id} className="py-2 flex justify-between gap-3">
                  <span className="capitalize font-medium">{a.action.replace(/_/g, ' ')} ({a.module})</span>
                  <span className="text-text-muted whitespace-nowrap">{formatDateTime(a.created_at)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export function AdminRolesPage() {
  const toast = useToast();
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', key: '', description: '', is_active: true, permission_ids: [] });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [membersRole, setMembersRole] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [rRes, pRes] = await Promise.all([apiRequest('/admin/roles'), apiRequest('/admin/permissions')]);
      setRoles(rRes.data || []);
      setPermissions(pRes.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const groupedPermissions = useMemo(
    () => groupPermissionsByModule(permissions),
    [permissions]
  );

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await apiRequest(`/admin/roles/${editing.id}`, { method: 'PATCH', body: form });
        toast.success('Role updated successfully.');
      } else {
        await apiRequest('/admin/roles', { method: 'POST', body: form });
        toast.success('Role created successfully.');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/admin/roles/${deleteTarget.id}`, { method: 'DELETE' });
      toast.success('Role deleted successfully.');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold text-text">Roles &amp; Permissions</h1>
          <p className="text-sm text-text-muted mt-1">Create custom bakery roles, assign module permissions, and inspect staff assigned to each role.</p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setForm({ name: '', key: '', description: '', is_active: true, permission_ids: [] });
            setModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" /> Create New Role
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {roles.map((r) => (
          <div key={r.id} className="rounded-xl border border-border bg-surface-raised p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-primary" />
                  <h2 className="text-xl font-display font-semibold text-text">{r.name}</h2>
                  {r.is_system && (
                    <span className="px-2 py-0.5 rounded-full bg-surface text-[10px] font-semibold uppercase text-text-muted">Protected</span>
                  )}
                </div>
                <p className="text-xs text-text-muted mt-0.5">{r.description}</p>
              </div>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="sm" onClick={() => setMembersRole(r)} title="View Assigned Staff">
                  <Users className="w-4 h-4 mr-1" /> {r.staff_count ?? r.assigned_staff?.length ?? 0}
                </Button>
                {!r.is_system && (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditing(r);
                        setForm({
                          name: r.name,
                          key: r.key,
                          description: r.description || '',
                          is_active: Boolean(r.is_active),
                          permission_ids: (r.role_permissions || []).map((rp) => rp.permission_id),
                        });
                        setModalOpen(true);
                      }}
                    >
                      <Edit3 className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(r)} className="text-error">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(r.role_permissions || []).map((rp) => (
                <span key={rp.permission_id} className="px-2.5 py-0.5 rounded-full bg-page border border-border text-[11px] text-text">
                  {rp.permission?.key}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Role' : 'Create New Role'} maxWidth="max-w-3xl">
        <form onSubmit={handleSave} className="space-y-4">
          <FormInput label="Role Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <FormTextarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-text mb-2">Role Permissions</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
              {groupedPermissions.map((group) => (
                <div key={group.moduleKey} className="rounded-xl border border-border bg-page p-3 space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-accent">{group.label}</p>
                  {group.items.map((p) => (
                    <label key={p.id} className="flex items-center gap-2 text-xs cursor-pointer py-0.5">
                      <input
                        type="checkbox"
                        checked={form.permission_ids.includes(p.id)}
                        onChange={() =>
                          setForm((prev) => ({
                            ...prev,
                            permission_ids: prev.permission_ids.includes(p.id)
                              ? prev.permission_ids.filter((x) => x !== p.id)
                              : [...prev.permission_ids, p.id],
                          }))
                        }
                      />
                      <span>{p.name}</span>
                    </label>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Role</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(membersRole)} onClose={() => setMembersRole(null)} title={`Staff Assigned to ${membersRole?.name || 'Role'}`}>
        {!(membersRole?.assigned_staff?.length) ? (
          <EmptyState title="No staff assigned to this role" description="Assign this role from All Staff or Add New Staff." />
        ) : (
          <div className="divide-y divide-border/70">
            {membersRole.assigned_staff.map((m) => (
              <div key={m.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <StaffAvatar name={m.full_name} avatarUrl={m.avatar_url} size="sm" />
                  <div>
                    <p className="text-sm font-semibold text-text">{m.full_name}</p>
                    <p className="text-xs text-text-muted">{m.email}</p>
                  </div>
                </div>
                <Link to={`/admin/staff/${m.id}`} onClick={() => setMembersRole(null)}>
                  <Button variant="secondary" size="sm">View</Button>
                </Link>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Role"
        confirmLabel="Delete"
        message={`Delete role "${deleteTarget?.name}"? Roles currently assigned to active staff cannot be deleted.`}
      />
    </div>
  );
}

export function AdminTasksPage() {
  const toast = useToast();
  const [tasks, setTasks] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', assigned_to: '', priority: 'medium', due_at: '' });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, sRes] = await Promise.all([apiRequest('/admin/tasks'), apiRequest('/admin/staff')]);
      setTasks(tRes.data || []);
      setStaff(sRes.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/admin/tasks', {
        method: 'POST',
        body: {
          ...form,
          description: form.description || null,
          due_at: form.due_at ? new Date(form.due_at).toISOString() : null,
        },
      });
      toast.success('Task assigned to staff member');
      setModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold text-text">Staff Task Management</h1>
          <p className="text-sm text-text-muted mt-1">Assign operational tasks and monitor completion.</p>
        </div>
        <Button onClick={() => { setForm({ title: '', description: '', assigned_to: staff[0]?.user_id || '', priority: 'medium', due_at: '' }); setModalOpen(true); }} disabled={!staff.length}>
          <Plus className="w-4 h-4" /> Assign Task
        </Button>
      </div>

      <DataTable
        columns={[
          { key: 'title', label: 'Task', render: (r) => <span className="font-semibold">{r.title}</span> },
          { key: 'assignee', label: 'Assigned To', render: (r) => r.assignee?.full_name || r.assignee?.email || '—' },
          { key: 'priority', label: 'Priority', render: (r) => <span className="uppercase text-xs font-semibold text-accent">{r.priority}</span> },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          { key: 'due_at', label: 'Due Date', render: (r) => formatDateOnly(r.due_at) },
        ]}
        rows={tasks}
        emptyState={<EmptyState title="No tasks assigned yet" />}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Assign Staff Task">
        <form onSubmit={handleCreate} className="space-y-4">
          <FormInput label="Task Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <FormSelect label="Assign To" required value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}>
            <option value="">Select staff member...</option>
            {staff.map((s) => (
              <option key={s.user_id} value={s.user_id}>{s.profile?.full_name} ({s.department})</option>
            ))}
          </FormSelect>
          <div className="grid grid-cols-2 gap-3">
            <FormSelect label="Priority" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </FormSelect>
            <FormInput label="Due Date & Time" type="datetime-local" value={form.due_at} onChange={(e) => setForm({ ...form, due_at: e.target.value })} />
          </div>
          <FormTextarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Assign Task</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function AdminStaffReportsPage() {
  const [period, setPeriod] = useState('weekly');
  const [report, setReport] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const [repRes, logRes] = await Promise.all([
        apiRequest(`/admin/staff/reports?period=${period}`),
        apiRequest('/admin/staff/activity?limit=25'),
      ]);
      setReport(repRes.data);
      setLogs(logRes.data || []);
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold text-text">Staff Performance &amp; Activity</h1>
          <p className="text-sm text-text-muted mt-1">
            Real operational metrics from database records (no fabricated scores).
          </p>
        </div>
        <div className="w-44">
          <FormSelect value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="daily">Daily (24h)</option>
            <option value="weekly">Weekly (7 days)</option>
            <option value="monthly">Monthly (30 days)</option>
          </FormSelect>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-2xl font-display font-semibold text-text">Staff-wise Summary</h2>
        <DataTable
          keyField="user_id"
          columns={[
            { key: 'full_name', label: 'Staff Member' },
            { key: 'department', label: 'Department' },
            { key: 'tasks', label: 'Tasks (Done / Pending / Overdue)', render: (r) => `${r.tasks_completed} / ${r.tasks_pending} / ${r.tasks_overdue}` },
            { key: 'orders_handled', label: 'Orders Handled' },
            { key: 'deliveries_completed', label: 'Deliveries Done' },
            { key: 'inventory_adjustments', label: 'Stock Adjustments' },
          ]}
          rows={report?.staff_summary || []}
          emptyState={<EmptyState title="No staff metrics yet" />}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-display font-semibold text-text">Department Summary</h2>
        <DataTable
          keyField="department"
          columns={[
            { key: 'department', label: 'Department' },
            { key: 'staff_count', label: 'Staff Count' },
            { key: 'tasks_completed', label: 'Tasks Completed' },
            { key: 'orders_handled', label: 'Orders Handled' },
            { key: 'deliveries_completed', label: 'Deliveries Completed' },
          ]}
          rows={report?.department_summary || []}
          emptyState={<EmptyState title="No department data yet" />}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-display font-semibold text-text">Immutable Staff Activity Logs</h2>
        <DataTable
          columns={[
            { key: 'staff', label: 'Staff', render: (r) => r.staff?.full_name || r.staff?.email || 'Staff' },
            { key: 'action', label: 'Action', render: (r) => <span className="capitalize font-medium">{r.action.replace(/_/g, ' ')}</span> },
            { key: 'module', label: 'Module', render: (r) => <span className="capitalize">{r.module}</span> },
            { key: 'created_at', label: 'Timestamp', render: (r) => formatDateTime(r.created_at) },
          ]}
          rows={logs}
          emptyState={<EmptyState title="No staff activity logged yet" />}
        />
      </section>
    </div>
  );
}
