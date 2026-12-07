import {
  Activity,
  Bell,
  Boxes,
  CakeSlice,
  CheckSquare,
  ChevronRight,
  ClipboardList,
  FolderTree,
  Image,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Percent,
  Receipt,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  Tag,
  Truck,
  UserCircle,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { apiRequest } from '../../services/api.js';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
      { to: '/admin/customers', label: 'Customers', icon: Users },
    ],
  },
  {
    label: 'Catalog & Stock',
    items: [
      { to: '/admin/products', label: 'Products', icon: CakeSlice },
      { to: '/admin/categories', label: 'Categories', icon: FolderTree },
      { to: '/admin/variants', label: 'Variants & Options', icon: Layers },
      { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
    ],
  },
  {
    label: 'Marketing & Storefront',
    items: [
      { to: '/admin/coupons', label: 'Coupons & Offers', icon: Tag },
      { to: '/admin/banners', label: 'Banners & Content', icon: Sparkles },
      { to: '/admin/gallery', label: 'Gallery', icon: Image },
    ],
  },
  {
    label: 'Finance & Operations',
    items: [
      { to: '/admin/taxes', label: 'GST & Taxes', icon: Percent },
      { to: '/admin/invoices', label: 'GST Invoices', icon: Receipt },
      { to: '/admin/shipping', label: 'Delivery & Pickup', icon: Truck },
      { to: '/admin/settings', label: 'Business Settings', icon: Settings },
    ],
  },
  {
    label: 'Staff Management',
    items: [
      { to: '/admin/staff', label: 'All Staff', icon: UserCog },
      { to: '/admin/staff/new', label: 'Add New Staff', icon: UserPlus },
      { to: '/admin/roles', label: 'Roles & Permissions', icon: Shield },
      { to: '/admin/staff/activity-logs', label: 'Staff Activity Logs', icon: ClipboardList },
    ],
  },
  {
    label: 'Monitoring',
    items: [
      { to: '/admin/tasks', label: 'Staff Tasks', icon: CheckSquare },
      { to: '/admin/staff-reports', label: 'Staff Reports', icon: ClipboardList },
      { to: '/admin/notifications', label: 'Notifications', icon: Bell },
      { to: '/admin/activity-logs', label: 'Activity Logs', icon: Activity },
    ],
  },
];

function getBreadcrumbs(pathname) {
  const parts = pathname.replace(/^\/admin\/?/, '').split('/').filter(Boolean);
  if (!parts.length) return [{ label: 'Dashboard', to: '/admin/dashboard' }];
  return parts.map((segment, index) => {
    const to = `/admin/${parts.slice(0, index + 1).join('/')}`;
    const label = segment.length > 24 ? 'Details' : segment.replace(/-/g, ' ');
    return { label, to };
  });
}

export function AdminLayout() {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    setSidebarOpen(false);
    setProfileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    apiRequest('/admin/notifications?unreadOnly=true&limit=1')
      .then((res) => {
        if (active) setUnreadCount(res.meta?.total || 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const breadcrumbs = getBreadcrumbs(location.pathname);

  const handleLogout = async () => {
    await signOut();
    navigate('/admin/login', { replace: true });
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-footer text-footer-text">
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between gap-3">
        <Link to="/admin/dashboard" className="flex items-center gap-3 min-w-0">
          <img
            src="/emblem.png"
            alt="Cream & Crumbs Emblem"
            className="w-10 h-10 rounded-full object-cover bg-surface-raised p-0.5 shrink-0"
          />
          <div className="min-w-0">
            <span className="block font-display text-xl font-semibold leading-tight text-footer-text truncate">
              Cream &amp; Crumbs
            </span>
            <span className="block text-[10px] uppercase tracking-[0.18em] text-accent">
              Bakery Admin
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-2 rounded-lg text-footer-text/80 hover:bg-white/10"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Admin navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-footer-text/55">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors min-h-11 ${
                        isActive
                          ? 'bg-primary text-footer-text shadow-xs'
                          : 'text-footer-text/80 hover:bg-white/10 hover:text-footer-text'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.to === '/admin/notifications' && unreadCount > 0 && (
                      <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-accent text-footer">
                        {unreadCount}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-white/10">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-footer-text/85 hover:bg-white/10 cursor-pointer min-h-11"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-page text-text">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-footer/50"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 sm:h-18 bg-surface-raised/95 backdrop-blur-xs border-b border-border px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-border text-text hover:bg-surface min-h-11 min-w-11 flex items-center justify-center"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm text-text-muted overflow-hidden">
              <Link to="/admin/dashboard" className="hover:text-text font-medium shrink-0">
                Admin
              </Link>
              {breadcrumbs.map((crumb, idx) => (
                <span key={crumb.to} className="flex items-center gap-1.5 min-w-0">
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  {idx === breadcrumbs.length - 1 ? (
                    <span className="text-text font-semibold capitalize truncate">{crumb.label}</span>
                  ) : (
                    <Link to={crumb.to} className="hover:text-text capitalize truncate">
                      {crumb.label}
                    </Link>
                  )}
                </span>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/admin/notifications"
              aria-label="View notifications"
              className="relative p-2.5 rounded-full border border-border bg-page hover:bg-surface text-text min-h-11 min-w-11 flex items-center justify-center"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-primary text-footer-text text-[11px] font-semibold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-full border border-border bg-page hover:bg-surface min-h-11 cursor-pointer"
              >
                <UserCircle className="w-5 h-5 text-primary" />
                <span className="hidden sm:inline text-sm font-medium text-text max-w-36 truncate">
                  {user?.full_name || user?.email || 'Admin'}
                </span>
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-border bg-surface-raised shadow-lg p-2 z-40">
                  <div className="px-3 py-2 border-b border-border/70">
                    <p className="text-sm font-semibold text-text truncate">{user?.full_name || 'Bakery Owner'}</p>
                    <p className="text-xs text-text-muted truncate">{user?.email}</p>
                    <span className="inline-block mt-1 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-surface text-primary font-semibold">
                      {user?.role}
                    </span>
                  </div>
                  <Link
                    to="/admin/settings"
                    className="flex items-center gap-2 px-3 py-2 mt-1 rounded-lg text-sm text-text hover:bg-surface"
                  >
                    <Settings className="w-4 h-4 text-text-muted" />
                    Business Settings
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-error hover:bg-error/10 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
