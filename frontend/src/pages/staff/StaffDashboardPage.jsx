import { AlertTriangle, Boxes, CheckSquare, Clock, ShoppingBag, Truck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DashboardCard,
  EmptyState,
  ErrorState,
  LoadingState,
  StatusBadge,
} from '../../components/common/UiComponents.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { apiRequest, formatDateOnly, formatDateTime } from '../../services/api.js';

export function StaffDashboardPage() {
  const { user, hasAnyPermission } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/staff/dashboard');
      setData(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <LoadingState label="Loading your workspace..." />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  const summary = data?.summary || {};
  const sp = data?.staff?.staff_profile || user?.staff_profile;
  const roles = data?.staff?.roles || user?.staff_roles || [];

  return (
    <div className="space-y-8">
      <div className="border-b border-border pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
          {sp?.department} · {roles.map((r) => r.name).join(', ') || sp?.designation}
        </p>
        <h1 className="text-3xl sm:text-4xl font-display font-semibold text-text mt-1">
          Welcome, {user?.full_name || user?.email}
        </h1>
        <p className="text-sm text-text-muted mt-1">
          Showing operational metrics authorized for your assigned role and permissions.
        </p>
      </div>

      {/* Permission-gated KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <DashboardCard
          title="My Tasks"
          value={summary.tasks?.pending ?? 0}
          subtitle={`Completed: ${summary.tasks?.completed ?? 0} · Total: ${summary.tasks?.total ?? 0}`}
          icon={CheckSquare}
          accent
        />
        {summary.orders && (
          <DashboardCard
            title="Assigned Orders"
            value={summary.orders.assignedCount ?? 0}
            subtitle={`Preparing: ${summary.orders.preparing ?? 0} · Custom: ${summary.orders.customRequests ?? 0}`}
            icon={ShoppingBag}
          />
        )}
        {summary.inventory && (
          <DashboardCard
            title="Low-Stock Alerts"
            value={summary.inventory.lowStockCount ?? 0}
            subtitle={`Tracked items: ${summary.inventory.trackedItems ?? 0}`}
            icon={summary.inventory.lowStockCount > 0 ? AlertTriangle : Boxes}
          />
        )}
        {summary.deliveries && (
          <DashboardCard
            title="Active Deliveries"
            value={summary.deliveries.active ?? 0}
            subtitle={`Delivered: ${summary.deliveries.completed ?? 0}`}
            icon={Truck}
          />
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Assigned Tasks */}
        <section className="rounded-xl border border-border bg-surface-raised p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-display font-semibold text-text">Assigned Tasks</h2>
            {hasAnyPermission('tasks.view') && (
              <Link to="/staff/tasks" className="text-xs font-semibold text-primary hover:underline">
                View all tasks
              </Link>
            )}
          </div>
          {!data?.recentTasks?.length ? (
            <EmptyState title="No tasks assigned" description="Tasks assigned by the administrator will appear here." />
          ) : (
            <div className="divide-y divide-border/70">
              {data.recentTasks.map((t) => (
                <div key={t.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-text">{t.title}</p>
                    <p className="text-xs text-text-muted capitalize">
                      Priority: {t.priority} {t.due_at ? `· Due ${formatDateOnly(t.due_at)}` : ''}
                    </p>
                  </div>
                  <StatusBadge status={t.status} />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Assigned Orders */}
        {hasAnyPermission('orders.view', 'orders.view_assigned', 'orders.view_all') && (
          <section className="rounded-xl border border-border bg-surface-raised p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-display font-semibold text-text">Assigned Orders</h2>
              <Link to="/staff/orders" className="text-xs font-semibold text-primary hover:underline">
                Open orders
              </Link>
            </div>
            {!data?.assignedOrders?.length ? (
              <EmptyState title="No orders assigned" description="Orders assigned to you will appear here." />
            ) : (
              <div className="divide-y divide-border/70">
                {data.assignedOrders.map((a) => (
                  <Link
                    key={a.id}
                    to={a.assignment_type === 'delivery' ? '/staff/deliveries' : `/staff/orders/${a.order?.id}`}
                    className="py-3 flex items-center justify-between gap-3 hover:bg-surface/40 px-2 rounded-lg"
                  >
                    <div>
                      <p className="text-sm font-semibold text-text">
                        {a.order?.order_number} · {a.order?.customer_name_snapshot}
                      </p>
                      <p className="text-xs text-text-muted capitalize">
                        {a.assignment_type.replace('_', ' ')} · {formatDateOnly(a.order?.scheduled_date)}
                      </p>
                    </div>
                    <StatusBadge status={a.order?.order_status} />
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Recent Staff Activity */}
        <section className="rounded-xl border border-border bg-surface-raised p-5 lg:col-span-2">
          <div className="flex items-center gap-2 mb-4">
            <Clock className="w-4 h-4 text-text-muted" />
            <h2 className="text-xl font-display font-semibold text-text">My Recent Activity</h2>
          </div>
          {!data?.recentActivities?.length ? (
            <EmptyState title="No recent activity" description="Your completed actions are logged automatically." />
          ) : (
            <div className="divide-y divide-border/70">
              {data.recentActivities.map((log) => (
                <div key={log.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                  <span className="capitalize font-medium text-text">
                    {log.action.replace(/_/g, ' ')} <span className="text-xs text-text-muted">({log.module})</span>
                  </span>
                  <span className="text-xs text-text-muted">{formatDateTime(log.created_at)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
