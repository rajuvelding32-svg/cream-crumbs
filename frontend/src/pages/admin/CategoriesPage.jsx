import { Edit3, FolderTree, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ConfirmationDialog, DataTable, Modal } from '../../components/common/DataTable.jsx';
import { ImageUploader } from '../../components/common/ImageUploader.jsx';
import {
  Button,
  EmptyState,
  ErrorState,
  FormInput,
  FormSelect,
  FormTextarea,
  LoadingState,
  StatusBadge,
} from '../../components/common/UiComponents.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { apiRequest } from '../../services/api.js';

const INITIAL_FORM = {
  parent_id: '',
  name: '',
  slug: '',
  description: '',
  display_order: 0,
  is_active: true,
  is_archived: false,
};

export function CategoriesPage() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [includeArchived, setIncludeArchived] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingId, setUploadingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(`/admin/categories?includeArchived=${includeArchived}`);
      setCategories(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [includeArchived]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const parentOptions = useMemo(
    () => categories.filter((c) => !c.parent_id && (!editing || c.id !== editing.id)),
    [categories, editing]
  );

  const categoryNameMap = useMemo(() => {
    const map = new Map();
    categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categories]);

  const openCreate = () => {
    setEditing(null);
    setForm(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({
      parent_id: cat.parent_id || '',
      name: cat.name,
      slug: cat.slug || '',
      description: cat.description || '',
      display_order: cat.display_order ?? 0,
      is_active: Boolean(cat.is_active),
      is_archived: Boolean(cat.is_archived),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        parent_id: form.parent_id || null,
        display_order: Number(form.display_order || 0),
      };
      if (editing) {
        await apiRequest(`/admin/categories/${editing.id}`, { method: 'PUT', body: payload });
        toast.success('Category updated');
      } else {
        await apiRequest('/admin/categories', { method: 'POST', body: payload });
        toast.success('Category created');
      }
      setModalOpen(false);
      loadCategories();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleUploadImage = async (catId, files) => {
    const file = files[0];
    if (!file) return;
    setUploadingId(catId);
    try {
      const fd = new FormData();
      fd.append('image', file);
      await apiRequest(`/admin/categories/${catId}/image`, {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      toast.success('Category image updated');
      loadCategories();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/admin/categories/${deleteTarget.id}`, { method: 'DELETE' });
      toast.success('Category deleted');
      setDeleteTarget(null);
      loadCategories();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Category',
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.image_url ? (
            <img
              src={row.image_url}
              alt={row.name}
              className="w-11 h-11 rounded-lg object-cover border border-border shrink-0"
            />
          ) : (
            <div className="w-11 h-11 rounded-lg bg-surface border border-border flex items-center justify-center text-text-muted shrink-0">
              <FolderTree className="w-4 h-4" />
            </div>
          )}
          <div>
            <p className="font-semibold text-text">{row.name}</p>
            <p className="text-xs text-text-muted">/{row.slug}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'parent',
      label: 'Parent Category',
      render: (row) =>
        row.parent_id ? categoryNameMap.get(row.parent_id) || 'Subcategory' : 'Top Level',
    },
    {
      key: 'product_count',
      label: 'Products',
      render: (row) => <span className="font-medium">{row.product_count ?? 0}</span>,
    },
    { key: 'display_order', label: 'Order' },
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
        <div className="flex flex-wrap items-center gap-2">
          <ImageUploader
            label="Photo"
            loading={uploadingId === row.id}
            onFilesSelected={(files) => handleUploadImage(row.id, files)}
          />
          <Button variant="ghost" size="sm" onClick={() => openEdit(row)}>
            <Edit3 className="w-4 h-4" />
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDeleteTarget(row)}
            className="text-error hover:bg-error/10"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold text-text">
            Categories &amp; Subcategories
          </h1>
          <p className="text-sm text-text-muted mt-1">
            Organize bakery categories, display order, and category photography.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-sm text-text-muted cursor-pointer">
            <input
              type="checkbox"
              checked={includeArchived}
              onChange={(e) => setIncludeArchived(e.target.checked)}
              className="rounded border-input-border"
            />
            Show archived
          </label>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" />
            Add Category
          </Button>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadCategories} />
      ) : (
        <DataTable
          columns={columns}
          rows={categories}
          emptyState={
            <EmptyState
              title="No categories found"
              description="Add your bakery product categories to organize products."
              action={<Button onClick={openCreate}>Add First Category</Button>}
            />
          }
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Category' : 'Add Category'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormInput
            label="Category Name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g., Birthday Cakes"
          />
          <FormSelect
            label="Parent Category (Optional)"
            value={form.parent_id}
            onChange={(e) => setForm({ ...form, parent_id: e.target.value })}
          >
            <option value="">None (Top-level category)</option>
            {parentOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </FormSelect>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              label="URL Slug (Optional)"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              placeholder="auto-generated-from-name"
            />
            <FormInput
              label="Display Order"
              type="number"
              min="0"
              value={form.display_order}
              onChange={(e) => setForm({ ...form, display_order: e.target.value })}
            />
          </div>
          <FormTextarea
            label="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Short description shown in category listings"
          />
          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-text cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              />
              Active on storefront
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-text cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_archived}
                onChange={(e) => setForm({ ...form, is_archived: e.target.checked })}
              />
              Archived
            </label>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save Changes' : 'Create Category'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Category"
        confirmLabel="Delete"
        message={`Delete "${deleteTarget?.name}"? Categories linked to existing products or subcategories cannot be deleted and should be archived instead.`}
      />
    </div>
  );
}
