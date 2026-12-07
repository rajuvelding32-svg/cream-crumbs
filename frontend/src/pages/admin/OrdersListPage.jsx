import { Eye } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DataTable } from '../../components/common/DataTable.jsx';
import {
  Button,
  EmptyState,
  ErrorState,
  FormSelect,
  LoadingState,
  Pagination,
  SearchBar,
  StatusBadge,
} from '../../components/common/UiComponents.jsx';
import { apiRequest, formatCurrency, formatDateTime } from '../../services/api.js';

export function OrdersListPage() {
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [fulfilment, setFulfilment] = useState('');
  const [page, setPage] = useState(1);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search.trim()) params.set('search', search.trim());
      if (orderStatus) params.set('order_status', orderStatus);
      if (fulfilment) params.set('fulfilment_method', fulfilment);

      const res = await apiRequest(`/admin/orders?${params.toString()}`);
      setOrders(res.data || []);
      setMeta(res.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, search, orderStatus, fulfilment]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const columns = [
    {
      key: 'order_number',
      label: 'Order #',
      render: (r) => <span className="font-semibold text-text">{r.order_number}</span>,
    },
    {
      key: 'customer',
      label: 'Customer',
      render: (r) => (
        <div>
          <p className="font-medium text-text">{r.customer_name_snapshot}</p>
          <p className="text-xs text-text-muted">{r.customer_phone_snapshot}</p>
        </div>
      ),
    },
    {
      key: 'type',
      label: 'Type / Fulfilment',
      render: (r) => (
        <div className="text-xs">
          <p className="capitalize font-medium text-text">{r.order_type.replace(/_/g, ' ')}</p>
          <p className="capitalize text-text-muted">{r.fulfilment_method.replace(/_/g, ' ')}</p>
        </div>
      ),
    },
    {
      key: 'grand_total',
      label: 'Total',
      render: (r) => <span className="font-semibold">{formatCurrency(r.grand_total)}</span>,
    },
    {
      key: 'payment_status',
      label: 'Payment',
      render: (r) => <StatusBadge status={r.payment_status} />,
    },
    {
      key: 'order_status',
      label: 'Order Status',
      render: (r) => <StatusBadge status={r.order_status} />,
    },
    {
      key: 'created_at',
      label: 'Order Date',
      render: (r) => <span className="text-xs text-text-muted">{formatDateTime(r.created_at)}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <Link to={`/admin/orders/${r.id}`}>
          <Button variant="secondary" size="sm">
            <Eye className="w-3.5 h-3.5" />
            Manage
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-semibold text-text">Orders</h1>
        <p className="text-sm text-text-muted mt-1">
          Manage ready-made, pre-order, and customised cake orders ({meta.total || 0} total).
        </p>
      </div>

      <div className="rounded-xl border border-border bg-surface-raised p-4 flex flex-col md:flex-row gap-3">
        <SearchBar
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search order number, customer name, or phone..."
        />
        <div className="w-full md:w-48">
          <FormSelect
            value={orderStatus}
            onChange={(e) => {
              setOrderStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="preparing">Preparing</option>
            <option value="ready_for_pickup">Ready for Pickup</option>
            <option value="out_for_delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </FormSelect>
        </div>
        <div className="w-full md:w-48">
          <FormSelect
            value={fulfilment}
            onChange={(e) => {
              setFulfilment(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Fulfilment</option>
            <option value="home_delivery">Home Delivery</option>
            <option value="store_pickup">Store Pickup</option>
          </FormSelect>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadOrders} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={orders}
            emptyState={
              <EmptyState
                title="No orders yet"
                description="Orders placed by customers will appear here with status tracking and GST invoice details."
              />
            }
          />
          <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
