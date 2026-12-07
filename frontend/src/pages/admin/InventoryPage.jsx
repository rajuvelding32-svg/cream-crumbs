import { ArrowUpDown, History } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DataTable, Modal } from '../../components/common/DataTable.jsx';
import {
  Button,
  EmptyState,
  ErrorState,
  FormInput,
  FormSelect,
  LoadingState,
  SearchBar,
  StatusBadge,
} from '../../components/common/UiComponents.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest, formatDateTime } from '../../services/api.js';

export function InventoryPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustForm, setAdjustForm] = useState({
    movement_type: 'restock',
    quantity_change: '',
    reason: '',
  });
  const [saving, setSaving] = useState(false);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (lowStockOnly) params.set('lowStockOnly', 'true');

      const [invRes, movRes] = await Promise.all([
        apiRequest(`/admin/inventory?${params.toString()}`),
        apiRequest('/admin/inventory/movements?limit=15'),
      ]);
      setItems(invRes.data || []);
      setMovements(movRes.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, lowStockOnly]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const handleToggleTracking = async (row) => {
    try {
      await apiRequest(`/admin/inventory/${row.id}`, {
        method: 'PATCH',
        body: { track_inventory: !row.track_inventory },
      });
      toast.success('Inventory tracking updated');
      loadInventory();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setSaving(true);
    try {
      await apiRequest(`/admin/inventory/${adjustTarget.id}/adjust`, {
        method: 'POST',
        body: {
          movement_type: adjustForm.movement_type,
          quantity_change: Number(adjustForm.quantity_change),
          reason: adjustForm.reason,
        },
      });
      toast.success('Stock adjusted and movement logged');
      setAdjustTarget(null);
      setAdjustForm({ movement_type: 'restock', quantity_change: '', reason: '' });
      loadInventory();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'product',
      label: 'Product / Variant',
      render: (r) => (
        <div>
          <p className="font-semibold text-text">{r.product?.name || '—'}</p>
          <p className="text-xs text-text-muted">
            {r.variant?.variant_name ? `Variant: ${r.variant.variant_name}` : 'Base Product'}
          </p>
        </div>
      ),
    },
    {
      key: 'stock',
      label: 'Current Stock',
      render: (r) => {
        const isLow = r.track_inventory && Number(r.stock_quantity) <= Number(r.low_stock_threshold);
        return (
          <div className="flex items-center gap-2">
            <span className={`font-semibold ${isLow ? 'text-error' : 'text-text'}`}>
              {r.stock_quantity} {r.unit}
            </span>
            {Number(r.stock_quantity) <= 0 && r.track_inventory && (
              <StatusBadge status="cancelled" />
            )}
          </div>
        );
      },
    },
    {
      key: 'threshold',
      label: 'Low-Stock Threshold',
      render: (r) => `${r.low_stock_threshold} ${r.unit}`,
    },
    {
      key: 'tracking',
      label: 'Tracking',
      render: (r) => (
        <button
          type="button"
          onClick={() => handleToggleTracking(r)}
          className="text-xs font-semibold underline text-primary cursor-pointer"
        >
          {r.track_inventory ? 'Tracked (Disable)' : 'Untracked (Enable)'}
        </button>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setAdjustTarget(r);
            setAdjustForm({ movement_type: 'restock', quantity_change: '', reason: '' });
          }}
        >
          <ArrowUpDown className="w-3.5 h-3.5" />
          Adjust Stock
        </Button>
      ),
    },
  ];

  const movementColumns = [
    {
      key: 'product',
      label: 'Item',
      render: (m) =>
        `${m.product?.name || '—'}${m.variant?.variant_name ? ` (${m.variant.variant_name})` : ''}`,
    },
    {
      key: 'movement_type',
      label: 'Type',
      render: (m) => <StatusBadge status={m.movement_type} />,
    },
    {
      key: 'change',
      label: 'Change',
      render: (m) => (
        <span className={Number(m.quantity_change) >= 0 ? 'text-success font-semibold' : 'text-error font-semibold'}>
          {Number(m.quantity_change) >= 0 ? `+${m.quantity_change}` : m.quantity_change}
        </span>
      ),
    },
    {
      key: 'balance',
      label: 'New Qty',
      render: (m) => `${m.previous_quantity} → ${m.new_quantity}`,
    },
    { key: 'reason', label: 'Reason' },
    {
      key: 'created_at',
      label: 'When',
      render: (m) => formatDateTime(m.created_at),
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-display font-semibold text-text">Inventory &amp; Stock</h1>
        <p className="text-sm text-text-muted mt-1">
          Track finished bakery stock levels, low-stock thresholds, and movement history.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-surface-raised p-4 flex flex-col sm:flex-row sm:items-center gap-4">
        <SearchBar value={search} onChange={setSearch} placeholder="Search product or SKU..." />
        <label className="inline-flex items-center gap-2 text-sm text-text cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => setLowStockOnly(e.target.checked)}
          />
          Low stock only
        </label>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadInventory} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={items}
            emptyState={
              <EmptyState
                title="No inventory records yet"
                description="Inventory rows are created automatically when you add products or variants."
              />
            }
          />

          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-primary" />
              <h2 className="text-2xl font-display font-semibold text-text">
                Recent Stock Movements
              </h2>
            </div>
            <DataTable
              columns={movementColumns}
              rows={movements}
              emptyState={
                <EmptyState
                  title="No stock movements recorded"
                  description="Adjusting stock will record a complete audit trail here."
                />
              }
            />
          </section>
        </>
      )}

      <Modal
        open={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title="Adjust Stock Level"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAdjustSubmit} className="space-y-4">
          <div className="rounded-lg bg-surface p-3 text-sm">
            <p className="font-semibold text-text">{adjustTarget?.product?.name}</p>
            <p className="text-xs text-text-muted">
              Current Stock: {adjustTarget?.stock_quantity} {adjustTarget?.unit}
            </p>
          </div>
          <FormSelect
            label="Movement Type"
            value={adjustForm.movement_type}
            onChange={(e) => setAdjustForm({ ...adjustForm, movement_type: e.target.value })}
          >
            <option value="restock">Restock (+)</option>
            <option value="adjustment">Manual Adjustment (+/-)</option>
            <option value="damage">Damage / Spoilage (-)</option>
            <option value="return">Customer Return (+)</option>
          </FormSelect>
          <FormInput
            label={`Quantity Change (${adjustTarget?.unit || 'pcs'})`}
            type="number"
            step="0.001"
            required
            placeholder="Use negative e.g. -2 to deduct"
            value={adjustForm.quantity_change}
            onChange={(e) => setAdjustForm({ ...adjustForm, quantity_change: e.target.value })}
          />
          <FormInput
            label="Adjustment Reason"
            required
            placeholder="e.g., Morning batch baked"
            value={adjustForm.reason}
            onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
          />
          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button variant="secondary" onClick={() => setAdjustTarget(null)}>Cancel</Button>
            <Button type="submit" loading={saving}>Apply Adjustment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
