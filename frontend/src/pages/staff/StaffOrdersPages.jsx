import { ArrowLeft, Eye } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DataTable } from '../../components/common/DataTable.jsx';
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
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest, formatDateOnly, formatDateTime } from '../../services/api.js';

const TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'ready_for_pickup', 'out_for_delivery', 'cancelled'],
  preparing: ['ready_for_pickup', 'out_for_delivery', 'cancelled'],
  ready_for_pickup: ['delivered', 'cancelled'],
  out_for_delivery: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

export function StaffOrdersListPage() {
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search.trim()) params.set('search', search.trim());
      if (status) params.set('order_status', status);
      const res = await apiRequest(`/staff/orders?${params.toString()}`);
      setOrders(res.data || []);
      setMeta(res.meta || { page: 1, totalPages: 1 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const columns = [
    { key: 'order_number', label: 'Order #', render: (r) => <span className="font-semibold">{r.order_number}</span> },
    { key: 'customer_name_snapshot', label: 'Customer' },
    {
      key: 'type',
      label: 'Type / Fulfilment',
      render: (r) => (
        <span className="capitalize text-xs">
          {r.order_type.replace('_', ' ')} · {r.fulfilment_method.replace('_', ' ')}
        </span>
      ),
    },
    { key: 'scheduled_date', label: 'Scheduled', render: (r) => formatDateOnly(r.scheduled_date) },
    { key: 'order_status', label: 'Status', render: (r) => <StatusBadge status={r.order_status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <Link to={`/staff/orders/${r.id}`}>
          <Button variant="secondary" size="sm">
            <Eye className="w-3.5 h-3.5" />
            Open
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-semibold text-text">Orders Workspace</h1>
        <p className="text-sm text-text-muted mt-1">
          View and update preparation/fulfilment status on authorized orders.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-surface-raised p-4 flex flex-col sm:flex-row gap-3">
        <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search order # or customer..." />
        <div className="w-full sm:w-48">
          <FormSelect value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="preparing">Preparing</option>
            <option value="ready_for_pickup">Ready for Pickup</option>
            <option value="out_for_delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
          </FormSelect>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadOrders} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={orders}
            emptyState={<EmptyState title="No orders available" description="Assigned or permitted orders will appear here." />}
          />
          <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}

export function StaffOrderDetailPage() {
  const { id } = useParams();
  const { hasAnyPermission, hasPermission } = useAuth();
  const toast = useToast();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [nextStatus, setNextStatus] = useState('');
  const [note, setNote] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(`/staff/orders/${id}`);
      setOrder(res.data);
      setInternalNotes(res.data.admin_notes || '');
      const allowed = (TRANSITIONS[res.data.order_status] || []).filter((s) =>
        s === 'cancelled' ? hasPermission('orders.cancel') : true
      );
      setNextStatus(allowed[0] || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, hasPermission]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!nextStatus) return;
    setSaving(true);
    try {
      await apiRequest(`/staff/orders/${id}/status`, {
        method: 'PATCH',
        body: { order_status: nextStatus, note: note || undefined },
      });
      toast.success('Order status updated');
      setNote('');
      loadOrder();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNotes = async () => {
    try {
      await apiRequest(`/staff/orders/${id}/notes`, {
        method: 'PATCH',
        body: { admin_notes: internalNotes },
      });
      toast.success('Internal notes saved');
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <LoadingState />;
  if (error || !order) return <ErrorState message={error || 'Order not found'} onRetry={loadOrder} />;

  const canUpdateStatus = hasAnyPermission('orders.update_status', 'orders.confirm', 'orders.cancel');
  const allowedNext = (TRANSITIONS[order.order_status] || []).filter((s) =>
    s === 'cancelled' ? hasPermission('orders.cancel') : true
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/staff/orders">
          <Button variant="secondary" size="sm">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
        </Link>
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl font-display font-semibold text-text">{order.order_number}</h1>
            <StatusBadge status={order.order_status} />
          </div>
          <p className="text-xs text-text-muted mt-0.5">
            {order.customer_name_snapshot} · Scheduled {formatDateOnly(order.scheduled_date)} {order.scheduled_time_slot || ''}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-3">
            <h2 className="text-xl font-display font-semibold text-text">Preparation Items</h2>
            {(order.items || []).map((item) => (
              <div key={item.id} className="py-2.5 border-b border-border/70 text-sm flex justify-between">
                <div>
                  <p className="font-semibold text-text">{item.product_name_snapshot}</p>
                  {item.variant_label_snapshot && (
                    <p className="text-xs text-text-muted">{item.variant_label_snapshot}</p>
                  )}
                </div>
                <span className="font-semibold">Qty: {item.quantity}</span>
              </div>
            ))}
            {order.customer_notes && (
              <p className="text-xs text-text-muted pt-2">
                <strong>Customer Notes:</strong> {order.customer_notes}
              </p>
            )}
          </section>

          {((order.customizations || []).length > 0 || (order.reference_images || []).length > 0) && (
            <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-4">
              <h2 className="text-xl font-display font-semibold text-text">Customisation Requirements</h2>
              {(order.customizations || []).map((c) => (
                <div key={c.id} className="rounded-lg bg-page border border-border p-4 text-sm space-y-1">
                  <p><strong>Flavour:</strong> {c.flavour} · <strong>Size:</strong> {c.size_label}</p>
                  <p><strong>Design:</strong> {c.design_theme}</p>
                  <p><strong>Message:</strong> {c.personalised_message || '—'}</p>
                  {c.extra_notes && <p><strong>Notes:</strong> {c.extra_notes}</p>}
                </div>
              ))}
              {(order.reference_images || []).length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {order.reference_images.map((img) => (
                    <a key={img.id} href={img.signed_url || '#'} target="_blank" rel="noreferrer" className="block rounded-lg border border-border overflow-hidden">
                      {img.signed_url && <img src={img.signed_url} alt="Reference cake" className="w-full h-36 object-cover" />}
                    </a>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>

        <div className="space-y-6">
          {canUpdateStatus && (
            <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-4">
              <h2 className="text-xl font-display font-semibold text-text">Update Status</h2>
              {allowedNext.length === 0 ? (
                <p className="text-xs text-text-muted">No further status transitions permitted.</p>
              ) : (
                <form onSubmit={handleUpdateStatus} className="space-y-3">
                  <FormSelect label="Next Status" value={nextStatus} onChange={(e) => setNextStatus(e.target.value)}>
                    {allowedNext.map((s) => (
                      <option key={s} value={s}>{s.replace(/_/g, ' ').toUpperCase()}</option>
                    ))}
                  </FormSelect>
                  <FormInput label="Preparation / Update Note" value={note} onChange={(e) => setNote(e.target.value)} />
                  <Button type="submit" className="w-full" loading={saving}>Update Status</Button>
                </form>
              )}
            </section>
          )}

          <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-3">
            <h2 className="text-xl font-display font-semibold text-text">Internal Notes</h2>
            <FormTextarea value={internalNotes} onChange={(e) => setInternalNotes(e.target.value)} />
            <Button variant="secondary" size="sm" onClick={handleSaveNotes}>Save Notes</Button>
          </section>

          <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-2 text-xs">
            <h2 className="text-lg font-display font-semibold text-text">Timeline</h2>
            {(order.status_history || []).map((h) => (
              <div key={h.id} className="border-l-2 border-primary pl-2.5 py-1">
                <p className="font-semibold capitalize">{h.to_status.replace(/_/g, ' ')}</p>
                <p className="text-text-muted">{formatDateTime(h.created_at)}</p>
              </div>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}
