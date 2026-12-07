import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Modal } from '../../components/common/DataTable.jsx';
import {
  Button,
  EmptyState,
  FormInput,
  FormTextarea,
  LoadingState,
} from '../../components/common/UiComponents.jsx';
import { useStoreSettings } from '../../context/StoreSettingsContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest } from '../../services/api.js';

export function AboutPage() {
  const { business, operating_hours, content } = useStoreSettings();
  const story = content?.bakery_story;

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-8 py-12 space-y-12">
      <div className="text-center space-y-2 max-w-2xl mx-auto">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
          {story?.subtitle || 'Our Bakery'}
        </p>
        <h1 className="text-4xl sm:text-5xl font-display font-semibold text-text">
          {story?.title || `About ${business?.bakery_name || 'Cream & Crumbs'}`}
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        <div className="md:col-span-5 aspect-[4/3] rounded-2xl border border-border bg-surface overflow-hidden flex items-center justify-center">
          {story?.media_url ? (
            <img src={story.media_url} alt={story.title || 'Bakery'} className="w-full h-full object-cover" />
          ) : (
            <img src="/emblem.png" alt="Cream & Crumbs" className="w-40 h-40 rounded-full bg-white p-2 border border-border object-cover" />
          )}
        </div>
        <div className="md:col-span-7 space-y-4 text-sm sm:text-base text-text-muted leading-relaxed">
          <p>
            {story?.body ||
              business?.brand_description ||
              'Cream & Crumbs is an artisan bakery dedicated to freshly crafted celebration cakes, cupcakes, brownies, and custom designs made to order.'}
          </p>
          {business?.city && (
            <p className="text-sm text-text font-medium">
              Serving customers across {business.city} with Home Delivery and Store Pickup.
            </p>
          )}
        </div>
      </div>

      {operating_hours?.length > 0 && (
        <section className="rounded-2xl border border-border bg-surface-raised p-6 sm:p-8">
          <h2 className="text-2xl font-display font-semibold text-text mb-4">Bakery Hours</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
            {operating_hours.map((h) => (
              <div key={h.day_of_week} className="rounded-lg border border-border bg-page p-3">
                <p className="font-semibold text-text">{h.day_name}</p>
                <p className="text-xs text-text-muted mt-0.5">
                  {h.is_closed ? 'Closed' : `${(h.open_time || '').slice(0, 5)} – ${(h.close_time || '').slice(0, 5)}`}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export function ContactPage() {
  const { business, operating_hours } = useStoreSettings();
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await apiRequest('/store/contact', {
        method: 'POST',
        body: {
          ...form,
          phone: form.phone || null,
          subject: form.subject || null,
        },
      });
      toast.success('Message sent! Our bakery team will get back to you soon.');
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-8 py-12 space-y-10">
      <div className="text-center space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
          Get In Touch
        </p>
        <h1 className="text-4xl font-display font-semibold text-text">Contact Us</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 rounded-2xl border border-border bg-surface-raised p-6 space-y-5 text-sm">
          <h2 className="text-2xl font-display font-semibold text-text">Bakery Details</h2>
          <div className="space-y-3 text-text-muted">
            <p className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-primary mt-0.5 shrink-0" />
              <span>
                {[business?.address_line, business?.city, business?.state, business?.postal_code]
                  .filter(Boolean)
                  .join(', ') || 'Store address will be updated by the bakery owner in Settings.'}
              </span>
            </p>
            <p className="flex items-center gap-3">
              <Phone className="w-4 h-4 text-primary shrink-0" />
              <span>{business?.contact_phone || 'Phone number not yet configured'}</span>
            </p>
            <p className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-primary shrink-0" />
              <span>{business?.contact_email || 'Email not yet configured'}</span>
            </p>
            {operating_hours?.length > 0 && (
              <div className="pt-3 border-t border-border">
                <p className="font-semibold text-text flex items-center gap-2 mb-2">
                  <Clock className="w-4 h-4 text-primary" /> Operating Hours
                </p>
                <div className="space-y-1 text-xs">
                  {operating_hours.map((h) => (
                    <div key={h.day_of_week} className="flex justify-between">
                      <span>{h.day_name}</span>
                      <span>
                        {h.is_closed ? 'Closed' : `${(h.open_time || '').slice(0, 5)} – ${(h.close_time || '').slice(0, 5)}`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 rounded-2xl border border-border bg-surface-raised p-6 space-y-4">
          <h2 className="text-2xl font-display font-semibold text-text">Send an Inquiry</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput label="Your Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <FormInput label="Email Address" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput label="Phone (Optional)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <FormInput label="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Order help / Event catering" />
          </div>
          <FormTextarea label="Message" required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          <Button type="submit" loading={sending}>
            <Send className="w-4 h-4" />
            Send Message
          </Button>
        </form>
      </div>
    </div>
  );
}

export function GalleryStorePage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [collection, setCollection] = useState('');
  const [activeItem, setActiveItem] = useState(null);

  useEffect(() => {
    apiRequest('/store/gallery')
      .then((res) => setItems(res.data || []))
      .finally(() => setLoading(false));
  }, []);

  const collections = useMemo(
    () => [...new Set(items.map((i) => i.collection_name).filter(Boolean))],
    [items]
  );

  const filtered = collection
    ? items.filter((i) => i.collection_name === collection)
    : items;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 py-10 space-y-8">
      <div className="text-center space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
          Curated Showcase
        </p>
        <h1 className="text-4xl font-display font-semibold text-text">Cake Gallery</h1>
      </div>

      {collections.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => setCollection('')}
            className={`px-4 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
              !collection ? 'bg-primary text-footer-text' : 'bg-surface text-text'
            }`}
          >
            All
          </button>
          {collections.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCollection(c)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                collection === c ? 'bg-primary text-footer-text' : 'bg-surface text-text'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <LoadingState />
      ) : filtered.length === 0 ? (
        <EmptyState title="Gallery is empty" description="Bakery creations added in Admin → Gallery will appear here." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveItem(item)}
              className="group text-left rounded-xl border border-border bg-surface-raised overflow-hidden cursor-pointer"
            >
              <div className="aspect-[4/3] overflow-hidden bg-surface">
                <img
                  src={item.image_url}
                  alt={item.caption || item.title || 'Bakery cake creation'}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                />
              </div>
              {(item.caption || item.collection_name) && (
                <div className="p-3.5">
                  {item.collection_name && (
                    <p className="text-[10px] uppercase tracking-wider font-semibold text-accent">
                      {item.collection_name}
                    </p>
                  )}
                  {item.caption && <p className="text-sm text-text mt-0.5">{item.caption}</p>}
                </div>
              )}
            </button>
          ))}
        </div>
      )}

      <Modal open={Boolean(activeItem)} onClose={() => setActiveItem(null)} title={activeItem?.collection_name || 'Cake Creation'} maxWidth="max-w-2xl">
        {activeItem && (
          <div className="space-y-3">
            <img src={activeItem.image_url} alt={activeItem.caption || 'Cake'} className="w-full max-h-[70vh] object-contain rounded-xl" />
            {activeItem.caption && <p className="text-sm text-text-muted">{activeItem.caption}</p>}
          </div>
        )}
      </Modal>
    </div>
  );
}

export function BlogPage() {
  const { content } = useStoreSettings();
  const journal = content?.bakery_journal || content?.blog_featured;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-6">
      <div className="text-center space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
          Stories &amp; Celebration Ideas
        </p>
        <h1 className="text-4xl font-display font-semibold text-text">Bakery Journal</h1>
      </div>
      {journal?.body ? (
        <article className="rounded-2xl border border-border bg-surface-raised p-6 sm:p-8 space-y-3">
          <h2 className="text-2xl font-display font-semibold text-text">{journal.title}</h2>
          <p className="text-sm sm:text-base text-text-muted whitespace-pre-line leading-relaxed">
            {journal.body}
          </p>
        </article>
      ) : (
        <EmptyState
          title="No journal articles published yet"
          description="Seasonal baking notes and celebration guides will appear here once published by the bakery."
        />
      )}
    </div>
  );
}

export function FaqPage() {
  const { delivery, pickup, content } = useStoreSettings();
  const faqContent = content?.faq;
  const faqs = [
    {
      q: 'What fulfilment options are available?',
      a: `We support ${delivery?.is_enabled !== false ? 'Home Delivery' : ''}${delivery?.is_enabled !== false && pickup?.is_enabled !== false ? ' and ' : ''}${pickup?.is_enabled !== false ? 'Store Pickup' : ''}.`,
    },
    {
      q: 'How do customised cake requests work?',
      a: 'You can submit your preferred flavour, size, theme, message, and a reference photo on the Custom Cakes page. Our bakery team reviews feasibility and provides a quotation.',
    },
    {
      q: 'How far in advance should I order?',
      a: `Standard preparation lead time is ${delivery?.default_prep_time_hours ?? 24} hour(s) for delivery and ${pickup?.default_prep_time_hours ?? 4} hour(s) for pickup, subject to product preparation times.`,
    },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-8">
      <div className="text-center space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Help Center</p>
        <h1 className="text-4xl font-display font-semibold text-text">Frequently Asked Questions</h1>
      </div>

      <div className="space-y-3">
        {faqs.map((item) => (
          <details key={item.q} className="rounded-xl border border-border bg-surface-raised p-5">
            <summary className="font-semibold text-sm text-text cursor-pointer">{item.q}</summary>
            <p className="text-sm text-text-muted mt-2 leading-relaxed">{item.a}</p>
          </details>
        ))}
      </div>

      {faqContent?.body && (
        <div className="rounded-xl border border-border bg-surface-raised p-6 text-sm text-text-muted whitespace-pre-line">
          {faqContent.body}
        </div>
      )}
    </div>
  );
}

const POLICY_TITLES = {
  shipping: 'Shipping & Delivery Policy',
  refund: 'Refund & Cancellation Policy',
  privacy: 'Privacy Policy',
  terms: 'Terms & Conditions',
};

export function PolicyPage() {
  const { type } = useParams();
  const { content, business, delivery, pickup } = useStoreSettings();
  const key = `policies_${type}`;
  const entry = content?.[key];
  const title = entry?.title || POLICY_TITLES[type] || 'Store Policy';

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-6">
      <h1 className="text-4xl font-display font-semibold text-text">{title}</h1>
      <div className="rounded-2xl border border-border bg-surface-raised p-6 sm:p-8 text-sm text-text-muted leading-relaxed space-y-4">
        {entry?.body ? (
          <p className="whitespace-pre-line">{entry.body}</p>
        ) : (
          <p>
            Official {title.toLowerCase()} details for {business?.bakery_name || 'Cream & Crumbs'} can be updated anytime via Admin → Banners &amp; Content.
          </p>
        )}

        {type === 'shipping' && (
          <div className="pt-4 border-t border-border text-xs space-y-1">
            {delivery?.operating_city && <p><strong>Delivery City:</strong> {delivery.operating_city}</p>}
            {pickup?.pickup_address && <p><strong>Pickup Address:</strong> {pickup.pickup_address}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
