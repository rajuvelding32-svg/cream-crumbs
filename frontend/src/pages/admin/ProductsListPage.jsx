import { Archive, CakeSlice, Edit3, Plus, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmationDialog, DataTable } from '../../components/common/DataTable.jsx';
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
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest, formatCurrency } from '../../services/api.js';

export function ProductsListPage() {
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [archiveTarget, setArchiveTarget] = useState(null);
  const [archiving, setArchiving] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (search.trim()) params.set('search', search.trim());
      if (categoryId) params.set('category_id', categoryId);
      if (statusFilter) params.set('status', statusFilter);
      if (statusFilter === 'archived') params.set('includeArchived', 'true');

      const [prodRes, catRes] = await Promise.all([
        apiRequest(`/admin/products?${params.toString()}`),
        apiRequest('/admin/categories'),
      ]);
      setProducts(prodRes.data || []);
      setMeta(prodRes.meta || { page: 1, totalPages: 1, total: 0 });
      setCategories(catRes.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryId, statusFilter]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleArchiveToggle = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      const nextArchived = !archiveTarget.is_archived;
      await apiRequest(`/admin/products/${archiveTarget.id}/archive`, {
        method: 'PATCH',
        body: { is_archived: nextArchived },
      });
      toast.success(nextArchived ? 'Product archived' : 'Product restored');
      setArchiveTarget(null);
      loadProducts();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setArchiving(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Product',
      render: (row) => {
        const primary =
          (row.images || []).find((i) => i.is_primary) || (row.images || [])[0];
        return (
          <div className="flex items-center gap-3">
            {primary?.image_url ? (
              <img
                src={primary.image_url}
                alt={row.name}
                className="w-12 h-12 rounded-lg object-cover border border-border shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-lg bg-surface border border-border flex items-center justify-center text-text-muted shrink-0">
                <CakeSlice className="w-5 h-5" />
              </div>
            )}
            <div>
              <p className="font-semibold text-text">{row.name}</p>
              <p className="text-xs text-text-muted">
                {row.sku ? `SKU: ${row.sku} · ` : ''}
                {row.product_type.replace('_', ' ')}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'category',
      label: 'Category',
      render: (row) => row.category?.name || '—',
    },
    {
      key: 'price',
      label: 'Pricing',
      render: (row) => (
        <div>
          <span className="font-semibold text-text">
            {formatCurrency(row.discount_price ?? row.base_price)}
          </span>
          {row.discount_price !== null && row.discount_price !== undefined && (
            <span className="block text-xs line-through text-text-muted">
              {formatCurrency(row.base_price)}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'variants',
      label: 'Variants',
      render: (row) => `${row.variants?.length || 0} variant(s)`,
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <StatusBadge
          status={row.is_archived ? 'archived' : row.is_active ? 'active' : 'inactive'}
        />
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <Link to={`/admin/products/${row.id}/edit`}>
            <Button variant="secondary" size="sm">
              <Edit3 className="w-3.5 h-3.5" />
              Edit
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setArchiveTarget(row)}
            title={row.is_archived ? 'Restore product' : 'Archive product'}
          >
            {row.is_archived ? (
              <RotateCcw className="w-4 h-4 text-success" />
            ) : (
              <Archive className="w-4 h-4 text-text-muted" />
            )}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold text-text">Products</h1>
          <p className="text-sm text-text-muted mt-1">
            Manage cakes, pastries, brownies, photography, and pricing ({meta.total || 0} total).
          </p>
        </div>
        <Link to="/admin/products/add">
          <Button>
            <Plus className="w-4 h-4" />
            Add Product
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-border bg-surface-raised p-4 flex flex-col md:flex-row gap-3">
        <SearchBar
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search product name or SKU..."
        />
        <div className="w-full md:w-56">
          <FormSelect
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </FormSelect>
        </div>
        <div className="w-full md:w-44">
          <FormSelect
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Active &amp; Inactive</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
            <option value="archived">Archived</option>
          </FormSelect>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadProducts} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={products}
            emptyState={
              <EmptyState
                title="No products found"
                description="Add your first cake, cupcake, dessert box, or pastry."
                action={
                  <Link to="/admin/products/add">
                    <Button>Add Product</Button>
                  </Link>
                }
              />
            }
          />
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            onPageChange={setPage}
          />
        </>
      )}

      <ConfirmationDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchiveToggle}
        loading={archiving}
        danger={!archiveTarget?.is_archived}
        title={archiveTarget?.is_archived ? 'Restore Product' : 'Archive Product'}
        confirmLabel={archiveTarget?.is_archived ? 'Restore' : 'Archive'}
        message={
          archiveTarget?.is_archived
            ? `Restore "${archiveTarget?.name}" so it can be activated again?`
            : `Archive "${archiveTarget?.name}"? Historical order records will be preserved.`
        }
      />
    </div>
  );
}
