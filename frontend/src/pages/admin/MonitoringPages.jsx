import { CheckCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DataTable } from '../../components/common/DataTable.jsx';
import {
  Button,
  EmptyState,
  ErrorState,
  FormSelect,
  LoadingState,
  Pagination,
  StatusBadge,
} from '../../components/common/UiComponents.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest, formatDateTime } from '../../services/api.js';

export function NotificationsPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/admin/notifications?limit=40');
      setItems(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id) => {
    try {
      await apiRequest(`/admin/notifications/${id}/read`, { method: 'PATCH' });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const markAllRead = async () => {
    try {
      await apiRequest('/admin/notifications/read-all', { method: 'PATCH' });
      toast.success('All notifications marked as read');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold text-text">Notifications</h1>
          <p className="text-sm text-text-muted mt-1">
            Order updates, low-stock warnings, and important bakery alerts.
          </p>
        </div>
        <Button variant="secondary" onClick={markAllRead}>
          <CheckCheck className="w-4 h-4" />
          Mark All Read
        </Button>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : !items.length ? (
        <EmptyState
          title="No notifications"
          description="You're all caught up. New alerts will appear here automatically."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`rounded-xl border p-4 flex items-start justify-between gap-4 ${
                n.is_read ? 'border-border bg-surface-raised/60' : 'border-primary/40 bg-surface-raised'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-text">{n.title}</p>
                  {!n.is_read && <StatusBadge status="pending" />}
                </div>
                <p className="text-sm text-text-muted mt-1">{n.message}</p>
                <p className="text-xs text-text-muted mt-1">{formatDateTime(n.created_at)}</p>
              </div>
              {!n.is_read && (
                <Button variant="ghost" size="sm" onClick={() => markRead(n.id)}>
                  Mark Read
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ActivityLogsPage() {
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [entityFilter, setEntityFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '25' });
      if (entityFilter) params.set('entity_type', entityFilter);
      const res = await apiRequest(`/admin/activity-logs?${params.toString()}`);
      setLogs(res.data || []);
      setMeta(res.meta || { page: 1, totalPages: 1 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, entityFilter]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const columns = [
    {
      key: 'action',
      label: 'Action',
      render: (r) => <span className="font-semibold capitalize">{r.action.replace(/_/g, ' ')}</span>,
    },
    { key: 'entity_type', label: 'Entity', render: (r) => <span className="capitalize">{r.entity_type}</span> },
    { key: 'actor_email', label: 'Actor', render: (r) => r.actor_email || 'System' },
    {
      key: 'metadata',
      label: 'Details',
      render: (r) => (
        <span className="text-xs text-text-muted">
          {Object.keys(r.metadata || {}).length ? JSON.stringify(r.metadata) : '—'}
        </span>
      ),
    },
    { key: 'created_at', label: 'Timestamp', render: (r) => formatDateTime(r.created_at) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold text-text">Activity Logs</h1>
          <p className="text-sm text-text-muted mt-1">
            Audit trail of administrative changes (credentials and secrets are never logged).
          </p>
        </div>
        <div className="w-full sm:w-56">
          <FormSelect
            value={entityFilter}
            onChange={(e) => {
              setEntityFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Entities</option>
            <option value="product">Products</option>
            <option value="category">Categories</option>
            <option value="inventory">Inventory</option>
            <option value="order">Orders</option>
            <option value="coupon">Coupons</option>
            <option value="tax_configuration">Tax Settings</option>
            <option value="business_settings">Business Settings</option>
          </FormSelect>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadLogs} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={logs}
            emptyState={
              <EmptyState
                title="No activity logs yet"
                description="Administrative actions will be recorded here chronologically."
              />
            }
          />
          <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
