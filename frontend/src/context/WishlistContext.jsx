import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../services/api.js';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const toast = useToast();
  const [wishlistItems, setWishlistItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const refreshWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setWishlistItems([]);
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest('/customer/wishlist');
      setWishlistItems(res.data || []);
    } catch {
      setWishlistItems([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshWishlist();
  }, [refreshWishlist, user?.id]);

  const wishlistIds = useMemo(
    () => new Set(wishlistItems.map((w) => w.product_id)),
    [wishlistItems]
  );

  const toggleWishlist = async (productId, onUnauthRedirect) => {
    if (!isAuthenticated) {
      toast.info('Please sign in to save items to your wishlist.');
      if (onUnauthRedirect) onUnauthRedirect();
      return false;
    }

    try {
      if (wishlistIds.has(productId)) {
        await apiRequest(`/customer/wishlist/${productId}`, { method: 'DELETE' });
        toast.info('Removed from wishlist');
      } else {
        await apiRequest('/customer/wishlist', {
          method: 'POST',
          body: { product_id: productId },
        });
        toast.success('Saved to wishlist');
      }
      await refreshWishlist();
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        wishlistIds,
        wishlistCount: wishlistItems.length,
        loading,
        isWishlisted: (id) => wishlistIds.has(id),
        toggleWishlist,
        refreshWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider');
  return ctx;
}
