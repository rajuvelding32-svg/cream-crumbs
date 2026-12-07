import { ArrowLeft, ArrowUp, ArrowDown, Star, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ImageUploader } from '../../components/common/ImageUploader.jsx';
import {
  Button,
  ErrorState,
  FormInput,
  FormSelect,
  FormTextarea,
  LoadingState,
} from '../../components/common/UiComponents.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest } from '../../services/api.js';

const EMPTY_FORM = {
  category_id: '',
  subcategory_id: '',
  tax_configuration_id: '',
  name: '',
  slug: '',
  sku: '',
  short_description: '',
  full_description: '',
  product_type: 'ready_made',
  base_price: '',
  mrp: '',
  discount_price: '',
  prep_time_hours: 24,
  ingredients: '',
  allergen_info: '',
  is_eggless_available: false,
  is_featured: false,
  is_available: true,
  is_active: true,
};

export function ProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState(EMPTY_FORM);
  const [categories, setCategories] = useState([]);
  const [taxConfigs, setTaxConfigs] = useState([]);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadFormData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [catRes, taxRes] = await Promise.all([
        apiRequest('/admin/categories'),
        apiRequest('/admin/taxes'),
      ]);
      setCategories(catRes.data || []);
      setTaxConfigs(taxRes.data || []);

      if (isEdit) {
        const prodRes = await apiRequest(`/admin/products/${id}`);
        const p = prodRes.data;
        setForm({
          category_id: p.category_id || '',
          subcategory_id: p.subcategory_id || '',
          tax_configuration_id: p.tax_configuration_id || '',
          name: p.name || '',
          slug: p.slug || '',
          sku: p.sku || '',
          short_description: p.short_description || '',
          full_description: p.full_description || '',
          product_type: p.product_type || 'ready_made',
          base_price: p.base_price ?? '',
          mrp: p.mrp ?? '',
          discount_price: p.discount_price ?? '',
          prep_time_hours: p.prep_time_hours ?? 24,
          ingredients: p.ingredients || '',
          allergen_info: p.allergen_info || '',
          is_eggless_available: Boolean(p.is_eggless_available),
          is_featured: Boolean(p.is_featured),
          is_available: Boolean(p.is_available),
          is_active: Boolean(p.is_active),
        });
        setImages(p.images || []);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, isEdit]);

  useEffect(() => {
    loadFormData();
  }, [loadFormData]);

  const topCategories = useMemo(
    () => categories.filter((c) => !c.parent_id),
    [categories]
  );
  const subCategories = useMemo(
    () => categories.filter((c) => c.parent_id === form.category_id),
    [categories, form.category_id]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        subcategory_id: form.subcategory_id || null,
        tax_configuration_id: form.tax_configuration_id || null,
        sku: form.sku || null,
        base_price: Number(form.base_price),
        mrp: form.mrp === '' ? null : Number(form.mrp),
        discount_price: form.discount_price === '' ? null : Number(form.discount_price),
        prep_time_hours: Number(form.prep_time_hours || 0),
      };

      if (isEdit) {
        await apiRequest(`/admin/products/${id}`, { method: 'PUT', body: payload });
        toast.success('Product updated');
        loadFormData();
      } else {
        const res = await apiRequest('/admin/products', { method: 'POST', body: payload });
        toast.success('Product created! You can now upload images and configure variants.');
        navigate(`/admin/products/${res.data.id}/edit`, { replace: true });
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (files) => {
    if (!id) return;
    setUploading(true);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('images', f));
      await apiRequest(`/admin/products/${id}/images`, {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      toast.success('Images uploaded');
      loadFormData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSetPrimary = async (imageId) => {
    try {
      await apiRequest(`/admin/products/${id}/images/${imageId}/primary`, { method: 'PATCH' });
      toast.success('Primary image updated');
      loadFormData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteImage = async (imageId) => {
    try {
      await apiRequest(`/admin/products/${id}/images/${imageId}`, { method: 'DELETE' });
      toast.success('Image removed');
      loadFormData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMoveImage = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= images.length) return;
    const reordered = [...images];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    setImages(reordered);

    try {
      await apiRequest(`/admin/products/${id}/images/reorder`, {
        method: 'PATCH',
        body: { imageIds: reordered.map((i) => i.id) },
      });
    } catch (err) {
      toast.error(err.message);
      loadFormData();
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={loadFormData} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/admin/products">
            <Button variant="secondary" size="sm">
              <ArrowLeft className="w-4 h-4" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-display font-semibold text-text">
              {isEdit ? 'Edit Product' : 'Add New Product'}
            </h1>
            <p className="text-sm text-text-muted">
              Configure pricing, bakery details, allergens, and imagery.
            </p>
          </div>
        </div>
        {isEdit && (
          <Link to={`/admin/variants?product_id=${id}`}>
            <Button variant="secondary" size="sm">
              Manage Variants &amp; Toppings
            </Button>
          </Link>
        )}
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-4">
            <h2 className="text-xl font-display font-semibold text-text">Basic Information</h2>
            <FormInput
              label="Product Name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Belgian Chocolate Truffle Cake"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormInput
                label="Slug (Optional)"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="auto-generated"
              />
              <FormInput
                label="SKU"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="e.g., CC-BC-001"
              />
            </div>
            <FormInput
              label="Short Description"
              value={form.short_description}
              onChange={(e) => setForm({ ...form, short_description: e.target.value })}
              placeholder="One-line summary shown on product cards"
            />
            <FormTextarea
              label="Full Description"
              value={form.full_description}
              onChange={(e) => setForm({ ...form, full_description: e.target.value })}
              placeholder="Detailed cake layers, sponge, frosting, and celebration notes"
            />
          </section>

          <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-4">
            <h2 className="text-xl font-display font-semibold text-text">
              Bakery Details &amp; Allergens
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormInput
                label="Preparation Time (Hours)"
                type="number"
                min="0"
                value={form.prep_time_hours}
                onChange={(e) => setForm({ ...form, prep_time_hours: e.target.value })}
              />
              <FormSelect
                label="Product Type"
                value={form.product_type}
                onChange={(e) => setForm({ ...form, product_type: e.target.value })}
              >
                <option value="ready_made">Ready-Made</option>
                <option value="customizable">Customisable</option>
                <option value="both">Both Ready-Made &amp; Customisable</option>
              </FormSelect>
            </div>
            <FormTextarea
              label="Ingredients"
              value={form.ingredients}
              onChange={(e) => setForm({ ...form, ingredients: e.target.value })}
              placeholder="Key ingredients (flour, cocoa, dairy, etc.)"
            />
            <FormTextarea
              label="Allergen Information"
              value={form.allergen_info}
              onChange={(e) => setForm({ ...form, allergen_info: e.target.value })}
              placeholder="Only list verified allergen or cross-contamination details"
            />
          </section>

          {isEdit && (
            <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-display font-semibold text-text">
                    Product Gallery
                  </h2>
                  <p className="text-xs text-text-muted">
                    Upload multiple photos, choose the primary thumbnail, or reorder display sequence.
                  </p>
                </div>
                <ImageUploader
                  multiple
                  loading={uploading}
                  label="Upload Photos"
                  onFilesSelected={handleImageUpload}
                />
              </div>

              {images.length === 0 ? (
                <p className="text-sm text-text-muted py-4">
                  No photos uploaded yet. Use &ldquo;Upload Photos&rdquo; to add product imagery.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {images.map((img, idx) => (
                    <div
                      key={img.id}
                      className="rounded-xl border border-border bg-page p-2 flex flex-col gap-2"
                    >
                      <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-surface">
                        <img
                          src={img.image_url}
                          alt={img.alt_text || form.name}
                          className="w-full h-full object-cover"
                        />
                        {img.is_primary && (
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-primary text-footer-text text-[10px] font-semibold">
                            Primary
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveImage(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Move image left"
                            className="p-1.5 rounded-md hover:bg-surface disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5 -rotate-90" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveImage(idx, 1)}
                            disabled={idx === images.length - 1}
                            aria-label="Move image right"
                            className="p-1.5 rounded-md hover:bg-surface disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5 -rotate-90" />
                          </button>
                        </div>
                        <div className="flex items-center gap-1">
                          {!img.is_primary && (
                            <button
                              type="button"
                              onClick={() => handleSetPrimary(img.id)}
                              title="Set as primary image"
                              className="p-1.5 rounded-md text-accent hover:bg-surface cursor-pointer"
                            >
                              <Star className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteImage(img.id)}
                            title="Delete image"
                            className="p-1.5 rounded-md text-error hover:bg-error/10 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>

        {/* Right Sidebar Fields */}
        <div className="space-y-6">
          <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-4">
            <h2 className="text-xl font-display font-semibold text-text">Category &amp; Pricing</h2>
            <FormSelect
              label="Category"
              required
              value={form.category_id}
              onChange={(e) =>
                setForm({ ...form, category_id: e.target.value, subcategory_id: '' })
              }
            >
              <option value="">Select category...</option>
              {topCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </FormSelect>

            {subCategories.length > 0 && (
              <FormSelect
                label="Subcategory (Optional)"
                value={form.subcategory_id}
                onChange={(e) => setForm({ ...form, subcategory_id: e.target.value })}
              >
                <option value="">None</option>
                {subCategories.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.name}
                  </option>
                ))}
              </FormSelect>
            )}

            <FormInput
              label="Base Price (₹)"
              type="number"
              step="0.01"
              min="0"
              required
              value={form.base_price}
              onChange={(e) => setForm({ ...form, base_price: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-3">
              <FormInput
                label="MRP (Optional)"
                type="number"
                step="0.01"
                min="0"
                value={form.mrp}
                onChange={(e) => setForm({ ...form, mrp: e.target.value })}
              />
              <FormInput
                label="Discount Price"
                type="number"
                step="0.01"
                min="0"
                value={form.discount_price}
                onChange={(e) => setForm({ ...form, discount_price: e.target.value })}
              />
            </div>

            <FormSelect
              label="GST / Tax Class"
              value={form.tax_configuration_id}
              onChange={(e) => setForm({ ...form, tax_configuration_id: e.target.value })}
            >
              <option value="">Use Store Default Tax</option>
              {taxConfigs.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </FormSelect>
          </section>

          <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-3">
            <h2 className="text-xl font-display font-semibold text-text">Availability Flags</h2>
            {[
              ['is_active', 'Active in catalog'],
              ['is_available', 'Available for ordering'],
              ['is_featured', 'Featured / Best Seller'],
              ['is_eggless_available', 'Eggless option available'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2.5 text-sm text-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={form[key]}
                  onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                />
                {label}
              </label>
            ))}

            <div className="pt-4 border-t border-border">
              <Button type="submit" className="w-full" loading={saving}>
                {isEdit ? 'Save Product Changes' : 'Create Product'}
              </Button>
            </div>
          </section>
        </div>
      </form>
    </div>
  );
}
