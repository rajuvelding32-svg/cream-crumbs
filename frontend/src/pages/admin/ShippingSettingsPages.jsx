import { useCallback, useEffect, useState } from 'react';
import {
  Button,
  ErrorState,
  FormInput,
  FormSelect,
  FormTextarea,
  LoadingState,
} from '../../components/common/UiComponents.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest } from '../../services/api.js';

export function ShippingPickupPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [delivery, setDelivery] = useState({
    is_enabled: true,
    operating_city: '',
    service_areas_text: '',
    base_delivery_charge: '0',
    free_delivery_above: '',
    min_order_amount: '0',
    default_prep_time_hours: 24,
    order_cutoff_time: '',
    slots_text: '',
  });

  const [pickup, setPickup] = useState({
    is_enabled: true,
    pickup_address: '',
    collection_instructions: '',
    default_prep_time_hours: 4,
    slots_text: '',
  });

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/admin/settings');
      const d = res.data?.delivery;
      const p = res.data?.pickup;
      if (d) {
        setDelivery({
          is_enabled: Boolean(d.is_enabled),
          operating_city: d.operating_city || '',
          service_areas_text: (d.service_areas || []).join(', '),
          base_delivery_charge: String(d.base_delivery_charge ?? 0),
          free_delivery_above: d.free_delivery_above ? String(d.free_delivery_above) : '',
          min_order_amount: String(d.min_order_amount ?? 0),
          default_prep_time_hours: d.default_prep_time_hours ?? 24,
          order_cutoff_time: d.order_cutoff_time || '',
          slots_text: (d.available_time_slots || []).join(', '),
        });
      }
      if (p) {
        setPickup({
          is_enabled: Boolean(p.is_enabled),
          pickup_address: p.pickup_address || '',
          collection_instructions: p.collection_instructions || '',
          default_prep_time_hours: p.default_prep_time_hours ?? 4,
          slots_text: (p.available_time_slots || []).join(', '),
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const splitCommaList = (str) =>
    str
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const saveDelivery = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/admin/settings/delivery', {
        method: 'PUT',
        body: {
          is_enabled: delivery.is_enabled,
          operating_city: delivery.operating_city || null,
          service_areas: splitCommaList(delivery.service_areas_text),
          base_delivery_charge: Number(delivery.base_delivery_charge || 0),
          free_delivery_above: delivery.free_delivery_above ? Number(delivery.free_delivery_above) : null,
          min_order_amount: Number(delivery.min_order_amount || 0),
          default_prep_time_hours: Number(delivery.default_prep_time_hours || 0),
          order_cutoff_time: delivery.order_cutoff_time || null,
          available_time_slots: splitCommaList(delivery.slots_text),
        },
      });
      toast.success('Home delivery settings saved');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const savePickup = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/admin/settings/pickup', {
        method: 'PUT',
        body: {
          is_enabled: pickup.is_enabled,
          pickup_address: pickup.pickup_address || null,
          collection_instructions: pickup.collection_instructions || null,
          default_prep_time_hours: Number(pickup.default_prep_time_hours || 0),
          available_time_slots: splitCommaList(pickup.slots_text),
        },
      });
      toast.success('Store pickup settings saved');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={loadSettings} />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-display font-semibold text-text">
          Shipping &amp; Store Pickup Settings
        </h1>
        <p className="text-sm text-text-muted mt-1">
          Configure city delivery zones, charges, cut-off times, and bakery pickup instructions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={saveDelivery} className="rounded-xl border border-border bg-surface-raised p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-display font-semibold text-text">Home Delivery</h2>
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={delivery.is_enabled}
                onChange={(e) => setDelivery({ ...delivery, is_enabled: e.target.checked })}
              />
              Enabled
            </label>
          </div>
          <FormInput
            label="Operating City"
            value={delivery.operating_city}
            onChange={(e) => setDelivery({ ...delivery, operating_city: e.target.value })}
            placeholder="Enter your city name"
          />
          <FormInput
            label="Serviceable Areas / Pincodes (comma-separated)"
            value={delivery.service_areas_text}
            onChange={(e) => setDelivery({ ...delivery, service_areas_text: e.target.value })}
            placeholder="e.g., 560001, 560002, Indiranagar"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormInput
              label="Delivery Charge (₹)"
              type="number"
              step="0.01"
              min="0"
              value={delivery.base_delivery_charge}
              onChange={(e) => setDelivery({ ...delivery, base_delivery_charge: e.target.value })}
            />
            <FormInput
              label="Free Above (₹)"
              type="number"
              step="0.01"
              min="0"
              value={delivery.free_delivery_above}
              onChange={(e) => setDelivery({ ...delivery, free_delivery_above: e.target.value })}
            />
            <FormInput
              label="Min Order (₹)"
              type="number"
              step="0.01"
              min="0"
              value={delivery.min_order_amount}
              onChange={(e) => setDelivery({ ...delivery, min_order_amount: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormInput
              label="Prep Lead Time (Hours)"
              type="number"
              min="0"
              value={delivery.default_prep_time_hours}
              onChange={(e) => setDelivery({ ...delivery, default_prep_time_hours: e.target.value })}
            />
            <FormInput
              label="Same-Day Cutoff Time"
              type="time"
              value={delivery.order_cutoff_time}
              onChange={(e) => setDelivery({ ...delivery, order_cutoff_time: e.target.value })}
            />
          </div>
          <FormInput
            label="Delivery Time Slots (comma-separated)"
            value={delivery.slots_text}
            onChange={(e) => setDelivery({ ...delivery, slots_text: e.target.value })}
            placeholder="e.g., 10:00 AM - 1:00 PM, 2:00 PM - 5:00 PM"
          />
          <Button type="submit" loading={saving}>Save Delivery Settings</Button>
        </form>

        <form onSubmit={savePickup} className="rounded-xl border border-border bg-surface-raised p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-display font-semibold text-text">Store Pickup</h2>
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={pickup.is_enabled}
                onChange={(e) => setPickup({ ...pickup, is_enabled: e.target.checked })}
              />
              Enabled
            </label>
          </div>
          <FormTextarea
            label="Bakery Pickup Address"
            value={pickup.pickup_address}
            onChange={(e) => setPickup({ ...pickup, pickup_address: e.target.value })}
            placeholder="Enter exact store address for customer pickup"
          />
          <FormTextarea
            label="Collection Instructions"
            value={pickup.collection_instructions}
            onChange={(e) => setPickup({ ...pickup, collection_instructions: e.target.value })}
            placeholder="e.g., Present your order number at the pastry counter"
          />
          <FormInput
            label="Pickup Prep Time (Hours)"
            type="number"
            min="0"
            value={pickup.default_prep_time_hours}
            onChange={(e) => setPickup({ ...pickup, default_prep_time_hours: e.target.value })}
          />
          <FormInput
            label="Pickup Time Slots (comma-separated)"
            value={pickup.slots_text}
            onChange={(e) => setPickup({ ...pickup, slots_text: e.target.value })}
            placeholder="e.g., 11:00 AM - 1:00 PM, 4:00 PM - 7:00 PM"
          />
          <Button type="submit" loading={saving}>Save Pickup Settings</Button>
        </form>
      </div>
    </div>
  );
}

export function SettingsPage() {
  const { user, refreshProfile } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [business, setBusiness] = useState({
    bakery_name: 'Cream & Crumbs',
    tagline: '',
    brand_description: '',
    contact_email: '',
    contact_phone: '',
    address_line: '',
    city: '',
    state: '',
    postal_code: '',
    currency_code: 'INR',
    currency_symbol: '₹',
    price_display_mode: 'exclusive',
    order_prefix: 'CC',
    invoice_prefix: 'CC-INV',
    accepting_orders: true,
    default_prep_time_hours: 24,
    instagram: '',
    facebook: '',
  });
  const [hours, setHours] = useState([]);
  const [adminProfile, setAdminProfile] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/admin/settings');
      const b = res.data?.business;
      if (b) {
        setBusiness({
          bakery_name: b.bakery_name || 'Cream & Crumbs',
          tagline: b.tagline || '',
          brand_description: b.brand_description || '',
          contact_email: b.contact_email || '',
          contact_phone: b.contact_phone || '',
          address_line: b.address_line || '',
          city: b.city || '',
          state: b.state || '',
          postal_code: b.postal_code || '',
          currency_code: b.currency_code || 'INR',
          currency_symbol: b.currency_symbol || '₹',
          price_display_mode: b.price_display_mode || 'exclusive',
          order_prefix: b.order_prefix || 'CC',
          invoice_prefix: b.invoice_prefix || 'CC-INV',
          accepting_orders: Boolean(b.accepting_orders),
          default_prep_time_hours: b.default_prep_time_hours ?? 24,
          instagram: b.social_links?.instagram || '',
          facebook: b.social_links?.facebook || '',
        });
      }
      setHours(res.data?.operating_hours || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveBusiness = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { instagram, facebook, ...rest } = business;
      await apiRequest('/admin/settings/business', {
        method: 'PUT',
        body: {
          ...rest,
          default_prep_time_hours: Number(rest.default_prep_time_hours || 0),
          social_links: {
            ...(instagram ? { instagram } : {}),
            ...(facebook ? { facebook } : {}),
          },
        },
      });
      toast.success('Business settings updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveHours = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/admin/settings/hours', { method: 'PUT', body: { hours } });
      toast.success('Operating hours saved');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/admin/auth/profile', { method: 'PATCH', body: adminProfile });
      toast.success('Admin profile updated');
      refreshProfile();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={loadAll} />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-display font-semibold text-text">
          Business &amp; Website Settings
        </h1>
        <p className="text-sm text-text-muted mt-1">
          Configure brand identity, store contact details, currency, operating hours, and admin profile.
        </p>
      </div>

      <form onSubmit={handleSaveBusiness} className="rounded-xl border border-border bg-surface-raised p-6 space-y-5">
        <h2 className="text-2xl font-display font-semibold text-text">General &amp; Commerce Settings</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormInput
            label="Bakery Name"
            required
            value={business.bakery_name}
            onChange={(e) => setBusiness({ ...business, bakery_name: e.target.value })}
          />
          <FormInput
            label="Tagline"
            placeholder="Your bakery tagline"
            value={business.tagline}
            onChange={(e) => setBusiness({ ...business, tagline: e.target.value })}
          />
        </div>
        <FormTextarea
          label="Brand Description"
          value={business.brand_description}
          onChange={(e) => setBusiness({ ...business, brand_description: e.target.value })}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormInput
            label="Contact Email"
            type="email"
            value={business.contact_email}
            onChange={(e) => setBusiness({ ...business, contact_email: e.target.value })}
          />
          <FormInput
            label="Contact Phone"
            value={business.contact_phone}
            onChange={(e) => setBusiness({ ...business, contact_phone: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <FormInput
              label="Street Address"
              value={business.address_line}
              onChange={(e) => setBusiness({ ...business, address_line: e.target.value })}
            />
          </div>
          <FormInput
            label="City"
            value={business.city}
            onChange={(e) => setBusiness({ ...business, city: e.target.value })}
          />
          <FormInput
            label="Postal Code"
            value={business.postal_code}
            onChange={(e) => setBusiness({ ...business, postal_code: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <FormInput
            label="Currency Code"
            value={business.currency_code}
            onChange={(e) => setBusiness({ ...business, currency_code: e.target.value })}
          />
          <FormInput
            label="Symbol"
            value={business.currency_symbol}
            onChange={(e) => setBusiness({ ...business, currency_symbol: e.target.value })}
          />
          <FormSelect
            label="Price Display"
            value={business.price_display_mode}
            onChange={(e) => setBusiness({ ...business, price_display_mode: e.target.value })}
          >
            <option value="exclusive">Tax Exclusive</option>
            <option value="inclusive">Tax Inclusive</option>
          </FormSelect>
          <FormInput
            label="Order Prefix"
            value={business.order_prefix}
            onChange={(e) => setBusiness({ ...business, order_prefix: e.target.value })}
          />
          <FormInput
            label="Invoice Prefix"
            value={business.invoice_prefix}
            onChange={(e) => setBusiness({ ...business, invoice_prefix: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormInput
            label="Instagram URL"
            value={business.instagram}
            onChange={(e) => setBusiness({ ...business, instagram: e.target.value })}
          />
          <FormInput
            label="Facebook URL"
            value={business.facebook}
            onChange={(e) => setBusiness({ ...business, facebook: e.target.value })}
          />
        </div>
        <label className="inline-flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={business.accepting_orders}
            onChange={(e) => setBusiness({ ...business, accepting_orders: e.target.checked })}
          />
          Store is currently accepting online orders
        </label>
        <div>
          <Button type="submit" loading={saving}>Save Business Settings</Button>
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleSaveHours} className="rounded-xl border border-border bg-surface-raised p-6 space-y-4">
          <h2 className="text-2xl font-display font-semibold text-text">Operating Hours</h2>
          <div className="space-y-3">
            {hours.map((h, idx) => (
              <div key={h.day_of_week} className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2 text-sm">
                <span className="w-24 font-medium">{h.day_name}</span>
                <label className="inline-flex items-center gap-1.5 text-xs text-text-muted">
                  <input
                    type="checkbox"
                    checked={Boolean(h.is_closed)}
                    onChange={(e) => {
                      const next = [...hours];
                      next[idx] = { ...next[idx], is_closed: e.target.checked };
                      setHours(next);
                    }}
                  />
                  Closed
                </label>
                {!h.is_closed && (
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={(h.open_time || '').slice(0, 5)}
                      onChange={(e) => {
                        const next = [...hours];
                        next[idx] = { ...next[idx], open_time: e.target.value };
                        setHours(next);
                      }}
                      className="rounded border border-input-border bg-page px-2 py-1 text-xs"
                    />
                    <span>to</span>
                    <input
                      type="time"
                      value={(h.close_time || '').slice(0, 5)}
                      onChange={(e) => {
                        const next = [...hours];
                        next[idx] = { ...next[idx], close_time: e.target.value };
                        setHours(next);
                      }}
                      className="rounded border border-input-border bg-page px-2 py-1 text-xs"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
          <Button type="submit" loading={saving}>Save Operating Hours</Button>
        </form>

        <form onSubmit={handleSaveProfile} className="rounded-xl border border-border bg-surface-raised p-6 space-y-4 h-fit">
          <h2 className="text-2xl font-display font-semibold text-text">Admin Profile</h2>
          <FormInput label="Admin Email" value={user?.email || ''} disabled />
          <FormInput
            label="Full Name"
            required
            value={adminProfile.full_name}
            onChange={(e) => setAdminProfile({ ...adminProfile, full_name: e.target.value })}
          />
          <FormInput
            label="Phone"
            value={adminProfile.phone}
            onChange={(e) => setAdminProfile({ ...adminProfile, phone: e.target.value })}
          />
          <Button type="submit" loading={saving}>Update Admin Profile</Button>
        </form>
      </div>
    </div>
  );
}
