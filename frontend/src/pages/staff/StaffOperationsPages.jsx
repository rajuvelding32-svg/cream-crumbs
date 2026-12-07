import { ArrowUpDown, CheckCheck, CheckCircle2, MessageSquare } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DataTable, Modal } from '../../components/common/DataTable.jsx';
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
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest, formatDateOnly, formatDateTime } from '../../services/api.js';

export function StaffInventoryPage() {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustForm, setAdjustForm] = useState({ movement_type: 'restock', quantity_change: '', reason: '' });
  const [saving, setSaving] = useState(false);

  const canViewInv = hasPermission('inventory.view');
  const canAdjustInv = hasPermission('inventory.adjust');
  const canViewProds = hasPermission('products.view');
  const canUpdateProd = hasPermission('products.update');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [invRes, prodRes] = await Promise.all([
        canViewInv ? apiRequest('/staff/inventory') : Promise.resolve({ data: [] }),
        canViewProds ? apiRequest('/staff/products') : Promise.resolve({ data: [] }),
      ]);
      setItems(invRes.data || []);
      setProducts(prodRes.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [canViewInv, canViewProds]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAdjust = async (e) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setSaving(true);
    try {
      await apiRequest(`/staff/inventory/${adjustTarget.id}/adjust`, {
        method: 'POST',
        body: {
          movement_type: adjustForm.movement_type,
          quantity_change: Number(adjustForm.quantity_change),
          reason: adjustForm.reason,
        },
      });
      toast.success('Stock adjusted');
      setAdjustTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleProd = async (prod) => {
    try {
      await apiRequest(`/staff/products/${prod.id}/availability`, {
        method: 'PATCH',
        body: { is_available: !prod.is_available },
      });
      toast.success('Product availability updated');
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-display font-semibold text-text">Inventory &amp; Products</h1>
        <p className="text-sm text-text-muted mt-1">
          View permitted product details and record stock adjustments.
        </p>
      </div>

      {canViewInv && (
        <section className="space-y-3">
          <h2 className="text-2xl font-display font-semibold text-text">Stock Levels</h2>
          <DataTable
            columns={[
              {
                key: 'item',
                label: 'Product / Variant',
                render: (r) => `${r.product?.name || '—'}${r.variant?.variant_name ? ` (${r.variant.variant_name})` : ''}`,
              },
              { key: 'stock', label: 'Quantity', render: (r) => `${r.stock_quantity} ${r.unit}` },
              { key: 'low', label: 'Low Threshold', render: (r) => `${r.low_stock_threshold} ${r.unit}` },
              ...(canAdjustInv
                ? [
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
                          <ArrowUpDown className="w-3.5 h-3.5" /> Adjust
                        </Button>
                      ),
                    },
                  ]
                : []),
            ]}
            rows={items}
            emptyState={<EmptyState title="No inventory items" />}
          />
        </section>
      )}

      {canViewProds && (
        <section className="space-y-3">
          <h2 className="text-2xl font-display font-semibold text-text">Product Availability</h2>
          <DataTable
            columns={[
              { key: 'name', label: 'Product' },
              { key: 'cat', label: 'Category', render: (r) => r.category?.name || '—' },
              { key: 'avail', label: 'Available', render: (r) => <StatusBadge status={r.is_available ? 'active' : 'inactive'} /> },
              ...(canUpdateProd
                ? [
                    {
                      key: 'toggle',
                      label: 'Action',
                      render: (r) => (
                        <Button variant="ghost" size="sm" onClick={() => handleToggleProd(r)}>
                          {r.is_available ? 'Mark Unavailable' : 'Mark Available'}
                        </Button>
                      ),
                    },
                  ]
                : []),
            ]}
            rows={products}
            emptyState={<EmptyState title="No products" />}
          />
        </section>
      )}

      <Modal open={Boolean(adjustTarget)} onClose={() => setAdjustTarget(null)} title="Adjust Stock" maxWidth="max-w-md">
        <form onSubmit={handleAdjust} className="space-y-4">
          <FormSelect
            label="Movement Type"
            value={adjustForm.movement_type}
            onChange={(e) => setAdjustForm({ ...adjustForm, movement_type: e.target.value })}
          >
            <option value="restock">Restock (+)</option>
            <option value="adjustment">Adjustment (+/-)</option>
            <option value="damage">Damage / Spoilage (-)</option>
          </FormSelect>
          <FormInput
            label="Quantity Change"
            type="number"
            step="0.001"
            required
            value={adjustForm.quantity_change}
            onChange={(e) => setAdjustForm({ ...adjustForm, quantity_change: e.target.value })}
          />
          <FormInput
            label="Reason"
            required
            value={adjustForm.reason}
            onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button variant="secondary" onClick={() => setAdjustTarget(null)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function StaffDeliveriesPage() {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const canUpdate = hasPermission('delivery.update_status');

  const loadDeliveries = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/staff/deliveries');
      setDeliveries(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDeliveries();
  }, [loadDeliveries]);

  const handleStatusChange = async (assignmentId, nextStatus) => {
    try {
      await apiRequest(`/staff/deliveries/${assignmentId}/status`, {
        method: 'PATCH',
        body: { delivery_status: nextStatus },
      });
      toast.success('Delivery status updated');
      loadDeliveries();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={loadDeliveries} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-semibold text-text">Assigned Deliveries</h1>
        <p className="text-sm text-text-muted mt-1">Manage your scheduled home delivery assignments.</p>
      </div>

      {!deliveries.length ? (
        <EmptyState title="No deliveries assigned" description="Assigned home deliveries will appear here." />
      ) : (
        <div className="space-y-4">
          {deliveries.map((d) => (
            <div key={d.id} className="rounded-xl border border-border bg-surface-raised p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1 text-sm">
                <div className="flex items-center gap-2.5">
                  <span className="font-semibold text-text">{d.order?.order_number}</span>
                  <StatusBadge status={d.delivery_status} />
                </div>
                <p className="text-text-muted">
                  Customer: {d.order?.customer_name_snapshot} · {d.order?.customer_phone_snapshot}
                </p>
                <p className="text-xs text-text-muted">
                  Date: {formatDateOnly(d.order?.scheduled_date)} {d.order?.scheduled_time_slot || ''}
                </p>
                {d.order?.delivery_address_snapshot && (
                  <p className="text-xs text-text">
                    Address: {d.order.delivery_address_snapshot.address_line1}, {d.order.delivery_address_snapshot.city} {d.order.delivery_address_snapshot.postal_code}
                  </p>
                )}
              </div>

              {canUpdate && (
                <div className="w-full md:w-56">
                  <FormSelect
                    value={d.delivery_status}
                    onChange={(e) => handleStatusChange(d.id, e.target.value)}
                  >
                    <option value="assigned">Assigned</option>
                    <option value="preparing_for_dispatch">Preparing for Dispatch</option>
                    <option value="out_for_delivery">Out for Delivery</option>
                    <option value="delivered">Delivered</option>
                    <option value="delivery_failed">Delivery Failed</option>
                  </FormSelect>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function StaffSupportPage() {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const [inquiries, setInquiries] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [replyTarget, setReplyTarget] = useState(null);
  const [replyForm, setReplyForm] = useState({ status: 'in_progress', note: '' });

  const canSupport = hasPermission('customers.support');
  const canViewCust = hasPermission('customers.view');

  const loadSupport = useCallback(async () => {
    setLoading(true);
    try {
      const [inqRes, custRes] = await Promise.all([
        canSupport ? apiRequest('/staff/support/inquiries') : Promise.resolve({ data: [] }),
        canViewCust ? apiRequest('/staff/support/customers') : Promise.resolve({ data: [] }),
      ]);
      setInquiries(inqRes.data || []);
      setCustomers(custRes.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [canSupport, canViewCust, toast]);

  useEffect(() => {
    loadSupport();
  }, [loadSupport]);

  const handleSaveSupport = async (e) => {
    e.preventDefault();
    if (!replyTarget) return;
    try {
      await apiRequest(`/staff/support/inquiries/${replyTarget.id}`, {
        method: 'PATCH',
        body: replyForm,
      });
      toast.success('Support record updated');
      setReplyTarget(null);
      loadSupport();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-display font-semibold text-text">Customer Support</h1>
        <p className="text-sm text-text-muted mt-1">Handle customer inquiries and permitted customer lookups.</p>
      </div>

      {canSupport && (
        <section className="space-y-3">
          <h2 className="text-2xl font-display font-semibold text-text">Customer Inquiries</h2>
          {!inquiries.length ? (
            <EmptyState title="No customer inquiries" />
          ) : (
            <div className="space-y-3">
              {inquiries.map((inq) => (
                <div key={inq.id} className="rounded-xl border border-border bg-surface-raised p-5 flex flex-col sm:flex-row justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-text">{inq.subject || 'General Inquiry'}</span>
                      <StatusBadge status={inq.status} />
                    </div>
                    <p className="text-xs text-text-muted">{inq.name} · {inq.email} {inq.phone ? `· ${inq.phone}` : ''}</p>
                    <p className="text-sm text-text pt-1">{inq.message}</p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setReplyTarget(inq);
                      setReplyForm({ status: inq.status, note: '' });
                    }}
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Update / Note
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {canViewCust && (
        <section className="space-y-3">
          <h2 className="text-2xl font-display font-semibold text-text">Permitted Customer Directory</h2>
          <DataTable
            columns={[
              { key: 'full_name', label: 'Name', render: (r) => r.full_name || 'Customer' },
              { key: 'email', label: 'Email', render: (r) => r.email || 'Restricted' },
              { key: 'phone', label: 'Phone', render: (r) => r.phone || '—' },
              { key: 'created_at', label: 'Joined', render: (r) => formatDateOnly(r.created_at) },
            ]}
            rows={customers}
            emptyState={<EmptyState title="No customer records" />}
          />
        </section>
      )}

      <Modal open={Boolean(replyTarget)} onClose={() => setReplyTarget(null)} title="Update Support Request">
        <form onSubmit={handleSaveSupport} className="space-y-4">
          <FormSelect label="Status" value={replyForm.status} onChange={(e) => setReplyForm({ ...replyForm, status: e.target.value })}>
            <option value="new">New</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </FormSelect>
          <FormTextarea label="Support Interaction Note" required value={replyForm.note} onChange={(e) => setReplyForm({ ...replyForm, note: e.target.value })} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setReplyTarget(null)}>Cancel</Button>
            <Button type="submit">Save Support Update</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function StaffTasksPage() {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const canComplete = hasPermission('tasks.complete');
  const canUpdate = hasPermission('tasks.update');

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/staff/tasks');
      setTasks(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleTaskAction = async (taskId, nextStatus) => {
    try {
      await apiRequest(`/staff/tasks/${taskId}`, {
        method: 'PATCH',
        body: { status: nextStatus },
      });
      toast.success(`Task marked as ${nextStatus.replace('_', ' ')}`);
      loadTasks();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={loadTasks} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-semibold text-text">My Assigned Tasks</h1>
        <p className="text-sm text-text-muted mt-1">Track progress and complete tasks assigned to you.</p>
      </div>

      {!tasks.length ? (
        <EmptyState title="No tasks assigned" description="Assigned tasks from the bakery owner will appear here." />
      ) : (
        <div className="space-y-3">
          {tasks.map((t) => (
            <div key={t.id} className="rounded-xl border border-border bg-surface-raised p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <span className="font-semibold text-text">{t.title}</span>
                  <StatusBadge status={t.status} />
                  <span className="text-[11px] uppercase font-semibold text-accent">{t.priority}</span>
                </div>
                {t.description && <p className="text-sm text-text-muted">{t.description}</p>}
                <p className="text-xs text-text-muted">
                  Assigned by {t.assigner?.full_name || 'Admin'} {t.due_at ? `· Due ${formatDateOnly(t.due_at)}` : ''}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {canUpdate && t.status === 'pending' && (
                  <Button variant="secondary" size="sm" onClick={() => handleTaskAction(t.id, 'in_progress')}>
                    Start Task
                  </Button>
                )}
                {canComplete && t.status !== 'completed' && t.status !== 'cancelled' && (
                  <Button size="sm" onClick={() => handleTaskAction(t.id, 'completed')}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function StaffNotificationsPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/staff/notifications');
      setItems(res.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id) => {
    await apiRequest(`/staff/notifications/${id}/read`, { method: 'PATCH' });
    load();
  };

  const markAll = async () => {
    await apiRequest('/staff/notifications/read-all', { method: 'PATCH' });
    toast.success('All notifications marked read');
    load();
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-display font-semibold text-text">Staff Notifications</h1>
        <Button variant="secondary" size="sm" onClick={markAll}>
          <CheckCheck className="w-4 h-4" /> Mark All Read
        </Button>
      </div>
      {!items.length ? (
        <EmptyState title="No notifications" />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div key={n.id} className={`rounded-xl border p-4 flex justify-between gap-4 ${n.is_read ? 'border-border bg-surface-raised/60' : 'border-primary/40 bg-surface-raised'}`}>
              <div>
                <p className="font-semibold text-sm text-text">{n.title}</p>
                <p className="text-sm text-text-muted">{n.message}</p>
                <p className="text-xs text-text-muted mt-1">{formatDateTime(n.created_at)}</p>
              </div>
              {!n.is_read && (
                <Button variant="ghost" size="sm" onClick={() => markRead(n.id)}>Mark Read</Button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
