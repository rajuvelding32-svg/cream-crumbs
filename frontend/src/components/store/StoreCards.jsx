import { ArrowRight, CakeSlice, Heart, ShoppingBag, Star } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext.jsx';
import { useStoreSettings } from '../../context/StoreSettingsContext.jsx';
import { useWishlist } from '../../context/WishlistContext.jsx';
import { formatCurrency } from '../../services/api.js';

export function ReviewStars({ rating = 0, count = null }) {
  const rounded = Math.round(Number(rating || 0));
  return (
    <div className="inline-flex items-center gap-1" aria-label={`Rated ${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`w-3.5 h-3.5 ${
            star <= rounded ? 'fill-accent text-accent' : 'text-border'
          }`}
        />
      ))}
      {count !== null && (
        <span className="text-xs text-text-muted ml-1">({count})</span>
      )}
    </div>
  );
}

export function CategoryTile({ category }) {
  return (
    <Link
      to={`/category/${category.slug}`}
      className="group rounded-xl border border-border bg-surface overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
    >
      <div className="aspect-[4/3] overflow-hidden bg-surface-raised">
        {category.image_url ? (
          <img
            src={category.image_url}
            alt={category.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-103"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-primary/40">
            <CakeSlice className="w-10 h-10" strokeWidth={1.25} />
          </div>
        )}
      </div>
      <div className="p-3.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-sans text-sm font-semibold text-text truncate">{category.name}</h3>
          {category.product_count !== undefined && (
            <p className="text-xs text-text-muted">{category.product_count} item(s)</p>
          )}
        </div>
        <ArrowRight className="w-4 h-4 text-primary shrink-0 transition-transform group-hover:translate-x-0.5" />
      </div>
    </Link>
  );
}

export function ProductCard({ product }) {
  const { business } = useStoreSettings();
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const navigate = useNavigate();

  const symbol = business?.currency_symbol || '₹';
  const primaryImage =
    (product.images || []).find((i) => i.is_primary)?.image_url ||
    product.images?.[0]?.image_url ||
    null;

  const sellingPrice = Number(product.discount_price ?? product.base_price ?? 0);
  const mrpPrice = product.mrp ? Number(product.mrp) : product.discount_price ? Number(product.base_price) : null;
  const discountPct =
    mrpPrice && mrpPrice > sellingPrice
      ? Math.round(((mrpPrice - sellingPrice) / mrpPrice) * 100)
      : 0;

  const badgeText = product.is_featured
    ? 'Bestseller'
    : product.is_eggless_available
    ? 'Eggless Option'
    : product.product_type === 'customizable'
    ? 'Custom'
    : null;

  const wishlisted = isWishlisted(product.id);
  const unavailable = product.is_available === false || product.in_stock === false;

  const handleQuickAdd = (e) => {
    e.preventDefault();
    if (unavailable) return;
    const defaultVariant =
      (product.variants || []).find((v) => v.is_default) || product.variants?.[0] || null;
    addItem({ product, variant: defaultVariant, quantity: 1 });
  };

  return (
    <article className="group rounded-xl border border-border bg-surface-raised p-3 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5">
      <div>
        <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-surface mb-3">
          <Link to={`/product/${product.slug}`} className="block w-full h-full">
            {primaryImage ? (
              <img
                src={primaryImage}
                alt={product.name}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-103"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-primary/35">
                <CakeSlice className="w-10 h-10" strokeWidth={1.25} />
              </div>
            )}
          </Link>

          {badgeText && (
            <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-surface/95 border border-border text-[11px] font-medium text-text">
              {badgeText}
            </span>
          )}

          <button
            type="button"
            onClick={() => toggleWishlist(product.id, () => navigate('/login'))}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className="absolute top-2 right-2 w-9 h-9 rounded-full bg-surface-raised/90 border border-border flex items-center justify-center text-text hover:text-error cursor-pointer"
          >
            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-error text-error' : ''}`} />
          </button>
        </div>

        <Link to={`/product/${product.slug}`} className="block">
          <h3 className="font-sans text-sm sm:text-base font-semibold text-text line-clamp-1 hover:text-primary">
            {product.name}
          </h3>
        </Link>

        {product.short_description && (
          <p className="text-xs text-text-muted line-clamp-2 mt-1 leading-relaxed">
            {product.short_description}
          </p>
        )}

        {product.average_rating !== null && product.average_rating !== undefined && (
          <div className="mt-1.5">
            <ReviewStars rating={product.average_rating} count={product.review_count} />
          </div>
        )}
      </div>

      <div className="mt-3 pt-3 border-t border-border/60 flex items-center justify-between gap-2">
        <div>
          <span className="text-sm sm:text-base font-semibold text-text">
            {formatCurrency(sellingPrice, symbol)}
          </span>
          {mrpPrice && mrpPrice > sellingPrice && (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="line-through text-text-muted">
                {formatCurrency(mrpPrice, symbol)}
              </span>
              {discountPct > 0 && (
                <span className="text-success font-semibold">{discountPct}% off</span>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleQuickAdd}
          disabled={unavailable}
          aria-label={`Add ${product.name} to cart`}
          className="h-9 px-3.5 rounded-full bg-primary text-footer-text text-xs font-medium hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>{unavailable ? 'Sold Out' : 'Add'}</span>
        </button>
      </div>
    </article>
  );
}
