import { getSupabaseAdmin } from '../config/supabase.js';
import { logActivity } from '../services/activityLogService.js';
import { removeFromBucket, uploadImageToBucket } from '../services/storageService.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';

// Banners
export const listBanners = asyncHandler(async (_req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('banners')
    .select('*')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });
  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, data || []);
});

export const createBanner = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('banners')
    .insert(req.validatedBody)
    .select('*')
    .single();
  if (error) throw new AppError(400, 'BANNER_CREATE_FAILED', error.message);

  await logActivity({
    actor: req.user,
    action: 'banner_created',
    entityType: 'banner',
    entityId: data.id,
    metadata: { title: data.title },
  });
  return sendSuccess(res, data, 201);
});

export const updateBanner = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { data, error } = await supabase
    .from('banners')
    .update(req.validatedBody)
    .eq('id', id)
    .select('*')
    .single();
  if (error || !data) throw new AppError(400, 'BANNER_UPDATE_FAILED', error?.message || 'Not found');
  return sendSuccess(res, data);
});

export const uploadBannerImage = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const target = req.query.variant === 'mobile' ? 'mobile' : 'desktop';
  if (!req.file) throw new AppError(400, 'MISSING_FILE', 'Image file is required');

  const { data: existing } = await supabase.from('banners').select('*').eq('id', id).single();
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Banner not found');

  const uploaded = await uploadImageToBucket({ bucket: 'banners', folder: id, file: req.file });
  const oldPath = target === 'mobile' ? existing.mobile_image_path : existing.desktop_image_path;
  if (oldPath) await removeFromBucket('banners', oldPath);

  const patch =
    target === 'mobile'
      ? { mobile_image_path: uploaded.storagePath, mobile_image_url: uploaded.publicUrl }
      : { desktop_image_path: uploaded.storagePath, desktop_image_url: uploaded.publicUrl };

  const { data, error } = await supabase
    .from('banners')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new AppError(400, 'BANNER_IMAGE_FAILED', error.message);
  return sendSuccess(res, data);
});

export const deleteBanner = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { data: existing } = await supabase.from('banners').select('*').eq('id', id).single();
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Banner not found');

  const { error } = await supabase.from('banners').delete().eq('id', id);
  if (error) throw new AppError(400, 'BANNER_DELETE_FAILED', error.message);

  await Promise.all([
    removeFromBucket('banners', existing.desktop_image_path),
    removeFromBucket('banners', existing.mobile_image_path),
  ]);

  return sendSuccess(res, { deleted: true, id });
});

// Gallery
export const listGallery = asyncHandler(async (_req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('gallery_images')
    .select('*')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });
  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, data || []);
});

export const createGalleryItem = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!req.file) throw new AppError(400, 'MISSING_FILE', 'Gallery image file is required');

  const uploaded = await uploadImageToBucket({ bucket: 'gallery', folder: 'items', file: req.file });
  const payload = {
    title: req.body.title || null,
    caption: req.body.caption || null,
    collection_name: req.body.collection_name || null,
    display_order: Number(req.body.display_order || 0),
    is_active: req.body.is_active !== 'false',
    storage_path: uploaded.storagePath,
    image_url: uploaded.publicUrl,
  };

  const { data, error } = await supabase
    .from('gallery_images')
    .insert(payload)
    .select('*')
    .single();
  if (error) throw new AppError(400, 'GALLERY_CREATE_FAILED', error.message);

  await logActivity({
    actor: req.user,
    action: 'gallery_image_added',
    entityType: 'gallery',
    entityId: data.id,
  });

  return sendSuccess(res, data, 201);
});

export const updateGalleryItem = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { data, error } = await supabase
    .from('gallery_images')
    .update(req.validatedBody)
    .eq('id', id)
    .select('*')
    .single();
  if (error || !data) throw new AppError(400, 'GALLERY_UPDATE_FAILED', error?.message || 'Not found');
  return sendSuccess(res, data);
});

export const deleteGalleryItem = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { data: existing } = await supabase.from('gallery_images').select('*').eq('id', id).single();
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Gallery item not found');

  const { error } = await supabase.from('gallery_images').delete().eq('id', id);
  if (error) throw new AppError(400, 'GALLERY_DELETE_FAILED', error.message);
  await removeFromBucket('gallery', existing.storage_path);
  return sendSuccess(res, { deleted: true, id });
});

// Website Content (Brand story, homepage sections)
export const listWebsiteContent = asyncHandler(async (_req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('website_content')
    .select('*')
    .order('section_key', { ascending: true });
  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, data || []);
});

export const upsertWebsiteContent = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const payload = { ...req.validatedBody, updated_by: req.user.id };

  const { data, error } = await supabase
    .from('website_content')
    .upsert(payload, { onConflict: 'section_key' })
    .select('*')
    .single();

  if (error) throw new AppError(400, 'CONTENT_SAVE_FAILED', error.message);

  await logActivity({
    actor: req.user,
    action: 'website_content_updated',
    entityType: 'website_content',
    entityId: data.id,
    metadata: { section_key: data.section_key },
  });

  return sendSuccess(res, data);
});
