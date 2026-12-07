import { Edit3, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ConfirmationDialog, Modal } from '../../components/common/DataTable.jsx';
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

export function BannersContentPage() {
  const toast = useToast();
  const [banners, setBanners] = useState([]);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [bannerModal, setBannerModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [bannerForm, setBannerForm] = useState({
    title: '',
    subtitle: '',
    placement: 'hero',
    cta_label: '',
    cta_destination: '',
    display_order: 0,
    is_active: true,
  });

  const [contentForm, setContentForm] = useState({
    section_key: 'bakery_story',
    title: '',
    subtitle: '',
    body: '',
    is_active: true,
  });

  const [deleteBannerTarget, setDeleteBannerTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadContent = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [bRes, cRes] = await Promise.all([
        apiRequest('/admin/banners'),
        apiRequest('/admin/website-content'),
      ]);
      setBanners(bRes.data || []);
      const contentRows = cRes.data || [];
      setSections(contentRows);
      const story = contentRows.find((s) => s.section_key === 'bakery_story');
      if (story) {
        setContentForm({
          section_key: story.section_key,
          title: story.title || '',
          subtitle: story.subtitle || '',
          body: story.body || '',
          is_active: Boolean(story.is_active),
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  const handleSaveBanner = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...bannerForm, display_order: Number(bannerForm.display_order || 0) };
      if (editingBanner) {
        await apiRequest(`/admin/banners/${editingBanner.id}`, { method: 'PUT', body: payload });
        toast.success('Banner updated');
      } else {
        await apiRequest('/admin/banners', { method: 'POST', body: payload });
        toast.success('Banner created');
      }
      setBannerModal(false);
      loadContent();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleUploadBannerImg = async (bannerId, variant, files) => {
    if (!files[0]) return;
    try {
      const fd = new FormData();
      fd.append('image', files[0]);
      await apiRequest(`/admin/banners/${bannerId}/image?variant=${variant}`, {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      toast.success(`${variant} banner image updated`);
      loadContent();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteBanner = async () => {
    if (!deleteBannerTarget) return;
    try {
      await apiRequest(`/admin/banners/${deleteBannerTarget.id}`, { method: 'DELETE' });
      toast.success('Banner deleted');
      setDeleteBannerTarget(null);
      loadContent();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveContent = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/admin/website-content', {
        method: 'PUT',
        body: { ...contentForm, content_json: {} },
      });
      toast.success('Website section content saved');
      loadContent();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={loadContent} />;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold text-text">
            Banners &amp; Website Content
          </h1>
          <p className="text-sm text-text-muted mt-1">
            Manage homepage hero banners, promotional sections, and bakery story copy.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingBanner(null);
            setBannerForm({
              title: '',
              subtitle: '',
              placement: 'hero',
              cta_label: '',
              cta_destination: '',
              display_order: 0,
              is_active: true,
            });
            setBannerModal(true);
          }}
        >
          <Plus className="w-4 h-4" />
          Add Banner
        </Button>
      </div>

      {/* Banners */}
      <section className="space-y-4">
        <h2 className="text-2xl font-display font-semibold text-text">Homepage &amp; Promo Banners</h2>
        {!banners.length ? (
          <EmptyState
            title="No banners configured"
            description="Create a hero or promotional banner for the upcoming storefront."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {banners.map((b) => (
              <div
                key={b.id}
                className="rounded-xl border border-border bg-surface-raised p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider font-semibold text-accent">
                      {b.placement} · Order {b.display_order}
                    </span>
                    <h3 className="text-xl font-display font-semibold text-text">{b.title}</h3>
                    {b.subtitle && <p className="text-xs text-text-muted mt-0.5">{b.subtitle}</p>}
                  </div>
                  <StatusBadge status={b.is_active ? 'active' : 'inactive'} />
                </div>

                {b.desktop_image_url && (
                  <img
                    src={b.desktop_image_url}
                    alt={b.title}
                    className="w-full h-36 object-cover rounded-lg border border-border"
                  />
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
                  <ImageUploader
                    label="Desktop Image"
                    onFilesSelected={(files) => handleUploadBannerImg(b.id, 'desktop', files)}
                  />
                  <ImageUploader
                    label="Mobile Image"
                    onFilesSelected={(files) => handleUploadBannerImg(b.id, 'mobile', files)}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditingBanner(b);
                      setBannerForm({
                        title: b.title,
                        subtitle: b.subtitle || '',
                        placement: b.placement,
                        cta_label: b.cta_label || '',
                        cta_destination: b.cta_destination || '',
                        display_order: b.display_order,
                        is_active: Boolean(b.is_active),
                      });
                      setBannerModal(true);
                    }}
                  >
                    <Edit3 className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteBannerTarget(b)}
                    className="text-error"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Bakery Story / Editable Sections */}
      <section className="rounded-xl border border-border bg-surface-raised p-6 space-y-4">
        <h2 className="text-2xl font-display font-semibold text-text">Editable Content Blocks</h2>
        <form onSubmit={handleSaveContent} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormSelect
              label="Section Key"
              value={contentForm.section_key}
              onChange={(e) => {
                const key = e.target.value;
                const found = sections.find((s) => s.section_key === key);
                setContentForm({
                  section_key: key,
                  title: found?.title || '',
                  subtitle: found?.subtitle || '',
                  body: found?.body || '',
                  is_active: found ? Boolean(found.is_active) : true,
                });
              }}
            >
              <option value="bakery_story">Bakery Story (About Us)</option>
              <option value="hero_intro">Hero Intro Copy</option>
              <option value="custom_cake_guide">Custom Cake Ordering Guide</option>
              <option value="policies_refund">Refund &amp; Cancellation Policy</option>
            </FormSelect>
            <FormInput
              label="Section Heading"
              value={contentForm.title}
              onChange={(e) => setContentForm({ ...contentForm, title: e.target.value })}
              placeholder="Heading for this section"
            />
          </div>
          <FormInput
            label="Eyebrow / Subtitle"
            value={contentForm.subtitle}
            onChange={(e) => setContentForm({ ...contentForm, subtitle: e.target.value })}
          />
          <FormTextarea
            label="Content Body"
            value={contentForm.body}
            onChange={(e) => setContentForm({ ...contentForm, body: e.target.value })}
            placeholder="Write authentic bakery story or policy copy..."
          />
          <Button type="submit" loading={saving}>Save Content Section</Button>
        </form>
      </section>

      <Modal
        open={bannerModal}
        onClose={() => setBannerModal(false)}
        title={editingBanner ? 'Edit Banner' : 'Add Banner'}
      >
        <form onSubmit={handleSaveBanner} className="space-y-4">
          <FormInput
            label="Banner Title"
            required
            value={bannerForm.title}
            onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
          />
          <FormInput
            label="Subtitle"
            value={bannerForm.subtitle}
            onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormSelect
              label="Placement"
              value={bannerForm.placement}
              onChange={(e) => setBannerForm({ ...bannerForm, placement: e.target.value })}
            >
              <option value="hero">Hero</option>
              <option value="promotional">Promotional</option>
              <option value="category_highlight">Category Highlight</option>
            </FormSelect>
            <FormInput
              label="Display Order"
              type="number"
              min="0"
              value={bannerForm.display_order}
              onChange={(e) => setBannerForm({ ...bannerForm, display_order: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FormInput
              label="CTA Label"
              placeholder="e.g., Shop Cakes"
              value={bannerForm.cta_label}
              onChange={(e) => setBannerForm({ ...bannerForm, cta_label: e.target.value })}
            />
            <FormInput
              label="CTA Link"
              placeholder="e.g., /shop"
              value={bannerForm.cta_destination}
              onChange={(e) => setBannerForm({ ...bannerForm, cta_destination: e.target.value })}
            />
          </div>
          <label className="inline-flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={bannerForm.is_active}
              onChange={(e) => setBannerForm({ ...bannerForm, is_active: e.target.checked })}
            />
            Active
          </label>
          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button variant="secondary" onClick={() => setBannerModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Banner</Button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteBannerTarget)}
        onClose={() => setDeleteBannerTarget(null)}
        onConfirm={handleDeleteBanner}
        title="Delete Banner"
        confirmLabel="Delete"
        message={`Delete banner "${deleteBannerTarget?.title}"?`}
      />
    </div>
  );
}

export function GalleryPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [caption, setCaption] = useState('');
  const [collectionName, setCollectionName] = useState('Celebration Cakes');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadGallery = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/admin/gallery');
      setItems(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  const handleUpload = async (files) => {
    if (!files[0]) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', files[0]);
      fd.append('caption', caption);
      fd.append('collection_name', collectionName);
      await apiRequest('/admin/gallery', { method: 'POST', body: fd, isFormData: true });
      toast.success('Gallery photo added');
      setCaption('');
      loadGallery();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/admin/gallery/${deleteTarget.id}`, { method: 'DELETE' });
      toast.success('Gallery photo removed');
      setDeleteTarget(null);
      loadGallery();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-semibold text-text">Gallery Management</h1>
        <p className="text-sm text-text-muted mt-1">
          Curate bakery creations and celebration cake showcases.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-surface-raised p-5 flex flex-col md:flex-row md:items-end gap-4">
        <div className="flex-1">
          <FormInput
            label="Caption (Optional)"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="e.g., Three-tier floral wedding cake"
          />
        </div>
        <div className="w-full md:w-56">
          <FormInput
            label="Collection"
            value={collectionName}
            onChange={(e) => setCollectionName(e.target.value)}
            placeholder="Wedding / Birthday / Custom"
          />
        </div>
        <ImageUploader label="Upload Photo" loading={uploading} onFilesSelected={handleUpload} />
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadGallery} />
      ) : !items.length ? (
        <EmptyState
          title="Gallery is empty"
          description="Upload photos of your custom cakes and desserts to showcase your craft."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <div key={item.id} className="rounded-xl border border-border bg-surface-raised overflow-hidden">
              <img
                src={item.image_url}
                alt={item.caption || item.title || 'Bakery creation'}
                className="w-full aspect-[4/3] object-cover"
              />
              <div className="p-4 flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                    {item.collection_name || 'Showcase'}
                  </p>
                  <p className="text-sm text-text mt-0.5">{item.caption || 'No caption'}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteTarget(item)}
                  className="text-error"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Gallery Image"
        confirmLabel="Delete"
        message="Remove this image from the bakery gallery?"
      />
    </div>
  );
}
