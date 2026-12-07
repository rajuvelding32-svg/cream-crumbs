import { CakeSlice, CheckCircle2, Heart, Minus, Plus, ShoppingBag, ZoomIn } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Modal } from '../../components/common/DataTable.jsx';
import {
  Button,
  ErrorState,
  FormInput,
  FormSelect,
  FormTextarea,
  LoadingState,
} from '../../components/common/UiComponents.jsx';
import { ProductCard, ReviewStars } from '../../components/store/StoreCards.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useStoreSettings } from '../../context/StoreSettingsContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useWishlist } from '../../context/WishlistContext.jsx';
import { apiRequest, formatCurrency, formatDateOnly } from '../../services/api.js';

export function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { isAuthenticated } = useAuth();
  const { business, default_tax } = useStoreSettings();
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeImage, setActiveImage] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [selectedOptions, setSelectedOptions] = useState({});
  const [customMessage, setCustomMessage] = useState('');
  const [quantity, setQuantity] = useState(1);

  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', review_text: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  const symbol = business?.currency_symbol || '₹';

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(`/store/products/${slug}`);
      setDetail(res.data);
      const variants = res.data?.product?.variants || [];
      const defVar = variants.find((v) => v.is_default) || variants[0];
      setSelectedVariantId(defVar?.id || '');
      setActiveImage(0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const product = detail?.product;
  const images = product?.images || [];
  const variants = product?.variants || [];
  const optionGroups = product?.option_groups || [];

  const selectedVariant = useMemo(
    () => variants.find((v) => v.id === selectedVariantId) || null,
    [variants, selectedVariantId]
  );

  const chosenOptionObjects = useMemo(() => {
    const chosen = [];
    for (const grp of optionGroups) {
      const selIds = selectedOptions[grp.id] || [];
      for (const opt of grp.options || []) {
        if (selIds.includes(opt.id)) {
          chosen.push({
            option_id: opt.id,
            group_name: grp.name,
            label: opt.label,
            price_adjustment: Number(opt.price_adjustment || 0),
          });
        }
      }
    }
    return chosen;
  }, [optionGroups, selectedOptions]);

  const unitPrice = useMemo(() => {
    if (!product) return 0;
    const base = selectedVariant
      ? Number(selectedVariant.selling_price)
      : Number(product.discount_price ?? product.base_price ?? 0);
    const extra = chosenOptionObjects.reduce((s, o) => s + o.price_adjustment, 0);
    return Math.max(0, base + extra);
  }, [product, selectedVariant, chosenOptionObjects]);

  const mrpPrice = selectedVariant?.mrp
    ? Number(selectedVariant.mrp)
    : product?.mrp
    ? Number(product.mrp)
    : product?.discount_price && !selectedVariant
    ? Number(product.base_price)
    : null;

  const currentInventory = useMemo(() => {
    if (!product?.inventory?.length) return null;
    return (
      product.inventory.find((i) => i.variant_id === (selectedVariant?.id || null)) ||
      product.inventory.find((i) => !i.variant_id) ||
      null
    );
  }, [product, selectedVariant]);

  const isOutOfStock =
    product?.is_available === false ||
    (currentInventory &&
      currentInventory.track_inventory &&
      !currentInventory.allow_negative_stock &&
      Number(currentInventory.stock_quantity) <= 0);

  const toggleOption = (group, optionId) => {
    setSelectedOptions((prev) => {
      const current = prev[group.id] || [];
      if (group.allow_multiple) {
        return {
          ...prev,
          [group.id]: current.includes(optionId)
            ? current.filter((x) => x !== optionId)
            : [...current, optionId],
        };
      }
      return {
        ...prev,
        [group.id]: current.includes(optionId) ? [] : [optionId],
      };
    });
  };

  const handleAddToCart = () => {
    if (!product || isOutOfStock) return;
    for (const grp of optionGroups) {
      if (grp.is_required && !(selectedOptions[grp.id]?.length > 0)) {
        toast.error(`Please select an option for "${grp.name}".`);
        return;
      }
    }
    addItem({
      product,
      variant: selectedVariant,
      selectedOptions: chosenOptionObjects,
      customMessage: customMessage.trim(),
      quantity,
    });
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setSubmittingReview(true);
    try {
      await apiRequest('/customer/reviews', {
        method: 'POST',
        body: {
          product_id: product.id,
          rating: Number(reviewForm.rating),
          title: reviewForm.title || null,
          review_text: reviewForm.review_text,
        },
      });
      toast.success('Thank you for your review!');
      setReviewForm({ rating: 5, title: '', review_text: '' });
      loadProduct();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <div className="max-w-[1280px] mx-auto px-4 py-12"><LoadingState /></div>;
  if (error || !product) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-12">
        <ErrorState message={error || 'Product not found'} onRetry={loadProduct} />
      </div>
    );
  }

  const taxCfg = product.tax_config || default_tax;
  const totalTaxPct = taxCfg
    ? Number(taxCfg.cgst_rate || 0) + Number(taxCfg.sgst_rate || 0) + Number(taxCfg.igst_rate || 0)
    : 0;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 py-10 space-y-14">
      <nav aria-label="Breadcrumb" className="text-xs text-text-muted flex items-center gap-2">
        <Link to="/" className="hover:text-text">Home</Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-text">Shop</Link>
        {product.category && (
          <>
            <span>/</span>
            <Link to={`/category/${product.category.slug}`} className="hover:text-text">
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-text font-medium">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Image Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-border bg-surface">
            {images[activeImage]?.image_url ? (
              <img
                src={images[activeImage].image_url}
                alt={images[activeImage].alt_text || product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-primary/35">
                <CakeSlice className="w-16 h-16" strokeWidth={1.25} />
              </div>
            )}
            {images[activeImage]?.image_url && (
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Zoom product image"
                className="absolute bottom-3 right-3 p-2.5 rounded-full bg-surface-raised/90 border border-border text-text hover:bg-white cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            )}
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-5 gap-2.5">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`aspect-square rounded-lg overflow-hidden border-2 cursor-pointer ${
                    idx === activeImage ? 'border-primary' : 'border-border'
                  }`}
                >
                  <img
                    src={img.image_url}
                    alt={img.alt_text || `${product.name} ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info & Options */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              {product.category?.name}
            </p>
            <h1 className="text-3xl sm:text-4xl font-display font-semibold text-text mt-1">
              {product.name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-4">
              {detail.rating_summary?.count > 0 && (
                <ReviewStars
                  rating={detail.rating_summary.average}
                  count={detail.rating_summary.count}
                />
              )}
              {(selectedVariant?.sku || product.sku) && (
                <span className="text-xs text-text-muted">
                  SKU: {selectedVariant?.sku || product.sku}
                </span>
              )}
              <span className={`text-xs font-semibold ${isOutOfStock ? 'text-error' : 'text-success'}`}>
                {isOutOfStock ? 'Currently Out of Stock' : 'Available to Order'}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-surface p-4 flex flex-wrap items-baseline gap-3">
            <span className="text-2xl sm:text-3xl font-display font-semibold text-text">
              {formatCurrency(unitPrice, symbol)}
            </span>
            {mrpPrice && mrpPrice > unitPrice && (
              <>
                <span className="text-sm line-through text-text-muted">
                  {formatCurrency(mrpPrice, symbol)}
                </span>
                <span className="text-xs font-semibold text-success">
                  Save {Math.round(((mrpPrice - unitPrice) / mrpPrice) * 100)}%
                </span>
              </>
            )}
            <span className="text-xs text-text-muted ml-auto">
              {totalTaxPct > 0
                ? `${taxCfg.tax_mode === 'inclusive' ? 'Incl.' : 'Excl.'} ${totalTaxPct}% GST`
                : 'GST calculated at checkout'}
            </span>
          </div>

          {(product.full_description || product.short_description) && (
            <p className="text-sm text-text-muted leading-relaxed">
              {product.full_description || product.short_description}
            </p>
          )}

          {/* Variants */}
          {variants.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-text">
                Select Size / Flavour Variant
              </p>
              <div className="flex flex-wrap gap-2">
                {variants.map((v) => {
                  const selected = v.id === selectedVariantId;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`px-4 py-2 rounded-full border text-sm font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'bg-primary text-footer-text border-primary'
                          : 'bg-surface-raised text-text border-border hover:border-primary'
                      }`}
                    >
                      {v.variant_name} · {formatCurrency(v.selling_price, symbol)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Option Groups (Toppings, Designs, etc.) */}
          {optionGroups.map((grp) => (
            <div key={grp.id} className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-text">
                {grp.name} {grp.is_required ? '*' : '(Optional)'}
              </p>
              <div className="flex flex-wrap gap-2">
                {(grp.options || []).map((opt) => {
                  const active = (selectedOptions[grp.id] || []).includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleOption(grp, opt.id)}
                      className={`px-3.5 py-1.5 rounded-full border text-xs font-medium cursor-pointer ${
                        active
                          ? 'bg-primary text-footer-text border-primary'
                          : 'bg-surface-raised text-text border-border hover:border-primary'
                      }`}
                    >
                      {opt.label}
                      {Number(opt.price_adjustment) !== 0 && ` (+${formatCurrency(opt.price_adjustment, symbol)})`}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {(product.product_type === 'customizable' || product.product_type === 'both') && (
            <FormInput
              label="Personalised Cake Message (Optional)"
              placeholder="e.g., Happy Birthday Aarav!"
              maxLength={120}
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
            />
          )}

          {/* Quantity & Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center border border-border rounded-full bg-surface-raised h-11">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-10 h-full flex items-center justify-center hover:text-primary cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-3 text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                className="w-10 h-full flex items-center justify-center hover:text-primary cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <Button
              size="lg"
              className="flex-1 min-w-44"
              disabled={isOutOfStock}
              onClick={handleAddToCart}
            >
              <ShoppingBag className="w-4 h-4" />
              {isOutOfStock ? 'Unavailable' : 'Add to Cart'}
            </Button>

            <Button
              variant="secondary"
              size="lg"
              onClick={() => toggleWishlist(product.id, () => navigate('/login'))}
              aria-label="Toggle wishlist"
            >
              <Heart className={`w-4 h-4 ${isWishlisted(product.id) ? 'fill-error text-error' : ''}`} />
            </Button>
          </div>

          {/* Preparation, Ingredients, Allergens */}
          <div className="rounded-xl border border-border bg-surface-raised p-4 space-y-2 text-xs text-text-muted">
            <p>
              <strong className="text-text">Preparation Lead Time:</strong> Minimum {product.prep_time_hours} hour(s)
              {product.is_eggless_available ? ' · Eggless option available' : ''}
            </p>
            {product.ingredients && (
              <p><strong className="text-text">Ingredients:</strong> {product.ingredients}</p>
            )}
            {product.allergen_info && (
              <p><strong className="text-text">Allergen Notice:</strong> {product.allergen_info}</p>
            )}
          </div>
        </div>
      </div>

      {/* Ratings & Reviews */}
      <section className="pt-8 border-t border-border grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-2xl font-display font-semibold text-text">
            Customer Reviews ({detail.reviews?.length || 0})
          </h2>
          {!detail.reviews?.length ? (
            <p className="text-sm text-text-muted">No reviews for this product yet.</p>
          ) : (
            <div className="space-y-3">
              {detail.reviews.map((rev) => (
                <div key={rev.id} className="rounded-xl border border-border bg-surface-raised p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <ReviewStars rating={rev.rating} />
                    <span className="text-xs text-text-muted">{formatDateOnly(rev.created_at)}</span>
                  </div>
                  {rev.title && <p className="font-semibold text-sm text-text">{rev.title}</p>}
                  <p className="text-sm text-text-muted">{rev.review_text}</p>
                  <div className="flex items-center gap-2 text-xs text-text-muted">
                    <span className="font-medium text-text">{rev.customer?.full_name || 'Customer'}</span>
                    {rev.is_verified_purchase && (
                      <span className="inline-flex items-center gap-1 text-success font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Verified Purchase
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-xl border border-border bg-surface-raised p-6 space-y-4">
            <h3 className="text-xl font-display font-semibold text-text">Write a Review</h3>
            {!isAuthenticated ? (
              <div className="space-y-3 text-sm text-text-muted">
                <p>Sign in with your customer account to rate and review this product.</p>
                <Link to="/login">
                  <Button variant="secondary" size="sm">Sign In to Review</Button>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmitReview} className="space-y-3">
                <FormSelect
                  label="Rating"
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
                >
                  <option value={5}>5 Stars — Excellent</option>
                  <option value={4}>4 Stars — Very Good</option>
                  <option value={3}>3 Stars — Good</option>
                  <option value={2}>2 Stars — Fair</option>
                  <option value={1}>1 Star — Poor</option>
                </FormSelect>
                <FormInput
                  label="Title (Optional)"
                  value={reviewForm.title}
                  onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                  placeholder="Summary of your experience"
                />
                <FormTextarea
                  label="Your Review"
                  required
                  value={reviewForm.review_text}
                  onChange={(e) => setReviewForm({ ...reviewForm, review_text: e.target.value })}
                  placeholder="Share how the cake tasted and looked..."
                />
                <Button type="submit" loading={submittingReview}>Submit Review</Button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {detail.related_products?.length > 0 && (
        <section className="pt-8 border-t border-border space-y-5">
          <h2 className="text-2xl font-display font-semibold text-text">You May Also Like</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {detail.related_products.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}

      <Modal open={zoomOpen} onClose={() => setZoomOpen(false)} title={product.name} maxWidth="max-w-3xl">
        {images[activeImage]?.image_url && (
          <img
            src={images[activeImage].image_url}
            alt={product.name}
            className="w-full max-h-[75vh] object-contain rounded-xl"
          />
        )}
      </Modal>
    </div>
  );
}
