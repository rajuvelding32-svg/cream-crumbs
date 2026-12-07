import { Eye } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DataTable, Modal } from '../../components/common/DataTable.jsx';
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  Pagination,
  SearchBar,
  StatusBadge,
} from '../../components/common/UiComponents.jsx';
import { apiRequest, formatCurrency, formatDateTime } from '../../services/api.js';

export function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [detail, setDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search.trim()) params.set('search', search.trim());
      const res = await apiRequest(`/admin/customers?${params.toString()}`);
      setCustomers(res.data || []);
      setMeta(res.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const openDetail = async (customerId) => {
    setLoadingDetail(true);
    setDetail({ loading: true });
    try {
      const res = await apiRequest(`/admin/customers/${customerId}`);
      setDetail(res.data);
    } catch (err) {
      setDetail({ error: err.message });
    } finally {
      setLoadingDetail(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Customer',
      render: (r) => (
        <div>
          <p className="font-semibold text-text">{r.full_name || 'Unnamed Customer'}</p>
          <p className="text-xs text-text-muted">{r.email}</p>
        </div>
      ),
    },
    { key: 'phone', label: 'Phone', render: (r) => r.phone || '—' },
    { key: 'order_count', label: 'Orders' },
    {
      key: 'total_spent',
      label: 'Total Spent',
      render: (r) => formatCurrency(r.total_spent),
    },
    {
      key: 'status',
      label: 'Account Status',
      render: (r) => <StatusBadge status={r.is_active ? 'active' : 'inactive'} />,
    },
    {
      key: 'created_at',
      label: 'Joined',
      render: (r) => <span className="text-xs text-text-muted">{formatDateTime(r.created_at)}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <Button variant="secondary" size="sm" onClick={() => openDetail(r.id)}>
          <Eye className="w-3.5 h-3.5" />
          View
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-semibold text-text">Customers</h1>
        <p className="text-sm text-text-muted mt-1">
          View registered customers, saved addresses, and order history ({meta.total || 0} total).
        </p>
      </div>

      <div className="rounded-xl border border-border bg-surface-raised p-4">
        <SearchBar
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search customer name, email, or phone..."
        />
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadCustomers} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={customers}
            emptyState={
              <EmptyState
                title="No customers registered yet"
                description="Customers will appear here when they register through the storefront."
              />
            }
          />
          <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />
        </>
      )}

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title="Customer Profile"
        maxWidth="max-w-2xl"
      >
        {loadingDetail ? (
          <LoadingState label="Loading customer profile..." />
        ) : detail?.error ? (
          <ErrorState message={detail.error} />
        ) : detail?.customer ? (
          <div className="space-y-6 text-sm">
            <div className="rounded-xl bg-page border border-border p-4 space-y-1">
              <p className="text-lg font-display font-semibold text-text">
                {detail.customer.full_name || 'Unnamed Customer'}
              </p>
              <p className="text-text-muted">{detail.customer.email}</p>
              <p className="text-text-muted">Phone: {detail.customer.phone || '—'}</p>
            </div>

            <div>
              <h3 className="font-semibold text-text mb-2">Saved Addresses</h3>
              {!detail.addresses?.length ? (
                <p className="text-text-muted text-xs">No saved addresses.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {detail.addresses.map((addr) => (
                    <div key={addr.id} className="rounded-lg border border-border p-3 text-xs">
                      <p className="font-semibold text-text">
                        {addr.label || 'Address'} {addr.is_default ? '(Default)' : ''}
                      </p>
                      <p>{addr.address_line1}</p>
                      <p>{addr.city} {addr.postal_code}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="font-semibold text-text mb-2">Order History</h3>
              {!detail.orders?.length ? (
                <p className="text-text-muted text-xs">No orders placed yet.</p>
              ) : (
                <div className="divide-y divide-border/70 border border-border rounded-lg">
                  {detail.orders.map((o) => (
                    <div key={o.id} className="p-3 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold">{o.order_number}</p>
                        <p className="text-xs text-text-muted">{formatDateTime(o.created_at)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{formatCurrency(o.grand_total)}</span>
                        <StatusBadge status={o.order_status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
