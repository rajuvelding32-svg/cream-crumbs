import {
  AlertTriangle,
  Boxes,
  CakeSlice,
  Clock,
  FolderTree,
  IndianRupee,
  Plus,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Button,
  DashboardCard,
  EmptyState,
  ErrorState,
  LoadingState,
  StatusBadge,
} from '../../components/common/UiComponents.jsx';
import { apiRequest, formatCurrency, formatDateTime } from '../../services/api.js';

export function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/admin/dashboard');
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard summary');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <LoadingState label="Loading bakery overview..." />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  const stats = data?.stats || {};
  const orders = stats.orders || {};

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
            Business Overview
          </p>
          <h1 className="text-3xl sm:text-4xl font-display font-semibold text-text mt-1">
            Bakery Dashboard
          </h1>
          <p className="text-sm text-text-muted mt-1">
            Live metrics directly from your Cream &amp; Crumbs database.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/admin/products/add">
            <Button size="sm">
              <Plus className="w-4 h-4" />
              Add Product
            </Button>
          </Link>
          <Link to="/admin/orders">
            <Button variant="secondary" size="sm">
              View Orders
            </Button>
          </Link>
          <Link to="/admin/coupons">
            <Button variant="secondary" size="sm">
              Manage Coupons
            </Button>
          </Link>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <DashboardCard
          title="Total Sales"
          value={formatCurrency(stats.totalSales)}
          subtitle={`Paid revenue: ${formatCurrency(stats.paidRevenue)}`}
          icon={IndianRupee}
          accent
        />
        <DashboardCard
          title="Total Orders"
          value={orders.total ?? 0}
          subtitle={`Pending: ${orders.pending ?? 0} · Delivered: ${orders.delivered ?? 0}`}
          icon={ShoppingBag}
        />
        <DashboardCard
          title="Products"
          value={stats.totalProducts ?? 0}
          subtitle={`Active: ${stats.activeProducts ?? 0} · Categories: ${stats.totalCategories ?? 0}`}
          icon={CakeSlice}
        />
        <DashboardCard
          title="Customers"
          value={stats.totalCustomers ?? 0}
          subtitle={`Last 30 days: ${formatCurrency(stats.last30DaysRevenue)}`}
          icon={Users}
        />
      </section>

      {/* Order Status Breakdown */}
      <section className="rounded-xl border border-border bg-surface-raised p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-display font-semibold text-text">Order Pipeline Summary</h2>
          <Link to="/admin/orders" className="text-xs font-semibold text-primary hover:underline">
            Manage all orders
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            ['Pending', orders.pending ?? 0],
            ['Confirmed', orders.confirmed ?? 0],
            ['Preparing', orders.preparing ?? 0],
            ['Pickup Ready', orders.ready_for_pickup ?? 0],
            ['Out for Delivery', orders.out_for_delivery ?? 0],
            ['Delivered', orders.delivered ?? 0],
            ['Cancelled', orders.cancelled ?? 0],
          ].map(([label, count]) => (
            <div key={label} className="rounded-lg border border-border bg-page p-3 text-center">
              <p className="text-xs text-text-muted">{label}</p>
              <p className="text-xl font-display font-semibold text-text mt-1">{count}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Two-column operational grids */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <section className="rounded-xl border border-border bg-surface-raised p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-display font-semibold text-text">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs font-semibold text-primary hover:underline">
              View all
            </Link>
          </div>
          {!data?.recentOrders?.length ? (
            <EmptyState
              title="No orders yet"
              description="Customer and admin orders will appear here once placed."
            />
          ) : (
            <div className="divide-y divide-border/70">
              {data.recentOrders.map((order) => (
                <Link
                  key={order.id}
                  to={`/admin/orders/${order.id}`}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-surface/40 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-text truncate">
                      {order.order_number} · {order.customer_name_snapshot}
                    </p>
                    <p className="text-xs text-text-muted mt-0.5">
                      {formatDateTime(order.created_at)}
                    </p>
                  </div>
                  <div className="text-right shrink-0 flex flex-col items-end gap-1">
                    <span className="text-sm font-semibold text-text">
                      {formatCurrency(order.grand_total)}
                    </span>
                    <StatusBadge status={order.order_status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Popular Products */}
        <section className="rounded-xl border border-border bg-surface-raised p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-display font-semibold text-text">Popular Products</h2>
            <Link to="/admin/products" className="text-xs font-semibold text-primary hover:underline">
              View catalog
            </Link>
          </div>
          {!data?.popularProducts?.length ? (
            <EmptyState
              title="No sales data yet"
              description="Top-selling cakes and desserts will be ranked automatically once orders are recorded."
            />
          ) : (
            <div className="divide-y divide-border/70">
              {data.popularProducts.map((item) => (
                <div
                  key={item.product_id || item.product_name}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-text">{item.product_name}</p>
                    <p className="text-xs text-text-muted">{item.units_sold} unit(s) sold</p>
                  </div>
                  <span className="text-sm font-semibold text-primary">
                    {formatCurrency(item.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Low Stock Products */}
        <section className="rounded-xl border border-border bg-surface-raised p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-accent" />
              <h2 className="text-xl font-display font-semibold text-text">Low-Stock Alerts</h2>
            </div>
            <Link to="/admin/inventory" className="text-xs font-semibold text-primary hover:underline">
              Manage stock
            </Link>
          </div>
          {!data?.lowStockProducts?.length ? (
            <EmptyState
              title="No low-stock items"
              description="Tracked products below their threshold will show up here."
            />
          ) : (
            <div className="divide-y divide-border/70">
              {data.lowStockProducts.map((inv) => (
                <div key={inv.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-text">
                      {inv.product?.name || 'Product'}
                      {inv.variant?.variant_name ? ` (${inv.variant.variant_name})` : ''}
                    </p>
                    <p className="text-xs text-text-muted">
                      Threshold: {inv.low_stock_threshold} {inv.unit}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-error/12 text-error">
                    {inv.stock_quantity} {inv.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Admin Activities */}
        <section className="rounded-xl border border-border bg-surface-raised p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-text-muted" />
              <h2 className="text-xl font-display font-semibold text-text">Recent Activities</h2>
            </div>
            <Link to="/admin/activity-logs" className="text-xs font-semibold text-primary hover:underline">
              Full log
            </Link>
          </div>
          {!data?.recentActivities?.length ? (
            <EmptyState
              title="No admin activity logged yet"
              description="Catalog, order, stock, and settings updates will appear here."
            />
          ) : (
            <div className="divide-y divide-border/70">
              {data.recentActivities.map((log) => (
                <div key={log.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-text capitalize truncate">
                      {log.action.replace(/_/g, ' ')}
                    </p>
                    <p className="text-xs text-text-muted truncate">
                      {log.actor_email || 'Admin'} · {log.entity_type}
                    </p>
                  </div>
                  <span className="text-xs text-text-muted shrink-0">
                    {formatDateTime(log.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Quick Navigation Strip */}
      <section className="rounded-xl border border-border bg-surface p-4 flex flex-wrap items-center gap-3 justify-between">
        <div className="flex items-center gap-2 text-sm text-text">
          <FolderTree className="w-4 h-4 text-primary" />
          <span>Configure categories, GST settings, and delivery rules before storefront launch.</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/taxes">
            <Button variant="secondary" size="sm">GST Settings</Button>
          </Link>
          <Link to="/admin/shipping">
            <Button variant="secondary" size="sm">Delivery &amp; Pickup</Button>
          </Link>
          <Link to="/admin/inventory">
            <Button variant="secondary" size="sm">
              <Boxes className="w-4 h-4" />
              Inventory
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
