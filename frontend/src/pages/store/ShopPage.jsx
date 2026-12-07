import { SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  Button,
  EmptyState,
  ErrorState,
  FormInput,
  FormSelect,
  LoadingState,
  Pagination,
  SearchBar,
} from '../../components/common/UiComponents.jsx';
import { ProductCard } from '../../components/store/StoreCards.jsx';
import { useStoreSettings } from '../../context/StoreSettingsContext.jsx';
import { apiRequest } from '../../services/api.js';

export function ShopPage() {
  const { slug: routeCategorySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useStoreSettings();

  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(
    routeCategorySlug || searchParams.get('category') || ''
  );
  const [selectedSubcategory, setSelectedSubcategory] = useState(
    searchParams.get('subcategory') || ''
  );
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [inStock, setInStock] = useState(searchParams.get('inStock') === 'true');
  const [eggless, setEggless] = useState(searchParams.get('eggless') === 'true');
  const [minRating, setMinRating] = useState(searchParams.get('minRating') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'featured');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));

  useEffect(() => {
    if (routeCategorySlug !== undefined) {
      setSelectedCategory(routeCategorySlug || '');
      setSelectedSubcategory('');
      setPage(1);
    }
  }, [routeCategorySlug]);

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null) setSearch(q);
    const s = searchParams.get('sort');
    if (s !== null) setSort(s);
  }, [searchParams]);

  const topCategories = useMemo(
    () => (categories || []).filter((c) => !c.parent_id),
    [categories]
  );

  const activeCategoryObj = useMemo(
    () => topCategories.find((c) => c.slug === selectedCategory || c.id === selectedCategory),
    [topCategories, selectedCategory]
  );

  const subcategories = useMemo(() => {
    if (!activeCategoryObj) return [];
    return (categories || []).filter((c) => c.parent_id === activeCategoryObj.id);
  }, [categories, activeCategoryObj]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '12',
        sort,
      });
      if (search.trim()) params.set('search', search.trim());
      if (selectedCategory) params.set('category', selectedCategory);
      if (selectedSubcategory) params.set('subcategory', selectedSubcategory);
      if (minPrice) params.set('minPrice', minPrice);
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (inStock) params.set('inStock', 'true');
      if (eggless) params.set('eggless', 'true');
      if (minRating) params.set('minRating', minRating);

      const res = await apiRequest(`/store/products?${params.toString()}`);
      setProducts(res.data || []);
      setMeta(res.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, sort, search, selectedCategory, selectedSubcategory, minPrice, maxPrice, inStock, eggless, minRating]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const resetFilters = () => {
    setSearch('');
    setSelectedCategory(routeCategorySlug || '');
    setSelectedSubcategory('');
    setMinPrice('');
    setMaxPrice('');
    setInStock(false);
    setEggless(false);
    setMinRating('');
    setSort('featured');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 py-10 space-y-8">
      <div className="border-b border-border pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
          Cream &amp; Crumbs Menu
        </p>
        <h1 className="text-4xl font-display font-semibold text-text mt-1">
          {activeCategoryObj ? activeCategoryObj.name : 'All Bakery Products'}
        </h1>
        <p className="text-sm text-text-muted mt-1 max-w-2xl">
          {activeCategoryObj?.description ||
            'Explore freshly baked cakes, cupcakes, dessert boxes, pastries, and brownies.'}
        </p>
      </div>

      {/* Filters & Search Bar */}
      <div className="rounded-2xl border border-border bg-surface-raised p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <SearchBar
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search cakes, flavours, or categories..."
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <FormSelect
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setSelectedSubcategory('');
                setPage(1);
              }}
              aria-label="Filter by category"
            >
              <option value="">All Categories</option>
              {topCategories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </FormSelect>

            {subcategories.length > 0 && (
              <FormSelect
                value={selectedSubcategory}
                onChange={(e) => {
                  setSelectedSubcategory(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by subcategory"
              >
                <option value="">All Subcategories</option>
                {subcategories.map((sc) => (
                  <option key={sc.id} value={sc.slug}>
                    {sc.name}
                  </option>
                ))}
              </FormSelect>
            )}

            <FormSelect
              value={minRating}
              onChange={(e) => {
                setMinRating(e.target.value);
                setPage(1);
              }}
              aria-label="Minimum customer rating"
            >
              <option value="">Any Rating</option>
              <option value="4">4★ &amp; above</option>
              <option value="3">3★ &amp; above</option>
            </FormSelect>

            <FormSelect
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              aria-label="Sort products"
            >
              <option value="featured">Sort: Featured</option>
              <option value="popularity">Sort: Popularity</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="newest">Sort: Newest</option>
              <option value="rating">Sort: Customer Rating</option>
            </FormSelect>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-border/70">
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-text-muted" />
              <FormInput
                type="number"
                min="0"
                placeholder="Min ₹"
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(e.target.value);
                  setPage(1);
                }}
                className="w-24 !min-h-9 !py-1 text-xs"
              />
              <span className="text-text-muted">–</span>
              <FormInput
                type="number"
                min="0"
                placeholder="Max ₹"
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
                className="w-24 !min-h-9 !py-1 text-xs"
              />
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer text-text">
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => {
                  setInStock(e.target.checked);
                  setPage(1);
                }}
              />
              In Stock Only
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer text-text">
              <input
                type="checkbox"
                checked={eggless}
                onChange={(e) => {
                  setEggless(e.target.checked);
                  setPage(1);
                }}
              />
              Eggless Option
            </label>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-text-muted">{meta.total || 0} product(s)</span>
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Reset Filters
            </Button>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingState label="Finding bakery products..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchProducts} />
      ) : products.length === 0 ? (
        <EmptyState
          title="No matching bakery products"
          description="Try clearing a filter or searching for another cake flavour or category."
          action={<Button onClick={resetFilters}>View All Products</Button>}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
