import { Edit3, Eye, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ConfirmationDialog, DataTable, Modal } from '../../components/common/DataTable.jsx';
import {
  Button,
  EmptyState,
  ErrorState,
  FormInput,
  FormSelect,
  LoadingState,
  Pagination,
  SearchBar,
  StatusBadge,
} from '../../components/common/UiComponents.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest, formatCurrency, formatDateTime } from '../../services/api.js';

const EMPTY_TAX = {
  name: '',
  tax_mode: 'exclusive',
  gstin: '',
  legal_business_name: '',
  business_state: '',
  hsn_sac_code: '',
  cgst_rate: '0',
  sgst_rate: '0',
  igst_rate: '0',
  is_default: false,
  is_active: true,
};

export function TaxesPage() {
  const toast = useToast();
  const [configs, setConfigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_TAX);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadTaxes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/admin/taxes');
      setConfigs(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTaxes();
  }, [loadTaxes]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        gstin: form.gstin || null,
        legal_business_name: form.legal_business_name || null,
        business_state: form.business_state || null,
        hsn_sac_code: form.hsn_sac_code || null,
        cgst_rate: Number(form.cgst_rate || 0),
        sgst_rate: Number(form.sgst_rate || 0),
        igst_rate: Number(form.igst_rate || 0),
      };
      if (editing) {
        await apiRequest(`/admin/taxes/${editing.id}`, { method: 'PUT', body: payload });
        toast.success('GST configuration updated');
      } else {
        await apiRequest('/admin/taxes', { method: 'POST', body: payload });
        toast.success('GST configuration created');
      }
      setModalOpen(false);
      loadTaxes();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/admin/taxes/${deleteTarget.id}`, { method: 'DELETE' });
      toast.success('Tax configuration deleted');
      setDeleteTarget(null);
      loadTaxes();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Tax Profile',
      render: (r) => (
        <div>
          <p className="font-semibold text-text">
            {r.name} {r.is_default ? '(Default)' : ''}
          </p>
          <p className="text-xs text-text-muted">
            GSTIN: {r.gstin || 'Not yet entered'} · HSN/SAC: {r.hsn_sac_code || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'tax_mode',
      label: 'Mode',
      render: (r) => <span className="capitalize">{r.tax_mode}</span>,
    },
    {
      key: 'rates',
      label: 'CGST / SGST / IGST',
      render: (r) => `${r.cgst_rate}% / ${r.sgst_rate}% / ${r.igst_rate}%`,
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
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setEditing(r);
              setForm({
                name: r.name,
                tax_mode: r.tax_mode,
                gstin: r.gstin || '',
                legal_business_name: r.legal_business_name || '',
                business_state: r.business_state || '',
                hsn_sac_code: r.hsn_sac_code || '',
                cgst_rate: String(r.cgst_rate),
                sgst_rate: String(r.sgst_rate),
                igst_rate: String(r.igst_rate),
                is_default: Boolean(r.is_default),
                is_active: Boolean(r.is_active),
              });
              setModalOpen(true);
            }}
          >
            <Edit3 className="w-4 h-4" />
          </Button>
          {!r.is_default && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDeleteTarget(r)}
              className="text-error"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold text-text">GST &amp; Tax Configuration</h1>
          <p className="text-sm text-text-muted mt-1">
            Enter your verified GSTIN, HSN/SAC codes, and CGST/SGST/IGST rates once finalized.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setForm(EMPTY_TAX);
            setModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          Add Tax Class
        </Button>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadTaxes} />
      ) : (
        <DataTable columns={columns} rows={configs} emptyState={<EmptyState title="No tax profiles" />} />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit GST Configuration' : 'Add GST Configuration'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormInput
            label="Configuration Name"
            required
            placeholder="e.g., Bakery Standard GST"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormSelect
              label="Tax Pricing Mode"
              value={form.tax_mode}
              onChange={(e) => setForm({ ...form, tax_mode: e.target.value })}
            >
              <option value="exclusive">Tax Exclusive (Added at checkout)</option>
              <option value="inclusive">Tax Inclusive (Included in price)</option>
            </FormSelect>
            <FormInput
              label="GSTIN (Optional until finalized)"
              value={form.gstin}
              onChange={(e) => setForm({ ...form, gstin: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormInput
              label="Legal Business Name"
              value={form.legal_business_name}
              onChange={(e) => setForm({ ...form, legal_business_name: e.target.value })}
            />
            <FormInput
              label="Business State"
              value={form.business_state}
              onChange={(e) => setForm({ ...form, business_state: e.target.value })}
            />
            <FormInput
              label="HSN / SAC Code"
              value={form.hsn_sac_code}
              onChange={(e) => setForm({ ...form, hsn_sac_code: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <FormInput
              label="CGST (%)"
              type="number"
              step="0.01"
              min="0"
              max="100"
              value={form.cgst_rate}
              onChange={(e) => setForm({ ...form, cgst_rate: e.target.value })}
            />
            <FormInput
              label="SGST (%)"
              type="number"
              step="0.01"
              min="0"
              max="100"
              value={form.sgst_rate}
              onChange={(e) => setForm({ ...form, sgst_rate: e.target.value })}
            />
            <FormInput
              label="IGST (%)"
              type="number"
              step="0.01"
              min="0"
              max="100"
              value={form.igst_rate}
              onChange={(e) => setForm({ ...form, igst_rate: e.target.value })}
            />
          </div>
          <div className="flex gap-6">
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_default}
                onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
              />
              Set as store default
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
            <Button type="submit" loading={saving}>Save Configuration</Button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Tax Profile"
        confirmLabel="Delete"
        message={`Delete "${deleteTarget?.name}"? Historical invoices will retain their own tax snapshots.`}
      />
    </div>
  );
}

export function InvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search.trim()) params.set('search', search.trim());
      const res = await apiRequest(`/admin/invoices?${params.toString()}`);
      setInvoices(res.data || []);
      setMeta(res.meta || { page: 1, totalPages: 1 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  const openInvoice = async (id) => {
    try {
      const res = await apiRequest(`/admin/invoices/${id}`);
      setSelected(res.data);
    } catch {
      setSelected(null);
    }
  };

  const columns = [
    { key: 'invoice_number', label: 'Invoice #' },
    {
      key: 'order',
      label: 'Order #',
      render: (r) => r.order?.order_number || '—',
    },
    { key: 'customer_name_snapshot', label: 'Customer' },
    {
      key: 'tax_total',
      label: 'GST Total',
      render: (r) => formatCurrency(r.tax_total),
    },
    {
      key: 'grand_total',
      label: 'Grand Total',
      render: (r) => <span className="font-semibold">{formatCurrency(r.grand_total)}</span>,
    },
    {
      key: 'issued_at',
      label: 'Issued At',
      render: (r) => formatDateTime(r.issued_at),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <Button variant="secondary" size="sm" onClick={() => openInvoice(r.id)}>
          <Eye className="w-3.5 h-3.5" />
          View Snapshot
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-semibold text-text">GST Invoices</h1>
        <p className="text-sm text-text-muted mt-1">
          Immutable historical GST invoice snapshots preserved independently from catalog edits.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-surface-raised p-4">
        <SearchBar
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search invoice number or customer..."
        />
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadInvoices} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={invoices}
            emptyState={
              <EmptyState
                title="No GST invoices generated yet"
                description="Invoices generated from completed orders will appear here with locked tax breakdowns."
              />
            }
          />
          <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />
        </>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Invoice ${selected?.invoice_number || ''}`}
        maxWidth="max-w-2xl"
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-page border border-border p-4">
              <div>
                <p className="text-xs font-semibold uppercase text-text-muted">Seller Snapshot</p>
                <p className="font-semibold">{selected.business_name_snapshot}</p>
                <p className="text-xs text-text-muted">GSTIN: {selected.business_gstin_snapshot || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-text-muted">Customer Snapshot</p>
                <p className="font-semibold">{selected.customer_name_snapshot}</p>
                <p className="text-xs text-text-muted">Order: {selected.order?.order_number || '—'}</p>
              </div>
            </div>
            <div className="divide-y divide-border border border-border rounded-xl">
              {(selected.items || []).map((item) => (
                <div key={item.id} className="p-3 flex justify-between gap-3">
                  <div>
                    <p className="font-medium">{item.description_snapshot}</p>
                    <p className="text-xs text-text-muted">
                      Qty {item.quantity} × {formatCurrency(item.unit_price)} · CGST {item.cgst_rate}% / SGST {item.sgst_rate}%
                    </p>
                  </div>
                  <span className="font-semibold">{formatCurrency(item.line_total)}</span>
                </div>
              ))}
            </div>
            <div className="text-right space-y-1">
              <p className="text-text-muted">CGST: {formatCurrency(selected.cgst_amount)} · SGST: {formatCurrency(selected.sgst_amount)} · IGST: {formatCurrency(selected.igst_amount)}</p>
              <p className="text-lg font-display font-semibold">Grand Total: {formatCurrency(selected.grand_total)}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
