import { ArrowRight, Award, CakeSlice, HeartHandshake, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, EmptyState, LoadingState } from '../../components/common/UiComponents.jsx';
import { CategoryTile, ProductCard, ReviewStars } from '../../components/store/StoreCards.jsx';
import { useStoreSettings } from '../../context/StoreSettingsContext.jsx';
import { apiRequest } from '../../services/api.js';

export function HomePage() {
  const { business, categories, banners, content } = useStoreSettings();
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest('/store/products?featured=true&limit=5').catch(() => ({ data: [] })),
      apiRequest('/store/products?sort=popularity&limit=5').catch(() => ({ data: [] })),
      apiRequest('/store/products?sort=newest&limit=4').catch(() => ({ data: [] })),
      apiRequest('/store/testimonials').catch(() => ({ data: [] })),
      apiRequest('/store/gallery').catch(() => ({ data: [] })),
    ]).then(([featRes, bestRes, newRes, testRes, galRes]) => {
      if (!active) return;
      setFeaturedProducts(featRes.data || []);
      setBestSellers(bestRes.data || []);
      setNewArrivals(newRes.data || []);
      setTestimonials(testRes.data || []);
      setGallery((galRes.data || []).slice(0, 6));
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const topCategories = (categories || []).filter((c) => !c.parent_id);
  const heroBanner = (banners || []).find((b) => b.placement === 'hero') || banners?.[0];
  const promoBanners = (banners || []).filter((b) => b.placement === 'promotional');
  const heroCopy = content?.hero_intro;
  const storyCopy = content?.bakery_story;
  const displayPopular = featuredProducts.length > 0 ? featuredProducts : bestSellers;

  return (
    <div>
      {/* Editorial Split Hero */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 py-10 sm:py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-5 space-y-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
              {heroCopy?.subtitle || business?.tagline || 'Artisan Cake & Dessert Studio'}
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-semibold leading-[1.03] text-text">
              {heroBanner?.title ||
                heroCopy?.title ||
                'Handcrafted cakes for every moment worth celebrating.'}
            </h1>
            <p className="text-base text-text-muted leading-relaxed max-w-lg">
              {heroBanner?.subtitle ||
                heroCopy?.body ||
                business?.brand_description ||
                'Freshly baked birthday cakes, tiered wedding centrepieces, cupcakes, brownies, and custom designs made to order.'}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link to={heroBanner?.cta_destination || '/shop'}>
                <Button size="lg">{heroBanner?.cta_label || 'Shop Now'}</Button>
              </Link>
              <Link to="/custom-cakes">
                <Button variant="secondary" size="lg">
                  Explore Custom Cakes
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-border">
              <div className="space-y-1">
                <Sparkles className="w-4 h-4 text-accent" strokeWidth={1.75} />
                <p className="text-xs font-semibold text-text">Freshly Baked</p>
                <p className="text-[11px] text-text-muted">Prepared to order</p>
              </div>
              <div className="space-y-1">
                <HeartHandshake className="w-4 h-4 text-accent" strokeWidth={1.75} />
                <p className="text-xs font-semibold text-text">Custom Designs</p>
                <p className="text-[11px] text-text-muted">Upload your reference</p>
              </div>
              <div className="space-y-1">
                <Award className="w-4 h-4 text-accent" strokeWidth={1.75} />
                <p className="text-xs font-semibold text-text">Delivery &amp; Pickup</p>
                <p className="text-[11px] text-text-muted">Flexible city slots</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-border bg-surface relative">
              {heroBanner?.desktop_image_url ? (
                <img
                  src={heroBanner.desktop_image_url}
                  alt={heroBanner.title || 'Cream & Crumbs signature cake'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-surface to-surface-raised">
                  <img
                    src="/emblem.png"
                    alt="Cream & Crumbs Emblem"
                    className="w-36 h-36 rounded-full object-cover border border-border bg-white shadow-sm mb-4"
                  />
                  <p className="font-display text-2xl font-semibold text-text">
                    {business?.bakery_name || 'Cream & Crumbs'}
                  </p>
                  <p className="text-xs text-text-muted mt-1 max-w-xs">
                    Upload a hero banner in Admin → Banners &amp; Content to showcase your signature cake photograph here.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Promotional Banners */}
      {promoBanners.length > 0 && (
        <section className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 pb-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {promoBanners.map((banner) => (
              <div
                key={banner.id}
                className="rounded-2xl border border-border bg-surface p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6 justify-between"
              >
                <div className="space-y-2">
                  <h2 className="text-2xl font-display font-semibold text-text">{banner.title}</h2>
                  {banner.subtitle && <p className="text-sm text-text-muted">{banner.subtitle}</p>}
                  {banner.cta_destination && (
                    <Link to={banner.cta_destination} className="inline-block pt-1">
                      <Button size="sm">{banner.cta_label || 'Explore Offer'}</Button>
                    </Link>
                  )}
                </div>
                {banner.desktop_image_url && (
                  <img
                    src={banner.desktop_image_url}
                    alt={banner.title}
                    loading="lazy"
                    className="w-36 h-28 rounded-xl object-cover border border-border shrink-0"
                  />
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Shop by Category (All 7 main groups) */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 py-12">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
              Find Something Special
            </p>
            <h2 className="text-3xl sm:text-4xl font-display font-semibold text-text mt-1">
              Shop by Category
            </h2>
          </div>
          <Link to="/shop" className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1">
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {topCategories.map((cat) => (
            <CategoryTile key={cat.id} category={cat} />
          ))}
        </div>
      </section>

      {/* Featured & Best Sellers */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 py-12">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
              Crafted Daily
            </p>
            <h2 className="text-3xl sm:text-4xl font-display font-semibold text-text mt-1">
              Featured &amp; Best Sellers
            </h2>
          </div>
          <Link to="/shop?sort=popularity" className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1">
            Explore menu <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <LoadingState label="Loading bakery menu..." />
        ) : displayPopular.length === 0 ? (
          <EmptyState
            title="Menu items coming soon"
            description="Products added in the Admin Panel will appear here automatically."
            action={
              <Link to="/custom-cakes">
                <Button variant="secondary">Request a Custom Cake</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
            {displayPopular.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* New Arrivals (shown if products exist) */}
      {newArrivals.length > 0 && (
        <section className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 py-10">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
                Fresh From the Oven
              </p>
              <h2 className="text-3xl font-display font-semibold text-text mt-1">
                New Arrivals
              </h2>
            </div>
            <Link to="/shop?sort=newest" className="text-sm font-medium text-primary hover:underline">
              See newest
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Custom Cake Promotion + Brand Story */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 py-12 space-y-12">
        <div className="rounded-2xl border border-border bg-surface p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
              Made Just For Your Celebration
            </p>
            <h2 className="text-3xl sm:text-4xl font-display font-semibold text-text">
              Have a Custom Cake Design in Mind?
            </h2>
            <p className="text-sm sm:text-base text-text-muted leading-relaxed">
              Choose your flavour, size, theme, toppings, and personalised message — and upload a reference photo so our bakers can review and quote your bespoke cake.
            </p>
            <Link to="/custom-cakes" className="inline-block pt-1">
              <Button size="lg">
                Request a Custom Cake <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
          <div className="rounded-xl bg-surface-raised border border-border p-6 grid grid-cols-2 gap-4 text-sm">
            <div className="space-y-1">
              <CakeSlice className="w-5 h-5 text-primary" />
              <p className="font-semibold">Flavour &amp; Sponge</p>
              <p className="text-xs text-text-muted">Tailored to your celebration</p>
            </div>
            <div className="space-y-1">
              <Sparkles className="w-5 h-5 text-primary" />
              <p className="font-semibold">Reference Upload</p>
              <p className="text-xs text-text-muted">Share inspiration photos directly</p>
            </div>
            <div className="space-y-1">
              <Award className="w-5 h-5 text-primary" />
              <p className="font-semibold">Owner Reviewed</p>
              <p className="text-xs text-text-muted">Confirmed pricing &amp; lead time</p>
            </div>
            <div className="space-y-1">
              <HeartHandshake className="w-5 h-5 text-primary" />
              <p className="font-semibold">Delivery or Pickup</p>
              <p className="text-xs text-text-muted">Flexible city scheduling</p>
            </div>
          </div>
        </div>

        {/* Brand Story */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 aspect-[4/3] rounded-2xl border border-border bg-surface overflow-hidden flex items-center justify-center">
            {storyCopy?.media_url ? (
              <img
                src={storyCopy.media_url}
                alt={storyCopy.title || 'Our Bakery Story'}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src="/emblem.png"
                alt="Cream & Crumbs"
                className="w-40 h-40 rounded-full object-cover bg-white p-2 border border-border"
              />
            )}
          </div>
          <div className="lg:col-span-7 space-y-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
              {storyCopy?.subtitle || 'Our Bakery Story'}
            </p>
            <h2 className="text-3xl sm:text-4xl font-display font-semibold text-text">
              {storyCopy?.title || `Baked with warmth at ${business?.bakery_name || 'Cream & Crumbs'}`}
            </h2>
            <p className="text-sm sm:text-base text-text-muted leading-relaxed">
              {storyCopy?.body ||
                business?.brand_description ||
                'Every cake and dessert is prepared in small batches with careful attention to flavour, texture, and presentation.'}
            </p>
            <Link to="/about" className="inline-block pt-1">
              <Button variant="secondary">Read Our Story</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Genuine Customer Testimonials (only rendered from real DB reviews) */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 py-12">
        <div className="mb-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
            Verified Feedback
          </p>
          <h2 className="text-3xl font-display font-semibold text-text mt-1">
            Customer Reviews
          </h2>
        </div>

        {testimonials.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface-raised p-8 text-center">
            <p className="text-sm text-text-muted">
              No customer reviews have been published yet. Verified customers can rate and review products directly on each product page.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {testimonials.slice(0, 3).map((rev) => (
              <div key={rev.id} className="rounded-xl border border-border bg-surface-raised p-6 space-y-3">
                <ReviewStars rating={rev.rating} />
                {rev.title && <h3 className="font-semibold text-sm text-text">{rev.title}</h3>}
                <p className="text-sm text-text-muted leading-relaxed">&ldquo;{rev.review_text}&rdquo;</p>
                <div className="pt-2 border-t border-border/60 text-xs text-text-muted flex items-center justify-between">
                  <span className="font-medium text-text">
                    {rev.customer?.full_name || 'Verified Customer'}
                  </span>
                  {rev.product?.name && <span>{rev.product.name}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Gallery Preview */}
      {gallery.length > 0 && (
        <section className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 py-10">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
                Bakery Showcase
              </p>
              <h2 className="text-3xl font-display font-semibold text-text mt-1">
                From Our Kitchen
              </h2>
            </div>
            <Link to="/gallery" className="text-sm font-medium text-primary hover:underline">
              View gallery
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {gallery.map((item) => (
              <Link key={item.id} to="/gallery" className="aspect-square rounded-xl overflow-hidden border border-border bg-surface">
                <img
                  src={item.image_url}
                  alt={item.caption || item.title || 'Bakery gallery creation'}
                  loading="lazy"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
