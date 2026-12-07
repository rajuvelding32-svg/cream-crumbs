import { ArrowLeft, LogOut, MapPin, Package, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ConfirmationDialog, Modal } from '../../components/common/DataTable.jsx';
import {
  Button,
  EmptyState,
  ErrorState,
  FormInput,
  LoadingState,
  StatusBadge,
} from '../../components/common/UiComponents.jsx';
import { ReviewStars } from '../../components/store/StoreCards.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useStoreSettings } from '../../context/StoreSettingsContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest, formatCurrency, formatDateOnly, formatDateTime } from '../../services/api.js';

const EMPTY_ADDR = {
  label: 'Home',
  recipient_name: '',
  phone: '',
  address_line1: '',
  address_line2: '',
  landmark: '',
  city: '',
  state: '',
  postal_code: '',
  is_default: false,
};

export function AccountDashboardPage() {
  const { user, signOut, refreshProfile } = useAuth();
  const { business } = useStoreSettings();
  const toast = useToast();
  const navigate = useNavigate();
  const symbol = business?.currency_symbol || '₹';

  const [tab, setTab] = useState('orders');
  const [profileForm, setProfileForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
  });
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);

  const [addrModal, setAddrModal] = useState(false);
  const [editingAddr, setEditingAddr] = useState(null);
  const [addrForm, setAddrForm] = useState(EMPTY_ADDR);
  const [deleteAddrTarget, setDeleteAddrTarget] = useState(null);

  useEffect(() => {
    setProfileForm({
      full_name: user?.full_name || '',
      phone: user?.phone || '',
    });
  }, [user?.full_name, user?.phone]);

  const loadAccountData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [ordRes, addrRes, revRes] = await Promise.allSettled([
        apiRequest('/customer/orders'),
        apiRequest('/customer/addresses'),
        apiRequest('/customer/reviews'),
      ]);
      if (ordRes.status === 'fulfilled') setOrders(ordRes.value.data || []);
      if (addrRes.status === 'fulfilled') setAddresses(addrRes.value.data || []);
      if (revRes.status === 'fulfilled') setReviews(revRes.value.data || []);

      const firstErr = [ordRes, addrRes, revRes].find((r) => r.status === 'rejected');
      if (firstErr && ordRes.status === 'rejected' && addrRes.status === 'rejected') {
        setLoadError(firstErr.reason?.message || 'Failed to load account details');
      }
    } catch (err) {
      setLoadError(err.message || 'Failed to load account details');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/auth/profile', { method: 'PATCH', body: profileForm });
      await refreshProfile();
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingAddr) {
        await apiRequest(`/customer/addresses/${editingAddr.id}`, {
          method: 'PUT',
          body: addrForm,
        });
        toast.success('Address updated');
      } else {
        await apiRequest('/customer/addresses', { method: 'POST', body: addrForm });
        toast.success('Address added');
      }
      setAddrModal(false);
      loadAccountData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (id) => {
    try {
      await apiRequest(`/customer/addresses/${id}/default`, { method: 'PATCH' });
      toast.success('Default address updated');
      loadAccountData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteAddr = async () => {
    if (!deleteAddrTarget) return;
    try {
      await apiRequest(`/customer/addresses/${deleteAddrTarget.id}`, { method: 'DELETE' });
      toast.success('Address deleted');
      setDeleteAddrTarget(null);
      loadAccountData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
            Customer Account
          </p>
          <h1 className="text-4xl font-display font-semibold text-text mt-1">
            Hello, {user?.full_name || user?.email}
          </h1>
          <p className="text-sm text-text-muted">{user?.email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/wishlist">
            <Button variant="secondary" size="sm">Wishlist</Button>
          </Link>
          <Button variant="ghost" size="sm" onClick={handleLogout} className="text-error">
            <LogOut className="w-4 h-4" />
            Sign Out
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {[
          ['orders', `Orders (${orders.length})`],
          ['addresses', `Addresses (${addresses.length})`],
          ['profile', 'Profile Settings'],
          ['reviews', `My Reviews (${reviews.length})`],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-full text-sm font-medium cursor-pointer ${
              tab === key
                ? 'bg-primary text-footer-text'
                : 'bg-surface text-text hover:bg-border/60'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={loadAccountData} />
      ) : tab === 'orders' ? (
        orders.length === 0 ? (
          <EmptyState
            title="No orders placed yet"
            description="Your cake orders and custom cake requests will appear here with live tracking."
            action={
              <Link to="/shop">
                <Button>Shop Cakes</Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-xl border border-border bg-surface-raised p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-semibold text-text">{order.order_number}</span>
                    <StatusBadge status={order.order_status} />
                    <StatusBadge status={order.payment_status} />
                  </div>
                  <p className="text-xs text-text-muted">
                    {formatDateTime(order.created_at)} ·{' '}
                    <span className="capitalize">{order.fulfilment_method.replace(/_/g, ' ')}</span>
                    {order.order_type === 'custom' ? ' · Custom Cake Request' : ''}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-base font-semibold text-text">
                    {order.order_type === 'custom' && Number(order.grand_total) === 0
                      ? 'Pending Quote'
                      : formatCurrency(order.grand_total, symbol)}
                  </span>
                  <Link to={`/account/orders/${order.id}`}>
                    <Button variant="secondary" size="sm">
                      <Package className="w-3.5 h-3.5" />
                      Track / Details
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )
      ) : tab === 'addresses' ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={() => {
                setEditingAddr(null);
                setAddrForm({
                  ...EMPTY_ADDR,
                  recipient_name: user?.full_name || '',
                  phone: user?.phone || '',
                });
                setAddrModal(true);
              }}
            >
              <Plus className="w-4 h-4" />
              Add Address
            </Button>
          </div>
          {addresses.length === 0 ? (
            <EmptyState title="No saved addresses" description="Save a delivery address for faster checkout." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {addresses.map((addr) => (
                <div key={addr.id} className="rounded-xl border border-border bg-surface-raised p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-sm text-text">
                      <MapPin className="w-4 h-4 text-primary" />
                      {addr.label || 'Delivery Address'}
                    </span>
                    {addr.is_default && <StatusBadge status="active" />}
                  </div>
                  <p className="text-sm font-medium">{addr.recipient_name} · {addr.phone}</p>
                  <p className="text-xs text-text-muted">
                    {addr.address_line1}
                    {addr.address_line2 ? `, ${addr.address_line2}` : ''}
                    {addr.landmark ? ` (${addr.landmark})` : ''}
                  </p>
                  <p className="text-xs text-text-muted">
                    {addr.city}{addr.state ? `, ${addr.state}` : ''} — {addr.postal_code}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-border/60">
                    {!addr.is_default && (
                      <Button variant="ghost" size="sm" onClick={() => handleSetDefault(addr.id)}>
                        Set Default
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingAddr(addr);
                        setAddrForm({
                          label: addr.label || '',
                          recipient_name: addr.recipient_name,
                          phone: addr.phone,
                          address_line1: addr.address_line1,
                          address_line2: addr.address_line2 || '',
                          landmark: addr.landmark || '',
                          city: addr.city,
                          state: addr.state || '',
                          postal_code: addr.postal_code,
                          is_default: Boolean(addr.is_default),
                        });
                        setAddrModal(true);
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-error"
                      onClick={() => setDeleteAddrTarget(addr)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : tab === 'profile' ? (
        <form onSubmit={handleSaveProfile} className="max-w-md rounded-xl border border-border bg-surface-raised p-6 space-y-4">
          <FormInput label="Email" value={user?.email || ''} disabled />
          <FormInput
            label="Full Name"
            required
            value={profileForm.full_name}
            onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
          />
          <FormInput
            label="Phone Number"
            value={profileForm.phone}
            onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
          />
          <Button type="submit" loading={saving}>Save Profile</Button>
        </form>
      ) : reviews.length === 0 ? (
        <EmptyState title="No reviews written yet" description="Reviews you submit on product pages will appear here." />
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div key={rev.id} className="rounded-xl border border-border bg-surface-raised p-5 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <Link to={`/product/${rev.product?.slug}`} className="font-semibold text-sm text-primary hover:underline">
                  {rev.product?.name}
                </Link>
                <div><ReviewStars rating={rev.rating} /></div>
                <p className="text-sm text-text-muted">{rev.review_text}</p>
              </div>
              <span className="text-xs text-text-muted">{formatDateOnly(rev.created_at)}</span>
            </div>
          ))}
        </div>
      )}

      <Modal open={addrModal} onClose={() => setAddrModal(false)} title={editingAddr ? 'Edit Address' : 'Add Delivery Address'}>
        <form onSubmit={handleSaveAddress} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput label="Address Label" placeholder="Home / Work" value={addrForm.label} onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })} />
            <FormInput label="Full Name" required value={addrForm.recipient_name} onChange={(e) => setAddrForm({ ...addrForm, recipient_name: e.target.value })} />
          </div>
          <FormInput label="Phone Number" required value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} />
          <FormInput label="House / Building & Street" required value={addrForm.address_line1} onChange={(e) => setAddrForm({ ...addrForm, address_line1: e.target.value })} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput label="Area / Locality" value={addrForm.address_line2} onChange={(e) => setAddrForm({ ...addrForm, address_line2: e.target.value })} />
            <FormInput label="Delivery Instructions / Landmark" value={addrForm.landmark} onChange={(e) => setAddrForm({ ...addrForm, landmark: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormInput label="City" required value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} />
            <FormInput label="State" value={addrForm.state} onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })} />
            <FormInput label="PIN Code" required value={addrForm.postal_code} onChange={(e) => setAddrForm({ ...addrForm, postal_code: e.target.value })} />
          </div>
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={addrForm.is_default} onChange={(e) => setAddrForm({ ...addrForm, is_default: e.target.checked })} />
            Set as default address
          </label>
          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button variant="secondary" onClick={() => setAddrModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Address</Button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteAddrTarget)}
        onClose={() => setDeleteAddrTarget(null)}
        onConfirm={handleDeleteAddr}
        title="Delete Address"
        confirmLabel="Delete"
        message="Remove this saved delivery address?"
      />
    </div>
  );
}

export function CustomerOrderDetailPage() {
  const { id } = useParams();
  const { business } = useStoreSettings();
  const symbol = business?.currency_symbol || '₹';

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    apiRequest(`/customer/orders/${id}`)
      .then((res) => setOrder(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-12"><LoadingState /></div>;
  if (error || !order) return <div className="max-w-4xl mx-auto px-4 py-12"><ErrorState message={error || 'Order not found'} /></div>;

  const TRACK_STEPS =
    order.fulfilment_method === 'store_pickup'
      ? ['pending', 'confirmed', 'preparing', 'ready_for_pickup', 'delivered']
      : ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered'];

  const currentIdx = TRACK_STEPS.indexOf(order.order_status);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/account">
            <Button variant="secondary" size="sm">
              <ArrowLeft className="w-4 h-4" />
              Back to Account
            </Button>
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-3xl font-display font-semibold text-text">{order.order_number}</h1>
              <StatusBadge status={order.order_status} />
              <StatusBadge status={order.payment_status} />
            </div>
            <p className="text-xs text-text-muted mt-1">Placed on {formatDateTime(order.created_at)}</p>
          </div>
        </div>
      </div>

      {order.payment_status === 'pending' && (
        <div className="rounded-xl border border-accent/50 bg-surface p-4 text-sm text-text">
          <strong>Order Recorded — Payment Pending:</strong> Online payment gateway integration will be enabled in the next phase. Your order has been saved for bakery confirmation.
        </div>
      )}

      {/* Tracking Progress Bar */}
      {order.order_status !== 'cancelled' && (
        <section className="rounded-xl border border-border bg-surface-raised p-6">
          <h2 className="text-xl font-display font-semibold text-text mb-4">Order Tracking</h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {TRACK_STEPS.map((step, idx) => {
              const reached = currentIdx >= idx;
              return (
                <div
                  key={step}
                  className={`rounded-lg border p-3 text-center text-xs ${
                    reached
                      ? 'border-primary bg-primary/10 text-text font-semibold'
                      : 'border-border bg-page text-text-muted'
                  }`}
                >
                  {step.replace(/_/g, ' ').toUpperCase()}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Items & Totals */}
      <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-4">
        <h2 className="text-xl font-display font-semibold text-text">Order Summary</h2>
        {(order.items || []).map((item) => (
          <div key={item.id} className="flex justify-between gap-4 py-2 border-b border-border/60 text-sm">
            <div>
              <p className="font-semibold text-text">{item.product_name_snapshot}</p>
              <p className="text-xs text-text-muted">
                {item.variant_label_snapshot ? `${item.variant_label_snapshot} · ` : ''}
                Qty: {item.quantity} × {formatCurrency(item.unit_price, symbol)}
              </p>
            </div>
            <span className="font-semibold">{formatCurrency(item.line_total, symbol)}</span>
          </div>
        ))}

        {(order.customizations || []).map((c) => (
          <div key={c.id} className="rounded-lg bg-page border border-border p-4 text-sm space-y-1">
            <p className="font-semibold">Custom Cake Request ({c.review_status})</p>
            <p className="text-xs text-text-muted">
              {c.design_theme} · {c.flavour} · {c.size_label}
            </p>
            {c.personalised_message && (
              <p className="text-xs text-text-muted">Message: &ldquo;{c.personalised_message}&rdquo;</p>
            )}
          </div>
        ))}

        <div className="space-y-1.5 text-sm pt-2">
          <div className="flex justify-between text-text-muted">
            <span>Subtotal</span>
            <span>{formatCurrency(order.subtotal, symbol)}</span>
          </div>
          {Number(order.discount_amount) > 0 && (
            <div className="flex justify-between text-success">
              <span>Discount</span>
              <span>-{formatCurrency(order.discount_amount, symbol)}</span>
            </div>
          )}
          <div className="flex justify-between text-text-muted">
            <span>Delivery Charge</span>
            <span>{formatCurrency(order.delivery_charge, symbol)}</span>
          </div>
          <div className="flex justify-between text-text-muted">
            <span>GST</span>
            <span>{formatCurrency(order.tax_total, symbol)}</span>
          </div>
          <div className="flex justify-between text-base font-semibold text-text pt-2 border-t border-border">
            <span>Total</span>
            <span>
              {order.order_type === 'custom' && Number(order.grand_total) === 0
                ? 'Pending Quotation'
                : formatCurrency(order.grand_total, symbol)}
            </span>
          </div>
        </div>
      </section>

      {/* Status History */}
      <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-3">
        <h2 className="text-xl font-display font-semibold text-text">Status History</h2>
        {(order.status_history || []).map((h) => (
          <div key={h.id} className="flex justify-between text-xs border-l-2 border-primary pl-3 py-1">
            <div>
              <p className="font-semibold capitalize text-text">{h.to_status.replace(/_/g, ' ')}</p>
              {h.note && <p className="text-text-muted">{h.note}</p>}
            </div>
            <span className="text-text-muted">{formatDateTime(h.created_at)}</span>
          </div>
        ))}
      </section>
    </div>
  );
}
