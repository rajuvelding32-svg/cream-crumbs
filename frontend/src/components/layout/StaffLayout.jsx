import {
  Bell,
  Boxes,
  CheckSquare,
  ChevronRight,
  Headphones,
  LayoutDashboard,
  LogOut,
  Menu,
  ShoppingBag,
  Truck,
  UserCircle,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { apiRequest } from '../../services/api.js';

const STAFF_NAV_ITEMS = [
  {
    to: '/staff/dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    anyPermission: ['dashboard.view'],
  },
  {
    to: '/staff/orders',
    label: 'Orders',
    icon: ShoppingBag,
    anyPermission: ['orders.view', 'orders.view_assigned', 'orders.view_all'],
  },
  {
    to: '/staff/inventory',
    label: 'Inventory',
    icon: Boxes,
    anyPermission: ['inventory.view', 'products.view'],
  },
  {
    to: '/staff/deliveries',
    label: 'Deliveries',
    icon: Truck,
    anyPermission: ['delivery.view'],
  },
  {
    to: '/staff/support',
    label: 'Customer Support',
    icon: Headphones,
    anyPermission: ['customers.support', 'customers.view'],
  },
  {
    to: '/staff/tasks',
    label: 'My Tasks',
    icon: CheckSquare,
    anyPermission: ['tasks.view'],
  },
  {
    to: '/staff/notifications',
    label: 'Notifications',
    icon: Bell,
    anyPermission: ['notifications.view'],
  },
  {
    to: '/staff/profile',
    label: 'My Profile',
    icon: UserCircle,
    anyPermission: null,
  },
];

export function StaffLayout() {
  const { user, hasAnyPermission, signOut } = useAuth();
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
    if (!hasAnyPermission('notifications.view')) return undefined;
    let active = true;
    apiRequest('/staff/notifications?unreadOnly=true')
      .then((res) => {
        if (active) setUnreadCount(res.meta?.total || 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.pathname, hasAnyPermission]);

  const visibleNav = useMemo(
    () =>
      STAFF_NAV_ITEMS.filter(
        (item) => !item.anyPermission || hasAnyPermission(...item.anyPermission)
      ),
    [hasAnyPermission]
  );

  const handleLogout = async () => {
    await signOut();
    navigate('/staff/login', { replace: true });
  };

  const parts = location.pathname.replace(/^\/staff\/?/, '').split('/').filter(Boolean);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-footer text-footer-text">
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between gap-3">
        <Link to="/staff/dashboard" className="flex items-center gap-3 min-w-0">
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
              Staff Portal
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

      <div className="px-5 py-3 border-b border-white/10 text-xs text-footer-text/80">
        <p className="font-semibold text-footer-text truncate">{user?.full_name || user?.email}</p>
        <p className="text-[11px] text-accent truncate">
          {user?.staff_profile?.designation} · {user?.staff_profile?.department}
        </p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Staff navigation">
        {visibleNav.map((item) => {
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
              {item.to === '/staff/notifications' && unreadCount > 0 && (
                <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-accent text-footer">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          );
        })}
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
      <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-footer/50" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 sm:h-18 bg-surface-raised/95 backdrop-blur-xs border-b border-border px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open staff menu"
              className="lg:hidden p-2 rounded-lg border border-border text-text hover:bg-surface min-h-11 min-w-11 flex items-center justify-center"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm text-text-muted overflow-hidden">
              <Link to="/staff/dashboard" className="hover:text-text font-medium shrink-0">
                Staff
              </Link>
              {parts.map((segment, idx) => (
                <span key={`${segment}-${idx}`} className="flex items-center gap-1.5 min-w-0">
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-text font-semibold capitalize truncate">
                    {segment.length > 24 ? 'Details' : segment.replace(/-/g, ' ')}
                  </span>
                </span>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            {hasAnyPermission('notifications.view') && (
              <Link
                to="/staff/notifications"
                aria-label="Staff notifications"
                className="relative p-2.5 rounded-full border border-border bg-page hover:bg-surface text-text min-h-11 min-w-11 flex items-center justify-center"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-primary text-footer-text text-[11px] font-semibold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </Link>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full border border-border bg-page hover:bg-surface min-h-11 cursor-pointer"
              >
                <UserCircle className="w-5 h-5 text-primary" />
                <span className="hidden sm:inline text-sm font-medium text-text max-w-36 truncate">
                  {user?.full_name || user?.email}
                </span>
              </button>
              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-border bg-surface-raised shadow-lg p-2 z-40">
                  <div className="px-3 py-2 border-b border-border/70">
                    <p className="text-sm font-semibold text-text truncate">{user?.full_name || 'Staff Member'}</p>
                    <p className="text-xs text-text-muted truncate">{user?.email}</p>
                    <p className="text-[11px] text-accent mt-1">
                      {(user?.staff_roles || []).map((r) => r.name).join(', ') || 'Staff'}
                    </p>
                  </div>
                  <Link to="/staff/profile" className="block px-3 py-2 mt-1 rounded-lg text-sm text-text hover:bg-surface">
                    My Profile &amp; Permissions
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm text-error hover:bg-error/10 cursor-pointer"
                  >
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
