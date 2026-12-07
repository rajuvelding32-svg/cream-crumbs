import { CheckCircle2, MapPin, Store, Tag, Truck } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Button,
  EmptyState,
  FormInput,
  FormSelect,
  FormTextarea,
  LoadingState,
} from '../../components/common/UiComponents.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useStoreSettings } from '../../context/StoreSettingsContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest, formatCurrency } from '../../services/api.js';

export function CheckoutPage() {
  const { user } = useAuth();
  const { items, refreshCart, clearCart } = useCart();
  const { business, delivery, pickup } = useStoreSettings();
  const toast = useToast();
  const navigate = useNavigate();
  const symbol = business?.currency_symbol || '₹';

  const [addresses, setAddresses] = useState([]);
  const [loadingInit, setLoadingInit] = useState(true);

  const [fulfilmentMethod, setFulfilmentMethod] = useState(
    delivery?.is_enabled !== false ? 'home_delivery' : 'store_pickup'
  );
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [useNewAddress, setUseNewAddress] = useState(false);

  const [customerName, setCustomerName] = useState(user?.full_name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [newAddress, setNewAddress] = useState({
    recipient_name: user?.full_name || '',
    phone: user?.phone || '',
    address_line1: '',
    address_line2: '',
    landmark: '',
    city: delivery?.operating_city || business?.city || '',
    state: business?.state || '',
    postal_code: '',
  });

  const [scheduledDate, setScheduledDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [scheduledSlot, setScheduledSlot] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState('');
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState('');
  const [placing, setPlacing] = useState(false);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `cc-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  );

  const slots = useMemo(() => {
    const raw =
      fulfilmentMethod === 'home_delivery'
        ? delivery?.available_time_slots
        : pickup?.available_time_slots;
    return Array.isArray(raw) ? raw : [];
  }, [fulfilmentMethod, delivery, pickup]);

  useEffect(() => {
    if (slots.length > 0 && !slots.includes(scheduledSlot)) {
      setScheduledSlot(slots[0]);
    } else if (slots.length === 0) {
      setScheduledSlot('');
    }
  }, [slots, scheduledSlot]);

  useEffect(() => {
    apiRequest('/customer/addresses')
      .then((res) => {
        const list = res.data || [];
        setAddresses(list);
        const def = list.find((a) => a.is_default) || list[0];
        if (def) {
          setSelectedAddressId(def.id);
          setUseNewAddress(false);
        } else {
          setUseNewAddress(true);
        }
      })
      .catch(() => setUseNewAddress(true))
      .finally(() => setLoadingInit(false));
  }, []);

  const checkoutPayloadItems = useMemo(
    () =>
      items.map((item) => ({
        product_id: item.product_id,
        variant_id: item.variant_id || null,
        selected_option_ids: (item.selected_options || [])
          .map((o) => o.option_id)
          .filter(Boolean),
        custom_message: item.custom_message || null,
        quantity: item.quantity,
      })),
    [items]
  );

  const runServerPreview = useCallback(
    async (couponToCheck = appliedCouponCode) => {
      if (!checkoutPayloadItems.length) return;
      setPreviewError('');
      try {
        const res = await apiRequest('/customer/checkout/preview', {
          method: 'POST',
          body: {
            items: checkoutPayloadItems,
            fulfilment_method: fulfilmentMethod,
            coupon_code: couponToCheck || null,
          },
        });
        setPreview(res.data);
      } catch (err) {
        setPreviewError(err.message);
        if (couponToCheck) {
          setAppliedCouponCode('');
        }
      }
    },
    [checkoutPayloadItems, fulfilmentMethod, appliedCouponCode]
  );

  useEffect(() => {
    runServerPreview(appliedCouponCode);
  }, [runServerPreview, appliedCouponCode]);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    try {
      await apiRequest('/customer/coupons/validate', {
        method: 'POST',
        body: { code, subtotal: preview?.totals?.subtotal || 0 },
      });
      setAppliedCouponCode(code);
      toast.success(`Coupon ${code} applied!`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!checkoutPayloadItems.length) return;

    setPlacing(true);
    try {
      const body = {
        items: checkoutPayloadItems,
        fulfilment_method: fulfilmentMethod,
        coupon_code: appliedCouponCode || null,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        scheduled_date: scheduledDate,
        scheduled_time_slot: scheduledSlot || null,
        customer_notes: customerNotes.trim() || null,
        idempotency_key: idempotencyKey,
        address_id:
          fulfilmentMethod === 'home_delivery' && !useNewAddress ? selectedAddressId : null,
        delivery_address:
          fulfilmentMethod === 'home_delivery' && useNewAddress ? newAddress : null,
      };

      const res = await apiRequest('/customer/orders', { method: 'POST', body });
      clearCart();
      await refreshCart();
      toast.success('Order placed successfully!');
      navigate(`/account/orders/${res.data.order.id}`, { replace: true });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPlacing(false);
    }
  };

  if (loadingInit) return <div className="max-w-5xl mx-auto px-4 py-12"><LoadingState /></div>;

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-14">
        <EmptyState
          title="Your cart is empty"
          description="Add cakes or desserts to your cart before proceeding to checkout."
          action={
            <Link to="/shop">
              <Button>Explore Menu</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 py-10 space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
          Complete Your Order
        </p>
        <h1 className="text-4xl font-display font-semibold text-text mt-1">Checkout</h1>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Contact Details */}
          <section className="rounded-2xl border border-border bg-surface-raised p-6 space-y-4">
            <h2 className="text-2xl font-display font-semibold text-text">1. Contact Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormInput
                label="Full Name"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
              <FormInput
                label="Phone Number"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
              />
            </div>
          </section>

          {/* Fulfilment Method */}
          <section className="rounded-2xl border border-border bg-surface-raised p-6 space-y-4">
            <h2 className="text-2xl font-display font-semibold text-text">
              2. Delivery or Store Pickup
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {delivery?.is_enabled !== false && (
                <button
                  type="button"
                  onClick={() => setFulfilmentMethod('home_delivery')}
                  className={`p-4 rounded-xl border text-left flex items-start gap-3 cursor-pointer ${
                    fulfilmentMethod === 'home_delivery'
                      ? 'border-primary bg-primary/8'
                      : 'border-border bg-page'
                  }`}
                >
                  <Truck className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-sm text-text">Home Delivery</p>
                    <p className="text-xs text-text-muted">
                      {delivery?.operating_city
                        ? `Within ${delivery.operating_city}`
                        : 'Delivered to your doorstep'}
                    </p>
                  </div>
                </button>
              )}

              {pickup?.is_enabled !== false && (
                <button
                  type="button"
                  onClick={() => setFulfilmentMethod('store_pickup')}
                  className={`p-4 rounded-xl border text-left flex items-start gap-3 cursor-pointer ${
                    fulfilmentMethod === 'store_pickup'
                      ? 'border-primary bg-primary/8'
                      : 'border-border bg-page'
                  }`}
                >
                  <Store className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-sm text-text">Store Pickup</p>
                    <p className="text-xs text-text-muted">Collect directly from the bakery</p>
                  </div>
                </button>
              )}
            </div>

            {fulfilmentMethod === 'home_delivery' ? (
              <div className="space-y-4 pt-2">
                {addresses.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-text">
                      Saved Addresses
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {addresses.map((addr) => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => {
                            setSelectedAddressId(addr.id);
                            setUseNewAddress(false);
                          }}
                          className={`p-3 rounded-xl border text-left text-xs cursor-pointer ${
                            !useNewAddress && selectedAddressId === addr.id
                              ? 'border-primary bg-primary/8'
                              : 'border-border bg-page'
                          }`}
                        >
                          <p className="font-semibold text-text flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-primary" />
                            {addr.label || 'Address'}
                          </p>
                          <p className="mt-1 text-text-muted">{addr.address_line1}</p>
                          <p className="text-text-muted">{addr.city} — {addr.postal_code}</p>
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setUseNewAddress((v) => !v)}
                      className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                    >
                      {useNewAddress ? 'Use saved address' : '+ Enter a different delivery address'}
                    </button>
                  </div>
                )}

                {useNewAddress && (
                  <div className="space-y-3 pt-2 border-t border-border">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <FormInput label="Recipient Name" required value={newAddress.recipient_name} onChange={(e) => setNewAddress({ ...newAddress, recipient_name: e.target.value })} />
                      <FormInput label="Recipient Phone" required value={newAddress.phone} onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })} />
                    </div>
                    <FormInput label="House / Building & Street" required value={newAddress.address_line1} onChange={(e) => setNewAddress({ ...newAddress, address_line1: e.target.value })} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <FormInput label="Area / Street 2" value={newAddress.address_line2} onChange={(e) => setNewAddress({ ...newAddress, address_line2: e.target.value })} />
                      <FormInput label="Landmark / Instructions" value={newAddress.landmark} onChange={(e) => setNewAddress({ ...newAddress, landmark: e.target.value })} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <FormInput label="City" required value={newAddress.city} onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })} />
                      <FormInput label="State" value={newAddress.state} onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })} />
                      <FormInput label="PIN Code" required value={newAddress.postal_code} onChange={(e) => setNewAddress({ ...newAddress, postal_code: e.target.value })} />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl bg-page border border-border p-4 text-xs space-y-1 text-text-muted">
                <p className="font-semibold text-text">Pickup Location:</p>
                <p>{pickup?.pickup_address || business?.address_line || 'Bakery address to be confirmed in Business Settings.'}</p>
                {pickup?.collection_instructions && <p>{pickup.collection_instructions}</p>}
              </div>
            )}
          </section>

          {/* Schedule & Notes */}
          <section className="rounded-2xl border border-border bg-surface-raised p-6 space-y-4">
            <h2 className="text-2xl font-display font-semibold text-text">
              3. Preferred Date &amp; Time Slot
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormInput
                label="Preferred Date"
                type="date"
                required
                min={new Date().toISOString().slice(0, 10)}
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
              />
              {slots.length > 0 ? (
                <FormSelect
                  label="Time Slot"
                  value={scheduledSlot}
                  onChange={(e) => setScheduledSlot(e.target.value)}
                >
                  {slots.map((slot) => (
                    <option key={slot} value={slot}>{slot}</option>
                  ))}
                </FormSelect>
              ) : (
                <FormInput
                  label="Preferred Time (Optional)"
                  placeholder="e.g., Afternoon 2–5 PM"
                  value={scheduledSlot}
                  onChange={(e) => setScheduledSlot(e.target.value)}
                />
              )}
            </div>
            <FormTextarea
              label="Order Notes (Optional)"
              value={customerNotes}
              onChange={(e) => setCustomerNotes(e.target.value)}
              placeholder="Gate code, allergy reminder, or celebration instructions..."
            />
          </section>
        </div>

        {/* Server-Calculated Order Summary */}
        <aside className="lg:col-span-5 rounded-2xl border border-border bg-surface-raised p-6 space-y-5 sticky top-24">
          <h2 className="text-2xl font-display font-semibold text-text">Order Summary</h2>

          <div className="space-y-3 max-h-64 overflow-y-auto pr-1 border-b border-border pb-4">
            {items.map((item) => (
              <div key={item.id} className="flex justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-text truncate">
                    {item.product?.name} × {item.quantity}
                  </p>
                  {item.variant && (
                    <p className="text-xs text-text-muted">{item.variant.variant_name}</p>
                  )}
                </div>
                <span className="font-semibold shrink-0">
                  {formatCurrency(item.line_total, symbol)}
                </span>
              </div>
            ))}
          </div>

          {/* Coupon Application */}
          <div className="space-y-2">
            <label htmlFor="checkout-coupon" className="text-xs font-semibold uppercase tracking-wide text-text">
              Promo / Festival Coupon
            </label>
            <div className="flex gap-2">
              <input
                id="checkout-coupon"
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Enter coupon code"
                className="flex-1 min-h-10 rounded-lg border border-input-border bg-page px-3 text-sm uppercase"
              />
              <Button variant="secondary" size="sm" onClick={handleApplyCoupon}>
                <Tag className="w-3.5 h-3.5" />
                Apply
              </Button>
            </div>
            {appliedCouponCode && (
              <p className="text-xs text-success flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Applied: {appliedCouponCode}
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCouponCode('');
                    setCouponInput('');
                  }}
                  className="underline ml-2 text-text-muted cursor-pointer"
                >
                  Remove
                </button>
              </p>
            )}
          </div>

          {previewError && (
            <div className="rounded-xl border border-error/40 bg-error/10 p-3 text-xs text-error">
              {previewError}
            </div>
          )}

          {preview?.totals && (
            <div className="space-y-2 text-sm border-t border-border pt-4">
              <div className="flex justify-between text-text-muted">
                <span>Subtotal</span>
                <span>{formatCurrency(preview.totals.subtotal, symbol)}</span>
              </div>
              {Number(preview.totals.discount_amount) > 0 && (
                <div className="flex justify-between text-success">
                  <span>Coupon Discount</span>
                  <span>-{formatCurrency(preview.totals.discount_amount, symbol)}</span>
                </div>
              )}
              <div className="flex justify-between text-text-muted">
                <span>Delivery Charges</span>
                <span>{formatCurrency(preview.totals.delivery_charge, symbol)}</span>
              </div>
              <div className="flex justify-between text-text-muted">
                <span>GST</span>
                <span>{formatCurrency(preview.totals.tax_total, symbol)}</span>
              </div>
              <div className="flex justify-between text-lg font-display font-semibold text-text pt-3 border-t border-border">
                <span>Payable Total</span>
                <span>{formatCurrency(preview.totals.grand_total, symbol)}</span>
              </div>
            </div>
          )}

          <div className="rounded-xl bg-surface p-3 text-xs text-text-muted">
            <strong className="text-text">Payment Notice:</strong> Online payment gateway will be integrated in Phase 3. Submitting now records your order with status <em>Payment Pending</em>.
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            loading={placing}
            disabled={Boolean(previewError) || !preview}
          >
            Place Order
          </Button>
        </aside>
      </form>
    </div>
  );
}
