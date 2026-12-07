import { CheckCircle2, ImagePlus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Button,
  FormInput,
  FormSelect,
  FormTextarea,
} from '../../components/common/UiComponents.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest } from '../../services/api.js';

export function CustomCakePage() {
  const { isAuthenticated, user } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    cake_type: 'Birthday Cake',
    flavour: 'Belgian Chocolate',
    size_label: '1 kg',
    design_theme: '',
    toppings: '',
    personalised_message: '',
    preferred_date: '',
    fulfilment_method: 'store_pickup',
    contact_name: user?.full_name || '',
    contact_phone: user?.phone || '',
    extra_notes: '',
  });
  const [referenceFile, setReferenceFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.info('Please sign in first to submit a custom cake request.');
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (referenceFile) {
        fd.append('reference_image', referenceFile);
      }
      const res = await apiRequest('/customer/custom-cakes', {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      setSubmittedOrder(res.data.order);
      toast.success('Custom cake request submitted!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <CheckCircle2 className="w-12 h-12 text-success mx-auto" />
        <h1 className="text-4xl font-display font-semibold text-text">
          Custom Cake Request Received
        </h1>
        <p className="text-sm text-text-muted">
          Reference Number: <strong className="text-text">{submittedOrder.order_number}</strong>.
          Our bakery owner will review your design and reference photo and update your quotation before confirmation.
        </p>
        <div className="pt-4 flex justify-center gap-3">
          <Link to={`/account/orders/${submittedOrder.id}`}>
            <Button>Track Request Status</Button>
          </Link>
          <Button variant="secondary" onClick={() => setSubmittedOrder(null)}>
            Submit Another Request
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-12 space-y-8">
      <div className="text-center space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
          Bespoke Creations
        </p>
        <h1 className="text-4xl sm:text-5xl font-display font-semibold text-text">
          Request a Customised Cake
        </h1>
        <p className="text-sm text-text-muted max-w-xl mx-auto">
          Share your desired flavour, size, theme, toppings, and a reference cake photo. Pricing is reviewed and quoted individually by our bakery team.
        </p>
      </div>

      {!isAuthenticated && (
        <div className="rounded-xl border border-border bg-surface p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-text">
            Please sign in or register so you can upload a reference photo and track your quotation.
          </p>
          <Link to="/login" state={{ from: { pathname: '/custom-cakes' } }}>
            <Button size="sm">Sign In to Continue</Button>
          </Link>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-border bg-surface-raised p-6 sm:p-8 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormSelect
            label="Cake Occasion / Type"
            value={form.cake_type}
            onChange={(e) => setForm({ ...form, cake_type: e.target.value })}
          >
            <option value="Birthday Cake">Birthday Cake</option>
            <option value="Wedding Cake">Wedding Cake</option>
            <option value="Anniversary Cake">Anniversary Cake</option>
            <option value="Photo Cake">Photo Cake</option>
            <option value="Theme Cake">Theme / Designer Cake</option>
          </FormSelect>
          <FormInput
            label="Preferred Flavour"
            required
            placeholder="e.g., Chocolate Truffle, Red Velvet"
            value={form.flavour}
            onChange={(e) => setForm({ ...form, flavour: e.target.value })}
          />
          <FormInput
            label="Size / Weight"
            required
            placeholder="e.g., 1 kg, 2 kg, 2-Tier"
            value={form.size_label}
            onChange={(e) => setForm({ ...form, size_label: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormInput
            label="Design or Theme"
            required
            placeholder="e.g., Pastel floral, minimalist gold drip"
            value={form.design_theme}
            onChange={(e) => setForm({ ...form, design_theme: e.target.value })}
          />
          <FormInput
            label="Toppings (comma-separated)"
            placeholder="e.g., Fresh strawberries, macarons"
            value={form.toppings}
            onChange={(e) => setForm({ ...form, toppings: e.target.value })}
          />
        </div>

        <FormInput
          label="Personalised Message on Cake"
          placeholder="e.g., Happy Anniversary Mom & Dad"
          value={form.personalised_message}
          onChange={(e) => setForm({ ...form, personalised_message: e.target.value })}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormInput
            label="Preferred Delivery / Pickup Date"
            type="date"
            required
            min={new Date().toISOString().slice(0, 10)}
            value={form.preferred_date}
            onChange={(e) => setForm({ ...form, preferred_date: e.target.value })}
          />
          <FormSelect
            label="Fulfilment Preference"
            value={form.fulfilment_method}
            onChange={(e) => setForm({ ...form, fulfilment_method: e.target.value })}
          >
            <option value="store_pickup">Store Pickup</option>
            <option value="home_delivery">Home Delivery</option>
          </FormSelect>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormInput
            label="Your Name"
            required
            value={form.contact_name}
            onChange={(e) => setForm({ ...form, contact_name: e.target.value })}
          />
          <FormInput
            label="Phone Number"
            required
            value={form.contact_phone}
            onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="custom-ref-upload" className="text-xs font-semibold uppercase tracking-wide text-text">
            Reference Cake Photo (Optional, JPEG/PNG/WebP up to 8 MB)
          </label>
          <label
            htmlFor="custom-ref-upload"
            className="flex items-center gap-3 rounded-xl border border-dashed border-input-border bg-page px-4 py-4 cursor-pointer hover:border-primary"
          >
            <ImagePlus className="w-5 h-5 text-primary shrink-0" />
            <span className="text-sm text-text-muted">
              {referenceFile ? referenceFile.name : 'Choose a reference image from your device'}
            </span>
          </label>
          <input
            id="custom-ref-upload"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setReferenceFile(e.target.files?.[0] || null)}
            className="hidden"
          />
        </div>

        <FormTextarea
          label="Additional Instructions & Dietary Notes"
          value={form.extra_notes}
          onChange={(e) => setForm({ ...form, extra_notes: e.target.value })}
          placeholder="Eggless preference, colour palette, allergies, or serving count..."
        />

        <Button type="submit" size="lg" className="w-full" loading={submitting} disabled={!isAuthenticated}>
          Submit Custom Cake Request
        </Button>
      </form>
    </div>
  );
}
