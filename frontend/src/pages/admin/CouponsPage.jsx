import { Edit3, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ConfirmationDialog, DataTable, Modal } from '../../components/common/DataTable.jsx';
import {
  Button,
  EmptyState,
  ErrorState,
  FormInput,
  FormSelect,
  FormTextarea,
  LoadingState,
  StatusBadge,
} from '../../components/common/UiComponents.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest, formatCurrency, formatDateOnly } from '../../services/api.js';

const EMPTY_COUPON = {
  code: '',
  offer_name: '',
  description: '',
  discount_type: 'percentage',
  discount_value: '',
  min_order_amount: '0',
  max_discount_amount: '',
  starts_at: '',
  ends_at: '',
  usage_limit: '',
  per_customer_limit: '',
  is_festival_offer: false,
  is_active: true,
};

export function CouponsPage() {
  const toast = useToast();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_COUPON);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/admin/coupons');
      setCoupons(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  const openEdit = (c) => {
    setEditing(c);
    setForm({
      code: c.code,
      offer_name: c.offer_name,
      description: c.description || '',
      discount_type: c.discount_type,
      discount_value: String(c.discount_value),
      min_order_amount: String(c.min_order_amount ?? 0),
      max_discount_amount: c.max_discount_amount ? String(c.max_discount_amount) : '',
      starts_at: c.starts_at ? c.starts_at.slice(0, 16) : '',
      ends_at: c.ends_at ? c.ends_at.slice(0, 16) : '',
      usage_limit: c.usage_limit ? String(c.usage_limit) : '',
      per_customer_limit: c.per_customer_limit ? String(c.per_customer_limit) : '',
      is_festival_offer: Boolean(c.is_festival_offer),
      is_active: Boolean(c.is_active),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        code: form.code,
        offer_name: form.offer_name,
        description: form.description || null,
        discount_type: form.discount_type,
        discount_value: Number(form.discount_value),
        min_order_amount: Number(form.min_order_amount || 0),
        max_discount_amount: form.max_discount_amount ? Number(form.max_discount_amount) : null,
        starts_at: form.starts_at ? new Date(form.starts_at).toISOString() : null,
        ends_at: form.ends_at ? new Date(form.ends_at).toISOString() : null,
        usage_limit: form.usage_limit ? Number(form.usage_limit) : null,
        per_customer_limit: form.per_customer_limit ? Number(form.per_customer_limit) : null,
        is_festival_offer: form.is_festival_offer,
        is_active: form.is_active,
      };
      if (editing) {
        await apiRequest(`/admin/coupons/${editing.id}`, { method: 'PUT', body: payload });
        toast.success('Coupon updated');
      } else {
        await apiRequest('/admin/coupons', { method: 'POST', body: payload });
        toast.success('Coupon created');
      }
      setModalOpen(false);
      loadCoupons();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/admin/coupons/${deleteTarget.id}`, { method: 'DELETE' });
      toast.success('Coupon removed or deactivated');
      setDeleteTarget(null);
      loadCoupons();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const columns = [
    {
      key: 'code',
      label: 'Code & Offer',
      render: (r) => (
        <div>
          <p className="font-semibold text-text tracking-wide">{r.code}</p>
          <p className="text-xs text-text-muted">
            {r.offer_name} {r.is_festival_offer ? '· Festival Offer' : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'discount',
      label: 'Discount',
      render: (r) =>
        r.discount_type === 'percentage'
          ? `${r.discount_value}%${r.max_discount_amount ? ` (max ${formatCurrency(r.max_discount_amount)})` : ''}`
          : formatCurrency(r.discount_value),
    },
    {
      key: 'min_order',
      label: 'Min Order',
      render: (r) => formatCurrency(r.min_order_amount),
    },
    {
      key: 'validity',
      label: 'Validity',
      render: (r) => (
        <span className="text-xs text-text-muted">
          {r.starts_at ? formatDateOnly(r.starts_at) : 'Anytime'} →{' '}
          {r.ends_at ? formatDateOnly(r.ends_at) : 'No expiry'}
        </span>
      ),
    },
    {
      key: 'usage',
      label: 'Usage',
      render: (r) => `${r.times_used} / ${r.usage_limit ?? '∞'}`,
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusBadge status={r.is_active ? 'active' : 'inactive'} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => openEdit(r)}>
            <Edit3 className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(r)} className="text-error">
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold text-text">
            Coupons &amp; Festival Offers
          </h1>
          <p className="text-sm text-text-muted mt-1">
            Create discount codes and seasonal bakery promotions.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setForm(EMPTY_COUPON);
            setModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          Create Coupon
        </Button>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadCoupons} />
      ) : (
        <DataTable
          columns={columns}
          rows={coupons}
          emptyState={
            <EmptyState
              title="No coupons created yet"
              description="Add a discount coupon or festival promotion when ready."
            />
          }
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Coupon' : 'Create Coupon'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              label="Coupon Code"
              required
              placeholder="e.g., FESTIVE15"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            />
            <FormInput
              label="Offer Name"
              required
              placeholder="e.g., Diwali Celebration Offer"
              value={form.offer_name}
              onChange={(e) => setForm({ ...form, offer_name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormSelect
              label="Discount Type"
              value={form.discount_type}
              onChange={(e) => setForm({ ...form, discount_type: e.target.value })}
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed Amount (₹)</option>
            </FormSelect>
            <FormInput
              label="Discount Value"
              type="number"
              step="0.01"
              min="0.01"
              required
              value={form.discount_value}
              onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              label="Minimum Order Amount (₹)"
              type="number"
              step="0.01"
              min="0"
              value={form.min_order_amount}
              onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })}
            />
            <FormInput
              label="Max Discount Cap (₹, Optional)"
              type="number"
              step="0.01"
              min="0"
              value={form.max_discount_amount}
              onChange={(e) => setForm({ ...form, max_discount_amount: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              label="Start Date & Time"
              type="datetime-local"
              value={form.starts_at}
              onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
            />
            <FormInput
              label="End Date & Time"
              type="datetime-local"
              value={form.ends_at}
              onChange={(e) => setForm({ ...form, ends_at: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              label="Total Usage Limit (Optional)"
              type="number"
              min="1"
              value={form.usage_limit}
              onChange={(e) => setForm({ ...form, usage_limit: e.target.value })}
            />
            <FormInput
              label="Per Customer Limit (Optional)"
              type="number"
              min="1"
              value={form.per_customer_limit}
              onChange={(e) => setForm({ ...form, per_customer_limit: e.target.value })}
            />
          </div>
          <FormTextarea
            label="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="flex gap-6">
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_festival_offer}
                onChange={(e) => setForm({ ...form, is_festival_offer: e.target.checked })}
              />
              Mark as Festival Offer
            </label>
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              />
              Active
            </label>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Coupon</Button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Coupon"
        confirmLabel="Delete"
        message={`Delete coupon "${deleteTarget?.code}"? Redeemed coupons will be deactivated instead to keep order records accurate.`}
      />
    </div>
  );
}
