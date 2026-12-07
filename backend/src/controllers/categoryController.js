import { getSupabaseAdmin } from '../config/supabase.js';
import { logActivity } from '../services/activityLogService.js';
import { removeFromBucket, uploadImageToBucket } from '../services/storageService.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { slugify } from '../utils/helpers.js';

export const listCategories = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const includeArchived = req.query.includeArchived === 'true';

  let query = supabase
    .from('categories')
    .select('*')
    .order('display_order', { ascending: true })
    .order('name', { ascending: true });

  if (!includeArchived) {
    query = query.eq('is_archived', false);
  }

  const { data: categories, error } = await query;
  if (error) throw new AppError(500, 'DB_ERROR', error.message);

  // Fetch non-archived product counts per category
  const { data: productRefs } = await supabase
    .from('products')
    .select('category_id, subcategory_id')
    .eq('is_archived', false);

  const countMap = new Map();
  for (const p of productRefs || []) {
    if (p.category_id) countMap.set(p.category_id, (countMap.get(p.category_id) || 0) + 1);
    if (p.subcategory_id) countMap.set(p.subcategory_id, (countMap.get(p.subcategory_id) || 0) + 1);
  }

  const enriched = (categories || []).map((c) => ({
    ...c,
    product_count: countMap.get(c.id) || 0,
  }));

  return sendSuccess(res, enriched);
});

export const createCategory = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const payload = { ...req.validatedBody };
  payload.slug = slugify(payload.slug || payload.name);

  if (payload.parent_id) {
    const { data: parent } = await supabase
      .from('categories')
      .select('id')
      .eq('id', payload.parent_id)
      .single();
    if (!parent) throw new AppError(400, 'INVALID_PARENT', 'Parent category does not exist');
  }

  const { data, error } = await supabase
    .from('categories')
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    throw new AppError(error.code === '23505' ? 409 : 400, 'CATEGORY_CREATE_FAILED', error.message);
  }

  await logActivity({
    actor: req.user,
    action: 'category_created',
    entityType: 'category',
    entityId: data.id,
    metadata: { name: data.name },
  });

  return sendSuccess(res, data, 201);
});

export const updateCategory = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const payload = { ...req.validatedBody };
  if (payload.slug || payload.name) {
    payload.slug = slugify(payload.slug || payload.name);
  }
  if (payload.parent_id === id) {
    throw new AppError(400, 'INVALID_PARENT', 'A category cannot be its own parent');
  }

  const { data, error } = await supabase
    .from('categories')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw new AppError(error.code === '23505' ? 409 : 400, 'CATEGORY_UPDATE_FAILED', error.message);
  }
  if (!data) throw new AppError(404, 'NOT_FOUND', 'Category not found');

  await logActivity({
    actor: req.user,
    action: 'category_updated',
    entityType: 'category',
    entityId: data.id,
    metadata: { name: data.name },
  });

  return sendSuccess(res, data);
});

export const uploadCategoryImage = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  if (!req.file) throw new AppError(400, 'MISSING_FILE', 'Image file is required');

  const { data: existing, error: fetchErr } = await supabase
    .from('categories')
    .select('id, image_path')
    .eq('id', id)
    .single();
  if (fetchErr || !existing) throw new AppError(404, 'NOT_FOUND', 'Category not found');

  const uploaded = await uploadImageToBucket({
    bucket: 'category-images',
    folder: id,
    file: req.file,
  });

  if (existing.image_path) {
    await removeFromBucket('category-images', existing.image_path);
  }

  const { data, error } = await supabase
    .from('categories')
    .update({ image_path: uploaded.storagePath, image_url: uploaded.publicUrl })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new AppError(400, 'IMAGE_UPDATE_FAILED', error.message);

  await logActivity({
    actor: req.user,
    action: 'category_image_updated',
    entityType: 'category',
    entityId: id,
  });

  return sendSuccess(res, data);
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;

  // Prevent deletion if products or subcategories exist
  const [{ count: productCount }, { count: childCount }] = await Promise.all([
    supabase
      .from('products')
      .select('id', { count: 'exact', head: true })
      .or(`category_id.eq.${id},subcategory_id.eq.${id}`),
    supabase
      .from('categories')
      .select('id', { count: 'exact', head: true })
      .eq('parent_id', id),
  ]);

  if ((productCount || 0) > 0) {
    throw new AppError(
      409,
      'CATEGORY_IN_USE',
      `Cannot delete category because ${productCount} product(s) are linked to it. Archive it instead.`
    );
  }
  if ((childCount || 0) > 0) {
    throw new AppError(
      409,
      'CATEGORY_HAS_CHILDREN',
      `Cannot delete category because ${childCount} subcategory(ies) belong to it.`
    );
  }

  const { data: existing } = await supabase
    .from('categories')
    .select('id, name, image_path')
    .eq('id', id)
    .single();
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Category not found');

  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw new AppError(400, 'CATEGORY_DELETE_FAILED', error.message);

  if (existing.image_path) {
    await removeFromBucket('category-images', existing.image_path);
  }

  await logActivity({
    actor: req.user,
    action: 'category_deleted',
    entityType: 'category',
    entityId: id,
    metadata: { name: existing.name },
  });

  return sendSuccess(res, { deleted: true, id });
});
