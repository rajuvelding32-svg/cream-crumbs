import { Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DataTable, Modal } from '../../components/common/DataTable.jsx';
import {
  Button,
  EmptyState,
  ErrorState,
  FormInput,
  FormSelect,
  LoadingState,
  StatusBadge,
} from '../../components/common/UiComponents.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest, formatCurrency } from '../../services/api.js';

export function VariantsOptionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedProduct = searchParams.get('product_id') || '';
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [variants, setVariants] = useState([]);
  const [optionGroups, setOptionGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [variantModal, setVariantModal] = useState(false);
  const [variantForm, setVariantForm] = useState({
    product_id: selectedProduct,
    variant_name: '',
    sku: '',
    size_label: '',
    weight_grams: '',
    flavour: '',
    price_adjustment: '0',
    selling_price: '',
    mrp: '',
    is_default: false,
    is_active: true,
  });

  const [groupModal, setGroupModal] = useState(false);
  const [groupForm, setGroupForm] = useState({
    product_id: selectedProduct,
    name: '',
    option_type: 'topping',
    is_required: false,
    allow_multiple: true,
  });

  const [optionModalGroup, setOptionModalGroup] = useState(null);
  const [optionForm, setOptionForm] = useState({ label: '', price_adjustment: '0' });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = selectedProduct ? `?product_id=${selectedProduct}` : '';
      const [prodRes, varRes, grpRes] = await Promise.all([
        apiRequest('/admin/products?limit=100'),
        apiRequest(`/admin/variants${qs}`),
        apiRequest(`/admin/option-groups${qs}`),
      ]);
      setProducts(prodRes.data || []);
      setVariants(varRes.data || []);
      setOptionGroups(grpRes.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedProduct]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateVariant = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/admin/variants', {
        method: 'POST',
        body: {
          ...variantForm,
          sku: variantForm.sku || null,
          weight_grams: variantForm.weight_grams ? Number(variantForm.weight_grams) : null,
          price_adjustment: Number(variantForm.price_adjustment || 0),
          selling_price: Number(variantForm.selling_price),
          mrp: variantForm.mrp ? Number(variantForm.mrp) : null,
        },
      });
      toast.success('Variant added');
      setVariantModal(false);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteVariant = async (variantId) => {
    try {
      await apiRequest(`/admin/variants/${variantId}`, { method: 'DELETE' });
      toast.success('Variant deleted');
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/admin/option-groups', {
        method: 'POST',
        body: {
          ...groupForm,
          product_id: groupForm.product_id || null,
        },
      });
      toast.success('Customization option group created');
      setGroupModal(false);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddOptionItem = async (e) => {
    e.preventDefault();
    if (!optionModalGroup) return;
    setSaving(true);
    try {
      await apiRequest('/admin/options', {
        method: 'POST',
        body: {
          group_id: optionModalGroup.id,
          label: optionForm.label,
          price_adjustment: Number(optionForm.price_adjustment || 0),
        },
      });
      toast.success('Option added');
      setOptionForm({ label: '', price_adjustment: '0' });
      setOptionModalGroup(null);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteGroup = async (groupId) => {
    try {
      await apiRequest(`/admin/option-groups/${groupId}`, { method: 'DELETE' });
      toast.success('Option group removed');
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const variantColumns = [
    {
      key: 'product',
      label: 'Product',
      render: (r) => r.product?.name || '—',
    },
    { key: 'variant_name', label: 'Variant Name' },
    {
      key: 'specs',
      label: 'Size / Flavour',
      render: (r) =>
        [r.size_label, r.weight_grams ? `${r.weight_grams}g` : null, r.flavour]
          .filter(Boolean)
          .join(' · ') || '—',
    },
    {
      key: 'selling_price',
      label: 'Selling Price',
      render: (r) => formatCurrency(r.selling_price),
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusBadge status={r.is_active ? 'active' : 'inactive'} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handleDeleteVariant(r.id)}
          className="text-error hover:bg-error/10"
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold text-text">
            Variants &amp; Customization Options
          </h1>
          <p className="text-sm text-text-muted mt-1">
            Configure cake sizes, weights, flavours, toppings, and themes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button
            variant="secondary"
            onClick={() => {
              setGroupForm((f) => ({ ...f, product_id: selectedProduct }));
              setGroupModal(true);
            }}
          >
            <Plus className="w-4 h-4" />
            Add Option Group
          </Button>
          <Button
            onClick={() => {
              setVariantForm((f) => ({ ...f, product_id: selectedProduct || products[0]?.id || '' }));
              setVariantModal(true);
            }}
            disabled={!products.length}
          >
            <Plus className="w-4 h-4" />
            Add Variant
          </Button>
        </div>
      </div>

      <div className="max-w-sm">
        <FormSelect
          label="Filter by Product"
          value={selectedProduct}
          onChange={(e) => {
            if (e.target.value) setSearchParams({ product_id: e.target.value });
            else setSearchParams({});
          }}
        >
          <option value="">All Products</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </FormSelect>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="text-2xl font-display font-semibold text-text">
              Size, Weight &amp; Flavour Variants
            </h2>
            <DataTable
              columns={variantColumns}
              rows={variants}
              emptyState={
                <EmptyState
                  title="No product variants yet"
                  description="Add variants such as Half kg, 1 kg, 2 kg, Chocolate, or Strawberry."
                />
              }
            />
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-display font-semibold text-text">
              Toppings, Design &amp; Customization Groups
            </h2>
            {!optionGroups.length ? (
              <EmptyState
                title="No customization option groups"
                description="Create reusable or product-specific groups for toppings, themes, fillings, or messages."
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {optionGroups.map((grp) => (
                  <div
                    key={grp.id}
                    className="rounded-xl border border-border bg-surface-raised p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs uppercase tracking-wider text-accent font-semibold">
                          {grp.option_type} · {grp.product?.name || 'Global (All Custom Cakes)'}
                        </p>
                        <h3 className="text-xl font-display font-semibold text-text">{grp.name}</h3>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setOptionModalGroup(grp)}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Option
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteGroup(grp.id)}
                          className="text-error"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(grp.options || []).length === 0 ? (
                        <span className="text-xs text-text-muted">No options added yet.</span>
                      ) : (
                        grp.options.map((opt) => (
                          <span
                            key={opt.id}
                            className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-page text-xs"
                          >
                            <span className="font-medium text-text">{opt.label}</span>
                            {Number(opt.price_adjustment) !== 0 && (
                              <span className="text-primary font-semibold">
                                +{formatCurrency(opt.price_adjustment)}
                              </span>
                            )}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Add Variant Modal */}
      <Modal open={variantModal} onClose={() => setVariantModal(false)} title="Add Product Variant">
        <form onSubmit={handleCreateVariant} className="space-y-4">
          <FormSelect
            label="Product"
            required
            value={variantForm.product_id}
            onChange={(e) => setVariantForm({ ...variantForm, product_id: e.target.value })}
          >
            <option value="">Select product...</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </FormSelect>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              label="Variant Name"
              required
              placeholder="e.g., 1 kg · Chocolate"
              value={variantForm.variant_name}
              onChange={(e) => setVariantForm({ ...variantForm, variant_name: e.target.value })}
            />
            <FormInput
              label="SKU (Optional)"
              value={variantForm.sku}
              onChange={(e) => setVariantForm({ ...variantForm, sku: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormInput
              label="Size Label"
              placeholder="Half kg / 1 kg / Large"
              value={variantForm.size_label}
              onChange={(e) => setVariantForm({ ...variantForm, size_label: e.target.value })}
            />
            <FormInput
              label="Weight (Grams)"
              type="number"
              min="1"
              value={variantForm.weight_grams}
              onChange={(e) => setVariantForm({ ...variantForm, weight_grams: e.target.value })}
            />
            <FormInput
              label="Flavour"
              placeholder="Chocolate / Vanilla"
              value={variantForm.flavour}
              onChange={(e) => setVariantForm({ ...variantForm, flavour: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormInput
              label="Selling Price (₹)"
              type="number"
              step="0.01"
              min="0"
              required
              value={variantForm.selling_price}
              onChange={(e) => setVariantForm({ ...variantForm, selling_price: e.target.value })}
            />
            <FormInput
              label="Price Adjustment"
              type="number"
              step="0.01"
              value={variantForm.price_adjustment}
              onChange={(e) => setVariantForm({ ...variantForm, price_adjustment: e.target.value })}
            />
            <FormInput
              label="MRP (Optional)"
              type="number"
              step="0.01"
              min="0"
              value={variantForm.mrp}
              onChange={(e) => setVariantForm({ ...variantForm, mrp: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button variant="secondary" onClick={() => setVariantModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Variant</Button>
          </div>
        </form>
      </Modal>

      {/* Add Option Group Modal */}
      <Modal open={groupModal} onClose={() => setGroupModal(false)} title="Add Customization Group">
        <form onSubmit={handleCreateGroup} className="space-y-4">
          <FormSelect
            label="Product (Optional — leave blank for Global)"
            value={groupForm.product_id}
            onChange={(e) => setGroupForm({ ...groupForm, product_id: e.target.value })}
          >
            <option value="">Global (Reusable)</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </FormSelect>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              label="Group Name"
              required
              placeholder="e.g., Cake Toppings"
              value={groupForm.name}
              onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
            />
            <FormSelect
              label="Option Type"
              value={groupForm.option_type}
              onChange={(e) => setGroupForm({ ...groupForm, option_type: e.target.value })}
            >
              <option value="topping">Toppings</option>
              <option value="design">Design Option</option>
              <option value="theme">Theme</option>
              <option value="filling">Filling / Sponge</option>
              <option value="message">Personalised Message</option>
              <option value="custom">Other Custom</option>
            </FormSelect>
          </div>
          <div className="flex gap-6">
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={groupForm.is_required}
                onChange={(e) => setGroupForm({ ...groupForm, is_required: e.target.checked })}
              />
              Required selection
            </label>
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={groupForm.allow_multiple}
                onChange={(e) => setGroupForm({ ...groupForm, allow_multiple: e.target.checked })}
              />
              Allow multiple choices
            </label>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button variant="secondary" onClick={() => setGroupModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Create Group</Button>
          </div>
        </form>
      </Modal>

      {/* Add Option Item Modal */}
      <Modal
        open={Boolean(optionModalGroup)}
        onClose={() => setOptionModalGroup(null)}
        title={`Add Option to ${optionModalGroup?.name || ''}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAddOptionItem} className="space-y-4">
          <FormInput
            label="Option Label"
            required
            placeholder="e.g., Fresh Berries / Gold Leaf"
            value={optionForm.label}
            onChange={(e) => setOptionForm({ ...optionForm, label: e.target.value })}
          />
          <FormInput
            label="Extra Price Adjustment (₹)"
            type="number"
            step="0.01"
            value={optionForm.price_adjustment}
            onChange={(e) => setOptionForm({ ...optionForm, price_adjustment: e.target.value })}
          />
          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button variant="secondary" onClick={() => setOptionModalGroup(null)}>Cancel</Button>
            <Button type="submit" loading={saving}>Add Option</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
