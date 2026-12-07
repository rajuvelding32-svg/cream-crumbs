import {
  ArrowRight,
  Heart,
  Menu,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useStoreSettings } from '../../context/StoreSettingsContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useWishlist } from '../../context/WishlistContext.jsx';
import { apiRequest, formatCurrency } from '../../services/api.js';
import { Button } from '../common/UiComponents.jsx';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/shop', label: 'Shop' },
  { to: '/custom-cakes', label: 'Custom Cakes' },
  { to: '/about', label: 'About' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/blog', label: 'Journal' },
  { to: '/contact', label: 'Contact' },
];

export function StoreLayout() {
  const { business } = useStoreSettings();
  const { isAuthenticated, isAdmin, user } = useAuth();
  const { items, itemCount, subtotal, drawerOpen, setDrawerOpen, updateItem, removeItem } = useCart();
  const { wishlistCount } = useWishlist();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  const symbol = business?.currency_symbol || '₹';
  const bakeryName = business?.bakery_name || 'Cream & Crumbs';

  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!searchOpen || searchTerm.trim().length < 2) {
      setSuggestions([]);
      return undefined;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest(`/store/products?search=${encodeURIComponent(searchTerm.trim())}&limit=5`);
        setSuggestions(res.data || []);
      } catch {
        setSuggestions([]);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [searchTerm, searchOpen]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    setSearchOpen(false);
    navigate(`/shop?search=${encodeURIComponent(searchTerm.trim())}`);
  };

  const handleNewsletter = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      await apiRequest('/store/newsletter', {
        method: 'POST',
        body: { email: newsletterEmail.trim() },
      });
      toast.success('Thank you for subscribing to Cream & Crumbs updates.');
      setNewsletterEmail('');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-page text-text">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-page/95 backdrop-blur-xs border-b border-border">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 h-18 sm:h-20 flex items-center justify-between gap-4">
          {/* Mobile Menu Trigger + Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden min-h-11 min-w-11 flex items-center justify-center rounded-full border border-border hover:bg-surface text-text cursor-pointer"
            >
              <Menu className="w-5 h-5" strokeWidth={1.75} />
            </button>
            <Link to="/" className="flex items-center gap-2.5 min-w-0">
              <img
                src="/emblem.png"
                alt={`${bakeryName} logo`}
                className="w-10 h-10 rounded-full object-cover border border-border bg-white shrink-0"
              />
              <span className="font-display text-2xl font-semibold tracking-tight text-text truncate">
                {bakeryName}
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors py-1 border-b-2 ${
                    isActive
                      ? 'text-primary border-primary'
                      : 'text-text-muted border-transparent hover:text-text'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Utility Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search bakery products"
              className="min-h-11 min-w-11 flex items-center justify-center rounded-full hover:bg-surface text-text cursor-pointer"
            >
              <Search className="w-5 h-5" strokeWidth={1.75} />
            </button>

            <Link
              to={isAuthenticated ? '/account' : '/login'}
              aria-label={isAuthenticated ? 'Customer account' : 'Sign in'}
              className="min-h-11 min-w-11 flex items-center justify-center rounded-full hover:bg-surface text-text relative"
              title={isAuthenticated ? user?.full_name || user?.email : 'Sign in'}
            >
              <User className="w-5 h-5" strokeWidth={1.75} />
              {isAuthenticated && (
                <span className="absolute bottom-2 right-2 w-2 h-2 rounded-full bg-success" />
              )}
            </Link>

            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="min-h-11 min-w-11 flex items-center justify-center rounded-full hover:bg-surface text-text relative"
            >
              <Heart className="w-5 h-5" strokeWidth={1.75} />
              {wishlistCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-accent text-white text-[10px] font-semibold flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open shopping cart"
              className="min-h-11 min-w-11 px-2.5 flex items-center justify-center gap-1.5 rounded-full hover:bg-surface text-text relative cursor-pointer"
            >
              <ShoppingBag className="w-5 h-5" strokeWidth={1.75} />
              {itemCount > 0 && (
                <span className="min-w-5 h-5 px-1.5 rounded-full bg-primary text-footer-text text-xs font-semibold flex items-center justify-center">
                  {itemCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Search Panel */}
        {searchOpen && (
          <div className="border-t border-border bg-surface-raised px-4 sm:px-8 py-4">
            <div className="max-w-2xl mx-auto">
              <form onSubmit={handleSearchSubmit} className="flex gap-2">
                <input
                  type="search"
                  autoFocus
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search cakes, cupcakes, brownies, flavours..."
                  className="flex-1 min-h-11 rounded-full border border-input-border bg-page px-4 text-sm text-text"
                />
                <Button type="submit" size="md">Search</Button>
              </form>
              {suggestions.length > 0 && (
                <div className="mt-3 rounded-xl border border-border bg-page divide-y divide-border/70">
                  {suggestions.map((p) => (
                    <Link
                      key={p.id}
                      to={`/product/${p.slug}`}
                      className="flex items-center justify-between px-4 py-2.5 hover:bg-surface text-sm"
                    >
                      <span className="font-medium text-text">{p.name}</span>
                      <span className="text-xs text-primary font-semibold">
                        {formatCurrency(p.discount_price ?? p.base_price, symbol)}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-footer/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-76 max-w-[85vw] bg-surface-raised h-full z-10 p-6 flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <span className="font-display text-2xl font-semibold text-text">{bakeryName}</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="min-h-11 min-w-11 flex items-center justify-center rounded-full hover:bg-surface cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 py-4 space-y-1">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  className={({ isActive }) =>
                    `block px-3 py-3 rounded-xl text-base font-medium min-h-11 ${
                      isActive ? 'bg-surface text-primary font-semibold' : 'text-text hover:bg-surface/60'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              <div className="pt-4 mt-4 border-t border-border space-y-1">
                <Link to="/wishlist" className="block px-3 py-3 rounded-xl text-sm text-text hover:bg-surface/60">
                  Wishlist ({wishlistCount})
                </Link>
                <Link
                  to={isAuthenticated ? '/account' : '/login'}
                  className="block px-3 py-3 rounded-xl text-sm text-text hover:bg-surface/60"
                >
                  {isAuthenticated ? 'My Account' : 'Sign In / Register'}
                </Link>
                {isAdmin && (
                  <Link to="/admin/dashboard" className="block px-3 py-3 rounded-xl text-sm text-primary font-semibold">
                    Admin Dashboard
                  </Link>
                )}
              </div>
            </nav>
          </div>
        </div>
      )}

      {/* Slide-over Cart Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-footer/50"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
            className="relative w-full max-w-md bg-surface-raised h-full z-10 flex flex-col shadow-2xl"
          >
            <div className="px-6 py-5 border-b border-border flex items-center justify-between">
              <h2 className="text-2xl font-display font-semibold text-text">
                Your Cart ({itemCount})
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close cart drawer"
                className="min-h-11 min-w-11 flex items-center justify-center rounded-full hover:bg-surface cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {items.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <ShoppingBag className="w-10 h-10 mx-auto text-text-muted" strokeWidth={1.5} />
                  <p className="font-display text-2xl text-text">Your cart is empty</p>
                  <p className="text-sm text-text-muted">
                    Explore our handcrafted cakes, cupcakes, and dessert boxes.
                  </p>
                  <Button
                    onClick={() => {
                      setDrawerOpen(false);
                      navigate('/shop');
                    }}
                  >
                    Browse Cakes
                  </Button>
                </div>
              ) : (
                items.map((item) => (
                  <div key={item.id} className="flex gap-3.5 pb-4 border-b border-border/70">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.product?.name}
                        className="w-20 h-20 rounded-lg object-cover border border-border shrink-0"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-lg bg-surface border border-border shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/product/${item.product?.slug || item.product_id}`}
                        onClick={() => setDrawerOpen(false)}
                        className="font-semibold text-sm text-text hover:text-primary line-clamp-1"
                      >
                        {item.product?.name}
                      </Link>
                      {item.variant && (
                        <p className="text-xs text-text-muted">{item.variant.variant_name}</p>
                      )}
                      {item.custom_message && (
                        <p className="text-xs text-text-muted italic">
                          &ldquo;{item.custom_message}&rdquo;
                        </p>
                      )}
                      <p className="text-sm font-semibold text-primary mt-1">
                        {formatCurrency(item.line_total, symbol)}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center border border-border rounded-full bg-page">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() =>
                              item.quantity > 1
                                ? updateItem(item.id, { quantity: item.quantity - 1 })
                                : removeItem(item.id)
                            }
                            className="w-8 h-8 flex items-center justify-center text-text hover:text-primary cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-semibold">{item.quantity}</span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => updateItem(item.id, { quantity: item.quantity + 1 })}
                            className="w-8 h-8 flex items-center justify-center text-text hover:text-primary cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          aria-label="Remove item"
                          onClick={() => removeItem(item.id)}
                          className="p-1.5 text-text-muted hover:text-error cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {items.length > 0 && (
              <div className="p-6 border-t border-border bg-page space-y-3">
                <div className="flex items-center justify-between text-base font-semibold">
                  <span>Subtotal</span>
                  <span>{formatCurrency(subtotal, symbol)}</span>
                </div>
                <p className="text-xs text-text-muted">
                  Delivery charges and applicable GST are calculated at checkout.
                </p>
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setDrawerOpen(false);
                      navigate('/cart');
                    }}
                  >
                    View Cart
                  </Button>
                  <Button
                    onClick={() => {
                      setDrawerOpen(false);
                      navigate('/checkout');
                    }}
                  >
                    Checkout
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Main Storefront Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Dark Cocoa Footer */}
      <footer className="bg-footer text-footer-text mt-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <img
                src="/emblem.png"
                alt=""
                className="w-11 h-11 rounded-full object-cover bg-surface-raised p-0.5"
              />
              <span className="font-display text-2xl font-semibold text-footer-text">
                {bakeryName}
              </span>
            </div>
            <p className="text-sm text-footer-text/80 leading-relaxed">
              {business?.tagline ||
                business?.brand_description ||
                'Handcrafted cakes, pastries, and celebration desserts baked fresh to order.'}
            </p>
            {business?.city && (
              <p className="text-xs text-accent">
                Serving {business.city}
                {business.contact_phone ? ` · ${business.contact_phone}` : ''}
              </p>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-accent mb-4">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm text-footer-text/85">
              <li><Link to="/shop" className="hover:text-white">All Cakes &amp; Desserts</Link></li>
              <li><Link to="/custom-cakes" className="hover:text-white">Customised Cake Request</Link></li>
              <li><Link to="/gallery" className="hover:text-white">Cake Gallery</Link></li>
              <li><Link to="/about" className="hover:text-white">Our Story</Link></li>
              <li><Link to="/blog" className="hover:text-white">Bakery Journal</Link></li>
              <li><Link to="/contact" className="hover:text-white">Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-accent mb-4">
              Policies &amp; Help
            </h3>
            <ul className="space-y-2.5 text-sm text-footer-text/85">
              <li><Link to="/faq" className="hover:text-white">FAQs</Link></li>
              <li><Link to="/policies/shipping" className="hover:text-white">Shipping &amp; Delivery</Link></li>
              <li><Link to="/policies/refund" className="hover:text-white">Refund &amp; Cancellation</Link></li>
              <li><Link to="/policies/privacy" className="hover:text-white">Privacy Policy</Link></li>
              <li><Link to="/policies/terms" className="hover:text-white">Terms &amp; Conditions</Link></li>
              {isAdmin && (
                <li>
                  <Link to="/admin/dashboard" className="text-accent hover:underline">
                    Admin Portal
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              Sweet Updates
            </h3>
            <p className="text-sm text-footer-text/80">
              Subscribe to receive seasonal cake menus and festival offers.
            </p>
            <form onSubmit={handleNewsletter} className="space-y-2">
              <label htmlFor="footer-newsletter" className="sr-only">
                Email address for newsletter
              </label>
              <input
                id="footer-newsletter"
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full min-h-11 rounded-lg border border-white/20 bg-white/10 px-3.5 text-sm text-footer-text placeholder:text-footer-text/60"
              />
              <Button type="submit" size="sm" loading={subscribing} className="w-full">
                Subscribe
              </Button>
            </form>
            {(business?.social_links?.instagram || business?.social_links?.facebook) && (
              <div className="flex gap-4 pt-2 text-xs text-footer-text/80">
                {business.social_links.instagram && (
                  <a href={business.social_links.instagram} target="_blank" rel="noreferrer" className="hover:text-white underline">
                    Instagram
                  </a>
                )}
                {business.social_links.facebook && (
                  <a href={business.social_links.facebook} target="_blank" rel="noreferrer" className="hover:text-white underline">
                    Facebook
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-footer-text/70">
            <span>© {new Date().getFullYear()} {bakeryName}. Freshly crafted.</span>
            <span>{business?.contact_email || ''}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
