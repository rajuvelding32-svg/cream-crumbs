import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, EmptyState, LoadingState } from '../../components/common/UiComponents.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useStoreSettings } from '../../context/StoreSettingsContext.jsx';
import { useWishlist } from '../../context/WishlistContext.jsx';
import { formatCurrency } from '../../services/api.js';

export function WishlistPage() {
  const { wishlistItems, loading, toggleWishlist } = useWishlist();
  const { addItem } = useCart();
  const { business } = useStoreSettings();
  const symbol = business?.currency_symbol || '₹';

  const handleMoveToCart = async (entry) => {
    const product = entry.product;
    if (!product) return;
    const defVariant =
      (product.variants || []).find((v) => v.is_default) || product.variants?.[0] || null;
    await addItem({ product, variant: defVariant, quantity: 1 });
    await toggleWishlist(product.id);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 py-10 space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
          Saved Favourites
        </p>
        <h1 className="text-4xl font-display font-semibold text-text mt-1">My Wishlist</h1>
      </div>

      {loading ? (
        <LoadingState label="Loading your wishlist..." />
      ) : wishlistItems.length === 0 ? (
        <EmptyState
          title="Your wishlist is empty"
          description="Save your favourite celebration cakes and desserts to revisit them anytime."
          action={
            <Link to="/shop">
              <Button>Browse Bakery Menu</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {wishlistItems.map((entry) => {
            const p = entry.product;
            const img =
              (p.images || []).find((i) => i.is_primary)?.image_url || p.images?.[0]?.image_url;
            const price = p.discount_price ?? p.base_price;
            return (
              <div
                key={entry.id}
                className="rounded-xl border border-border bg-surface-raised p-3 flex flex-col justify-between gap-3"
              >
                <div>
                  <Link to={`/product/${p.slug}`} className="block aspect-[4/3] rounded-lg overflow-hidden bg-surface mb-3">
                    {img ? (
                      <img src={img} alt={p.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-text-muted">
                        <Heart className="w-8 h-8" />
                      </div>
                    )}
                  </Link>
                  <Link to={`/product/${p.slug}`} className="font-semibold text-sm text-text hover:text-primary">
                    {p.name}
                  </Link>
                  <p className="text-sm font-semibold text-primary mt-1">
                    {formatCurrency(price, symbol)}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-border/60">
                  <Button
                    size="sm"
                    className="flex-1"
                    disabled={p.is_available === false}
                    onClick={() => handleMoveToCart(entry)}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Move to Cart
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Remove from wishlist"
                    onClick={() => toggleWishlist(p.id)}
                    className="text-error"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
