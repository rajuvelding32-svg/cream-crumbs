import { ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Button,
  ErrorState,
  FormInput,
  FormSelect,
  FormTextarea,
  LoadingState,
  StatusBadge,
} from '../../components/common/UiComponents.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest, formatCurrency, formatDateOnly, formatDateTime } from '../../services/api.js';

const TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'ready_for_pickup', 'out_for_delivery', 'cancelled'],
  preparing: ['ready_for_pickup', 'out_for_delivery', 'cancelled'],
  ready_for_pickup: ['delivered', 'cancelled'],
  out_for_delivery: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

export function OrderDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [nextStatus, setNextStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [quotePrice, setQuotePrice] = useState('');
  const [updating, setUpdating] = useState(false);

  const [assignments, setAssignments] = useState([]);
  const [staffMembers, setStaffMembers] = useState([]);
  const [assignStaffId, setAssignStaffId] = useState('');
  const [assignType, setAssignType] = useState('order');
  const [assignNotes, setAssignNotes] = useState('');
  const [assigning, setAssigning] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [res, assignRes, staffRes] = await Promise.all([
        apiRequest(`/admin/orders/${id}`),
        apiRequest(`/admin/orders/${id}/assignments`).catch(() => ({ data: [] })),
        apiRequest('/admin/staff?status=active').catch(() => ({ data: [] })),
      ]);
      setOrder(res.data);
      setAdminNotes(res.data.admin_notes || '');
      const quoted = res.data.customizations?.[0]?.quoted_price ?? res.data.grand_total;
      setQuotePrice(quoted ? String(quoted) : '');
      const allowed = TRANSITIONS[res.data.order_status] || [];
      setNextStatus(allowed[0] || '');
      setAssignments(assignRes.data || []);
      setStaffMembers(staffRes.data || []);
      if (staffRes.data?.length && !assignStaffId) {
        setAssignStaffId(staffRes.data[0].user_id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!nextStatus) return;
    setUpdating(true);
    try {
      await apiRequest(`/admin/orders/${id}/status`, {
        method: 'PATCH',
        body: {
          order_status: nextStatus,
          note: statusNote || undefined,
          cancelled_reason: nextStatus === 'cancelled' ? statusNote || 'Cancelled by admin' : undefined,
        },
      });
      toast.success('Order status updated');
      setStatusNote('');
      loadOrder();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleSaveNotes = async () => {
    try {
      await apiRequest(`/admin/orders/${id}/notes`, {
        method: 'PATCH',
        body: { admin_notes: adminNotes },
      });
      toast.success('Admin notes saved');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveQuote = async (e) => {
    e.preventDefault();
    setUpdating(true);
    try {
      await apiRequest(`/admin/orders/${id}/quote`, {
        method: 'PATCH',
        body: { quoted_price: Number(quotePrice || 0), admin_notes: adminNotes },
      });
      toast.success('Custom cake quotation updated');
      loadOrder();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={loadOrder} />;
  if (!order) return null;

  const allowedNext = TRANSITIONS[order.order_status] || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/admin/orders">
            <Button variant="secondary" size="sm">
              <ArrowLeft className="w-4 h-4" />
              Back to Orders
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-display font-semibold text-text">
                {order.order_number}
              </h1>
              <StatusBadge status={order.order_status} />
              <StatusBadge status={order.payment_status} />
            </div>
            <p className="text-xs text-text-muted mt-1">
              Placed on {formatDateTime(order.created_at)} · {order.order_type.replace(/_/g, ' ')}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Items Snapshot */}
          <section className="rounded-xl border border-border bg-surface-raised p-6">
            <h2 className="text-xl font-display font-semibold text-text mb-4">
              Order Items (Historical Price Snapshot)
            </h2>
            <div className="divide-y divide-border/70">
              {(order.items || []).map((item) => (
                <div key={item.id} className="py-3 flex items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold text-text">{item.product_name_snapshot}</p>
                    <p className="text-xs text-text-muted">
                      {item.variant_label_snapshot ? `${item.variant_label_snapshot} · ` : ''}
                      Qty: {item.quantity} × {formatCurrency(item.unit_price)}
                      {Number(item.tax_rate_snapshot) > 0 ? ` · GST ${item.tax_rate_snapshot}%` : ''}
                    </p>
                  </div>
                  <span className="font-semibold text-text">{formatCurrency(item.line_total)}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t border-border space-y-1.5 text-sm">
              <div className="flex justify-between text-text-muted">
                <span>Subtotal</span>
                <span>{formatCurrency(order.subtotal)}</span>
              </div>
              {Number(order.discount_amount) > 0 && (
                <div className="flex justify-between text-success">
                  <span>Discount {order.coupon_code_snapshot ? `(${order.coupon_code_snapshot})` : ''}</span>
                  <span>-{formatCurrency(order.discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between text-text-muted">
                <span>Delivery Charge</span>
                <span>{formatCurrency(order.delivery_charge)}</span>
              </div>
              <div className="flex justify-between text-text-muted">
                <span>Tax (GST)</span>
                <span>{formatCurrency(order.tax_total)}</span>
              </div>
              <div className="flex justify-between text-base font-semibold text-text pt-2 border-t border-border">
                <span>Grand Total</span>
                <span>{formatCurrency(order.grand_total)}</span>
              </div>
            </div>
          </section>

          {/* Customizations & Reference Images */}
          {((order.customizations || []).length > 0 || (order.reference_images || []).length > 0) && (
            <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-4">
              <h2 className="text-xl font-display font-semibold text-text">
                Cake Customisation &amp; Reference Images
              </h2>
              {(order.customizations || []).map((c) => (
                <div key={c.id} className="rounded-lg bg-page border border-border p-4 text-sm space-y-1">
                  <p><strong>Flavour:</strong> {c.flavour || '—'} · <strong>Size:</strong> {c.size_label || '—'}</p>
                  <p><strong>Design / Theme:</strong> {c.design_theme || '—'}</p>
                  <p><strong>Personalised Message:</strong> {c.personalised_message || '—'}</p>
                  {c.extra_notes && <p><strong>Notes:</strong> {c.extra_notes}</p>}
                </div>
              ))}
              {(order.reference_images || []).length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {order.reference_images.map((img) => (
                    <a
                      key={img.id}
                      href={img.signed_url || '#'}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-lg border border-border overflow-hidden bg-surface"
                    >
                      {img.signed_url ? (
                        <img src={img.signed_url} alt={img.file_name || 'Reference'} className="w-full h-36 object-cover" />
                      ) : (
                        <div className="p-4 text-xs text-text-muted">Reference image unavailable</div>
                      )}
                    </a>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Status History */}
          <section className="rounded-xl border border-border bg-surface-raised p-6">
            <h2 className="text-xl font-display font-semibold text-text mb-4">Status Timeline</h2>
            <div className="space-y-3">
              {(order.status_history || []).map((h) => (
                <div key={h.id} className="flex items-start justify-between gap-4 text-sm border-l-2 border-primary pl-3">
                  <div>
                    <p className="font-semibold text-text capitalize">
                      {h.from_status ? `${h.from_status.replace(/_/g, ' ')} → ` : ''}
                      {h.to_status.replace(/_/g, ' ')}
                    </p>
                    {h.note && <p className="text-xs text-text-muted">{h.note}</p>}
                  </div>
                  <span className="text-xs text-text-muted shrink-0">{formatDateTime(h.created_at)}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: Actions, Customer, Fulfilment */}
        <div className="space-y-6">
          <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-4">
            <h2 className="text-xl font-display font-semibold text-text">Update Order Status</h2>
            {allowedNext.length === 0 ? (
              <p className="text-sm text-text-muted">
                This order is in a terminal state (<strong>{order.order_status}</strong>) and cannot transition further.
              </p>
            ) : (
              <form onSubmit={handleStatusUpdate} className="space-y-3">
                <FormSelect
                  label="Next Status"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                >
                  {allowedNext.map((s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, ' ').toUpperCase()}
                    </option>
                  ))}
                </FormSelect>
                <FormInput
                  label="Status Note / Reason"
                  placeholder="Optional note for history"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                />
                <Button type="submit" className="w-full" loading={updating}>
                  Update Status
                </Button>
              </form>
            )}
          </section>

          <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-2 text-sm">
            <h2 className="text-xl font-display font-semibold text-text mb-2">Customer &amp; Fulfilment</h2>
            <p><strong>Name:</strong> {order.customer_name_snapshot}</p>
            <p><strong>Phone:</strong> {order.customer_phone_snapshot}</p>
            <p><strong>Email:</strong> {order.customer_email_snapshot || '—'}</p>
            <p className="capitalize"><strong>Method:</strong> {order.fulfilment_method.replace(/_/g, ' ')}</p>
            <p><strong>Scheduled:</strong> {formatDateOnly(order.scheduled_date)} {order.scheduled_time_slot || ''}</p>
            {order.delivery_address_snapshot && (
              <div className="pt-2 text-xs text-text-muted">
                <p className="font-semibold text-text">Delivery Address:</p>
                <p>{order.delivery_address_snapshot.address_line1}</p>
                <p>{order.delivery_address_snapshot.city} {order.delivery_address_snapshot.postal_code}</p>
              </div>
            )}
          </section>

          {order.order_type === 'custom' && (
            <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-3">
              <h2 className="text-xl font-display font-semibold text-text">Custom Cake Quotation</h2>
              <form onSubmit={handleSaveQuote} className="space-y-3">
                <FormInput
                  label="Quoted Price (₹)"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={quotePrice}
                  onChange={(e) => setQuotePrice(e.target.value)}
                />
                <Button type="submit" size="sm" className="w-full" loading={updating}>
                  Save Quote Price
                </Button>
              </form>
            </section>
          )}

          <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-3">
            <h2 className="text-xl font-display font-semibold text-text">Admin Notes</h2>
            <FormTextarea
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Internal bakery preparation or delivery notes..."
            />
            <Button variant="secondary" size="sm" onClick={handleSaveNotes}>
              Save Notes
            </Button>
          </section>

          <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-4">
            <h2 className="text-xl font-display font-semibold text-text">Assign to Staff</h2>
            {assignments.length > 0 && (
              <div className="space-y-2">
                {assignments.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-lg border border-border bg-surface p-2.5 text-xs flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-semibold text-text">
                        {a.staff?.full_name || a.staff?.email || 'Staff Member'}
                      </p>
                      <p className="text-text-muted capitalize">
                        {a.assignment_type.replace(/_/g, ' ')}
                        {a.delivery_status ? ` · Delivery: ${a.delivery_status.replace(/_/g, ' ')}` : ''}
                      </p>
                      {a.notes && <p className="text-text-muted mt-0.5">{a.notes}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!assignStaffId) return;
                setAssigning(true);
                try {
                  await apiRequest(`/admin/orders/${id}/assign`, {
                    method: 'POST',
                    body: {
                      staff_user_id: assignStaffId,
                      assignment_type: assignType,
                      notes: assignNotes.trim() || undefined,
                    },
                  });
                  toast.success('Staff assigned to order');
                  setAssignNotes('');
                  loadOrder();
                } catch (err) {
                  toast.error(err.message);
                } finally {
                  setAssigning(false);
                }
              }}
              className="space-y-3"
            >
              <FormSelect
                label="Staff Member"
                value={assignStaffId}
                onChange={(e) => setAssignStaffId(e.target.value)}
                required
              >
                <option value="">Select active staff...</option>
                {staffMembers.map((member) => (
                  <option key={member.user_id} value={member.user_id}>
                    {member.profile?.full_name || member.profile?.email}
                    {member.designation ? ` (${member.designation})` : ''}
                  </option>
                ))}
              </FormSelect>
              <FormSelect
                label="Assignment Type"
                value={assignType}
                onChange={(e) => setAssignType(e.target.value)}
              >
                <option value="order">Order Handling</option>
                <option value="production">Bakery Production</option>
                <option value="custom_cake">Custom Cake</option>
                <option value="delivery">Delivery / Dispatch</option>
              </FormSelect>
              <FormTextarea
                label="Assignment Notes"
                rows={2}
                value={assignNotes}
                onChange={(e) => setAssignNotes(e.target.value)}
                placeholder="Instructions for assigned staff..."
              />
              <Button type="submit" size="sm" className="w-full" loading={assigning} disabled={!assignStaffId}>
                Assign Staff
              </Button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
