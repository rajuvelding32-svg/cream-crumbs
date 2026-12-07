import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, EmptyState, FormSelect } from '../../components/common/UiComponents.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useStoreSettings } from '../../context/StoreSettingsContext.jsx';
import { formatCurrency } from '../../services/api.js';

export function CartPage() {
  const { items, subtotal, updateItem, removeItem } = useCart();
  const { business } = useStoreSettings();
  const navigate = useNavigate();
  const symbol = business?.currency_symbol || '₹';

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 py-10 space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
          Review Selection
        </p>
        <h1 className="text-4xl font-display font-semibold text-text mt-1">Shopping Cart</h1>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="Your shopping cart is empty"
          description="Browse our birthday cakes, cupcakes, pastries, and brownies to get started."
          action={
            <Link to="/shop">
              <Button>Explore Bakery Menu</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => {
              const variants = (item.product?.variants || []).filter((v) => v.is_active !== false);
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-border bg-surface-raised p-4 sm:p-5 flex flex-col sm:flex-row gap-4 justify-between"
                >
                  <div className="flex gap-4 min-w-0">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.product?.name}
                        className="w-24 h-24 rounded-xl object-cover border border-border shrink-0"
                      />
                    ) : (
                      <div className="w-24 h-24 rounded-xl bg-surface border border-border flex items-center justify-center shrink-0">
                        <ShoppingBag className="w-6 h-6 text-text-muted" />
                      </div>
                    )}

                    <div className="space-y-1.5 min-w-0">
                      <Link
                        to={`/product/${item.product?.slug || item.product_id}`}
                        className="font-semibold text-base text-text hover:text-primary"
                      >
                        {item.product?.name}
                      </Link>
                      <p className="text-xs text-text-muted">
                        Unit Price: {formatCurrency(item.unit_price, symbol)}
                      </p>
                      {(item.selected_options || []).length > 0 && (
                        <p className="text-xs text-text-muted">
                          Options: {item.selected_options.map((o) => o.label).join(', ')}
                        </p>
                      )}
                      {item.custom_message && (
                        <p className="text-xs text-text-muted italic">
                          Message: &ldquo;{item.custom_message}&rdquo;
                        </p>
                      )}
                      {variants.length > 0 && (
                        <div className="pt-1 max-w-xs">
                          <FormSelect
                            aria-label="Change variant"
                            value={item.variant_id || ''}
                            onChange={(e) => {
                              const nextVar = variants.find((v) => v.id === e.target.value) || null;
                              updateItem(item.id, {
                                quantity: item.quantity,
                                variant_id: nextVar?.id || null,
                                variantObj: nextVar,
                              });
                            }}
                            className="!min-h-9 text-xs"
                          >
                            {variants.map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.variant_name} ({formatCurrency(v.selling_price, symbol)})
                              </option>
                            ))}
                          </FormSelect>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3">
                    <span className="text-base font-semibold text-text">
                      {formatCurrency(item.line_total, symbol)}
                    </span>
                    <div className="flex items-center gap-3">
                      <div className="inline-flex items-center border border-border rounded-full bg-page">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() =>
                            item.quantity > 1
                              ? updateItem(item.id, { quantity: item.quantity - 1 })
                              : removeItem(item.id)
                          }
                          className="w-9 h-9 flex items-center justify-center hover:text-primary cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 text-sm font-semibold">{item.quantity}</span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => updateItem(item.id, { quantity: item.quantity + 1 })}
                          className="w-9 h-9 flex items-center justify-center hover:text-primary cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        aria-label="Remove item from cart"
                        onClick={() => removeItem(item.id)}
                        className="p-2 text-text-muted hover:text-error cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="lg:col-span-4 rounded-2xl border border-border bg-surface-raised p-6 space-y-4">
            <h2 className="text-2xl font-display font-semibold text-text">Cart Summary</h2>
            <div className="space-y-2 text-sm border-b border-border pb-4">
              <div className="flex justify-between">
                <span className="text-text-muted">Items Subtotal</span>
                <span className="font-semibold">{formatCurrency(subtotal, symbol)}</span>
              </div>
              <div className="flex justify-between text-xs text-text-muted">
                <span>Delivery &amp; GST</span>
                <span>Calculated at checkout</span>
              </div>
            </div>
            <Button size="lg" className="w-full" onClick={() => navigate('/checkout')}>
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Link to="/shop" className="block text-center text-xs font-medium text-primary hover:underline">
              Continue Shopping
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
