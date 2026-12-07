import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Button, FormInput, StatusBadge } from '../../components/common/UiComponents.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest, formatDateOnly, formatDateTime } from '../../services/api.js';

export function StaffProfilePage() {
  const { user, permissions, refreshProfile } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
  });
  const [saving, setSaving] = useState(false);

  const sp = user?.staff_profile || {};
  const roles = user?.staff_roles || [];

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/staff/profile', { method: 'PUT', body: form });
      await refreshProfile();
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-display font-semibold text-text">My Staff Profile</h1>
        <p className="text-sm text-text-muted mt-1">
          Update your personal contact details. Role, status, and permissions are managed by the administrator.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form onSubmit={handleSave} className="rounded-xl border border-border bg-surface-raised p-6 space-y-4">
          <h2 className="text-xl font-display font-semibold text-text">Personal Details</h2>
          <FormInput label="Email" value={user?.email || ''} disabled />
          <FormInput
            label="Full Name"
            required
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          />
          <FormInput
            label="Phone Number"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
          <Button type="submit" loading={saving}>Save Changes</Button>
        </form>

        <div className="rounded-xl border border-border bg-surface-raised p-6 space-y-3 text-sm">
          <h2 className="text-xl font-display font-semibold text-text">Employment &amp; Access</h2>
          <div className="flex items-center justify-between">
            <span className="text-text-muted">Account Status</span>
            <StatusBadge status={sp.status || 'active'} />
          </div>
          <div className="flex justify-between">
            <span className="text-text-muted">Department</span>
            <span className="font-medium">{sp.department || '—'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-muted">Designation</span>
            <span className="font-medium">{sp.designation || '—'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-muted">Assigned Role(s)</span>
            <span className="font-medium">{roles.map((r) => r.name).join(', ') || 'None'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-muted">Joined Date</span>
            <span>{formatDateOnly(sp.joined_at)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-muted">Last Login</span>
            <span>{formatDateTime(sp.last_login_at)}</span>
          </div>
        </div>
      </div>

      <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-primary" />
          <h2 className="text-xl font-display font-semibold text-text">Resolved Active Permissions</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {permissions.length === 0 ? (
            <span className="text-sm text-text-muted">No permissions assigned.</span>
          ) : (
            permissions.map((key) => (
              <span key={key} className="px-3 py-1 rounded-full border border-border bg-page text-xs font-medium text-text">
                {key}
              </span>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
