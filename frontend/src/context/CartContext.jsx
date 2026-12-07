import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../services/api.js';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';

const CartContext = createContext(null);
const GUEST_CART_KEY = 'cc_guest_cart_v1';

function readGuestCart() {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items) {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function CartProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setItems(readGuestCart());
      return;
    }

    setLoading(true);
    try {
      const guestItems = readGuestCart();
      if (guestItems.length > 0) {
        await apiRequest('/customer/cart/merge', {
          method: 'POST',
          body: {
            items: guestItems.map((g) => ({
              product_id: g.product_id,
              variant_id: g.variant_id || null,
              selected_options: g.selected_options || [],
              custom_message: g.custom_message || null,
              quantity: g.quantity,
            })),
          },
        });
        writeGuestCart([]);
      }

      const res = await apiRequest('/customer/cart');
      setItems(res.data || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart, user?.id]);

  const addItem = async ({ product, variant = null, selectedOptions = [], customMessage = '', quantity = 1 }) => {
    if (!product?.id) return;

    if (!isAuthenticated) {
      const current = readGuestCart();
      const idx = current.findIndex(
        (c) =>
          c.product_id === product.id &&
          (c.variant_id || null) === (variant?.id || null) &&
          (c.custom_message || '') === (customMessage || '') &&
          JSON.stringify(c.selected_options || []) === JSON.stringify(selectedOptions)
      );

      let next;
      if (idx >= 0) {
        next = [...current];
        next[idx] = { ...next[idx], quantity: Math.min(50, next[idx].quantity + quantity) };
      } else {
        next = [
          ...current,
          {
            id: `guest-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            product_id: product.id,
            variant_id: variant?.id || null,
            selected_options: selectedOptions,
            custom_message: customMessage || null,
            quantity,
            product,
            variant,
          },
        ];
      }
      writeGuestCart(next);
      setItems(next);
      setDrawerOpen(true);
      toast.success(`${product.name} added to cart`);
      return;
    }

    try {
      await apiRequest('/customer/cart', {
        method: 'POST',
        body: {
          product_id: product.id,
          variant_id: variant?.id || null,
          selected_options: selectedOptions,
          custom_message: customMessage || null,
          quantity,
        },
      });
      await refreshCart();
      setDrawerOpen(true);
      toast.success(`${product.name} added to cart`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const updateItem = async (cartItemId, { quantity, variant_id, variantObj }) => {
    if (!isAuthenticated) {
      const next = items.map((item) =>
        item.id === cartItemId
          ? {
              ...item,
              quantity,
              ...(variant_id !== undefined ? { variant_id, variant: variantObj || null } : {}),
            }
          : item
      );
      writeGuestCart(next);
      setItems(next);
      return;
    }

    try {
      await apiRequest(`/customer/cart/${cartItemId}`, {
        method: 'PATCH',
        body: {
          quantity,
          ...(variant_id !== undefined ? { variant_id } : {}),
        },
      });
      await refreshCart();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const removeItem = async (cartItemId) => {
    if (!isAuthenticated) {
      const next = items.filter((i) => i.id !== cartItemId);
      writeGuestCart(next);
      setItems(next);
      return;
    }

    try {
      await apiRequest(`/customer/cart/${cartItemId}`, { method: 'DELETE' });
      await refreshCart();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const clearCart = () => {
    writeGuestCart([]);
    setItems([]);
  };

  const normalizedItems = useMemo(() => {
    return items.map((item) => {
      const base = item.variant
        ? Number(item.variant.selling_price)
        : Number(item.product?.discount_price ?? item.product?.base_price ?? 0);
      const optionsExtra = (item.selected_options || []).reduce(
        (s, o) => s + Number(o.price_adjustment || 0),
        0
      );
      const unitPrice = Math.max(0, base + optionsExtra);
      const primaryImg =
        (item.product?.images || []).find((i) => i.is_primary)?.image_url ||
        item.product?.images?.[0]?.image_url ||
        null;

      return {
        ...item,
        unit_price: unitPrice,
        line_total: unitPrice * Number(item.quantity || 1),
        image_url: primaryImg,
      };
    });
  }, [items]);

  const itemCount = useMemo(
    () => normalizedItems.reduce((sum, i) => sum + Number(i.quantity || 0), 0),
    [normalizedItems]
  );

  const subtotal = useMemo(
    () => normalizedItems.reduce((sum, i) => sum + i.line_total, 0),
    [normalizedItems]
  );

  return (
    <CartContext.Provider
      value={{
        items: normalizedItems,
        itemCount,
        subtotal,
        loading,
        drawerOpen,
        setDrawerOpen,
        addItem,
        updateItem,
        removeItem,
        clearCart,
        refreshCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
