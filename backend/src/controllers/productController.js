import { getSupabaseAdmin } from '../config/supabase.js';
import { logActivity } from '../services/activityLogService.js';
import { removeFromBucket, uploadImageToBucket } from '../services/storageService.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { parsePagination, slugify } from '../utils/helpers.js';

export const listProducts = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { page, limit, from, to } = parsePagination(req.query);
  const { search, category_id, status, product_type, includeArchived } = req.query;

  let query = supabase
    .from('products')
    .select(
      `*,
      category:categories!products_category_id_fkey(id, name, slug),
      subcategory:categories!products_subcategory_id_fkey(id, name, slug),
      images:product_images(id, image_url, storage_path, is_primary, display_order),
      variants:product_variants(id, variant_name, selling_price, is_active)`,
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (includeArchived !== 'true') {
    query = query.eq('is_archived', false);
  }
  if (category_id) {
    query = query.eq('category_id', category_id);
  }
  if (product_type) {
    query = query.eq('product_type', product_type);
  }
  if (status === 'active') {
    query = query.eq('is_active', true);
  } else if (status === 'inactive') {
    query = query.eq('is_active', false);
  } else if (status === 'archived') {
    query = query.eq('is_archived', true);
  }
  if (search && String(search).trim()) {
    const q = String(search).trim();
    query = query.or(`name.ilike.%${q}%,sku.ilike.%${q}%,short_description.ilike.%${q}%`);
  }

  const { data, error, count } = await query;
  if (error) throw new AppError(500, 'DB_ERROR', error.message);

  return sendSuccess(res, data || [], 200, {
    page,
    limit,
    total: count || 0,
    totalPages: Math.ceil((count || 0) / limit) || 1,
  });
});

export const getProductById = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;

  const { data, error } = await supabase
    .from('products')
    .select(
      `*,
      category:categories!products_category_id_fkey(id, name, slug),
      subcategory:categories!products_subcategory_id_fkey(id, name, slug),
      images:product_images(*),
      variants:product_variants(*),
      option_groups:product_option_groups(*, options:product_options(*))`
    )
    .eq('id', id)
    .single();

  if (error || !data) throw new AppError(404, 'NOT_FOUND', 'Product not found');

  data.images = (data.images || []).sort((a, b) => a.display_order - b.display_order);
  data.variants = (data.variants || []).sort((a, b) => a.variant_name.localeCompare(b.variant_name));

  return sendSuccess(res, data);
});

export const createProduct = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const payload = { ...req.validatedBody };
  payload.slug = slugify(payload.slug || payload.name);
  if (payload.discount_price !== null && payload.discount_price !== undefined && payload.discount_price > payload.base_price) {
    throw new AppError(400, 'INVALID_PRICING', 'Discount price cannot exceed base price');
  }

  const { data, error } = await supabase
    .from('products')
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    throw new AppError(error.code === '23505' ? 409 : 400, 'PRODUCT_CREATE_FAILED', error.message);
  }

  // Auto-create base inventory record so stock tracking is ready immediately
  await supabase.from('inventory').insert({
    product_id: data.id,
    variant_id: null,
    stock_quantity: 0,
    unit: 'pcs',
    low_stock_threshold: 5,
    track_inventory: false,
  });

  await logActivity({
    actor: req.user,
    action: 'product_created',
    entityType: 'product',
    entityId: data.id,
    metadata: { name: data.name, sku: data.sku },
  });

  return sendSuccess(res, data, 201);
});

export const updateProduct = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const payload = { ...req.validatedBody };
  if (payload.slug || payload.name) {
    payload.slug = slugify(payload.slug || payload.name);
  }
  if (payload.discount_price !== null && payload.discount_price !== undefined && payload.discount_price > payload.base_price) {
    throw new AppError(400, 'INVALID_PRICING', 'Discount price cannot exceed base price');
  }

  const { data, error } = await supabase
    .from('products')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw new AppError(error.code === '23505' ? 409 : 400, 'PRODUCT_UPDATE_FAILED', error.message);
  }
  if (!data) throw new AppError(404, 'NOT_FOUND', 'Product not found');

  await logActivity({
    actor: req.user,
    action: payload.is_archived ? 'product_archived' : 'product_updated',
    entityType: 'product',
    entityId: data.id,
    metadata: { name: data.name },
  });

  return sendSuccess(res, data);
});

export const archiveProduct = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const archived = req.body?.is_archived !== false;

  const { data, error } = await supabase
    .from('products')
    .update({ is_archived: archived, is_active: archived ? false : true })
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) throw new AppError(404, 'NOT_FOUND', 'Product not found');

  await logActivity({
    actor: req.user,
    action: archived ? 'product_archived' : 'product_restored',
    entityType: 'product',
    entityId: id,
    metadata: { name: data.name },
  });

  return sendSuccess(res, data);
});

export const uploadProductImages = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const files = req.files || [];
  if (!files.length) throw new AppError(400, 'MISSING_FILES', 'At least one image file is required');

  const { data: product } = await supabase.from('products').select('id, name').eq('id', id).single();
  if (!product) throw new AppError(404, 'NOT_FOUND', 'Product not found');

  const { data: existingImages } = await supabase
    .from('product_images')
    .select('id, is_primary, display_order')
    .eq('product_id', id);

  const hasPrimary = (existingImages || []).some((img) => img.is_primary);
  let nextOrder = (existingImages || []).reduce((max, img) => Math.max(max, img.display_order || 0), -1) + 1;

  const inserted = [];
  for (let idx = 0; idx < files.length; idx += 1) {
    const file = files[idx];
    const uploaded = await uploadImageToBucket({
      bucket: 'product-images',
      folder: id,
      file,
    });
    const { data: row, error } = await supabase
      .from('product_images')
      .insert({
        product_id: id,
        storage_path: uploaded.storagePath,
        image_url: uploaded.publicUrl,
        alt_text: product.name,
        is_primary: !hasPrimary && idx === 0,
        display_order: nextOrder++,
      })
      .select('*')
      .single();
    if (error) throw new AppError(400, 'IMAGE_SAVE_FAILED', error.message);
    inserted.push(row);
  }

  await logActivity({
    actor: req.user,
    action: 'product_images_uploaded',
    entityType: 'product',
    entityId: id,
    metadata: { count: inserted.length },
  });

  return sendSuccess(res, inserted, 201);
});

export const setPrimaryProductImage = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id, imageId } = req.params;

  await supabase.from('product_images').update({ is_primary: false }).eq('product_id', id);
  const { data, error } = await supabase
    .from('product_images')
    .update({ is_primary: true })
    .eq('id', imageId)
    .eq('product_id', id)
    .select('*')
    .single();

  if (error || !data) throw new AppError(404, 'NOT_FOUND', 'Product image not found');
  return sendSuccess(res, data);
});

export const reorderProductImages = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const orderIds = Array.isArray(req.body?.imageIds) ? req.body.imageIds : [];
  if (!orderIds.length) throw new AppError(400, 'VALIDATION_ERROR', 'imageIds array is required');

  await Promise.all(
    orderIds.map((imageId, index) =>
      supabase
        .from('product_images')
        .update({ display_order: index })
        .eq('id', imageId)
        .eq('product_id', id)
    )
  );

  const { data } = await supabase
    .from('product_images')
    .select('*')
    .eq('product_id', id)
    .order('display_order', { ascending: true });

  return sendSuccess(res, data || []);
});

export const deleteProductImage = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id, imageId } = req.params;

  const { data: existing } = await supabase
    .from('product_images')
    .select('*')
    .eq('id', imageId)
    .eq('product_id', id)
    .single();

  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Product image not found');

  await supabase.from('product_images').delete().eq('id', imageId);
  await removeFromBucket('product-images', existing.storage_path);

  if (existing.is_primary) {
    const { data: nextImg } = await supabase
      .from('product_images')
      .select('id')
      .eq('product_id', id)
      .order('display_order', { ascending: true })
      .limit(1)
      .maybeSingle();
    if (nextImg) {
      await supabase.from('product_images').update({ is_primary: true }).eq('id', nextImg.id);
    }
  }

  return sendSuccess(res, { deleted: true, id: imageId });
});

// Variants & Customization Options
export const listAllVariants = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  let query = supabase
    .from('product_variants')
    .select('*, product:products(id, name, slug)')
    .order('created_at', { ascending: false });

  if (req.query.product_id) {
    query = query.eq('product_id', req.query.product_id);
  }

  const { data, error } = await query;
  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, data || []);
});

export const createVariant = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('product_variants')
    .insert(req.validatedBody)
    .select('*')
    .single();

  if (error) {
    throw new AppError(error.code === '23505' ? 409 : 400, 'VARIANT_CREATE_FAILED', error.message);
  }

  await supabase.from('inventory').insert({
    product_id: data.product_id,
    variant_id: data.id,
    stock_quantity: 0,
    unit: 'pcs',
    low_stock_threshold: 5,
    track_inventory: false,
  });

  await logActivity({
    actor: req.user,
    action: 'variant_created',
    entityType: 'product_variant',
    entityId: data.id,
    metadata: { variant_name: data.variant_name, product_id: data.product_id },
  });

  return sendSuccess(res, data, 201);
});

export const updateVariant = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { variantId } = req.params;
  const { data, error } = await supabase
    .from('product_variants')
    .update(req.validatedBody)
    .eq('id', variantId)
    .select('*')
    .single();

  if (error || !data) throw new AppError(400, 'VARIANT_UPDATE_FAILED', error?.message || 'Not found');
  return sendSuccess(res, data);
});

export const deleteVariant = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { variantId } = req.params;
  const { error } = await supabase.from('product_variants').delete().eq('id', variantId);
  if (error) throw new AppError(400, 'VARIANT_DELETE_FAILED', error.message);
  return sendSuccess(res, { deleted: true, id: variantId });
});

export const listOptionGroups = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  let query = supabase
    .from('product_option_groups')
    .select('*, options:product_options(*), product:products(id, name)')
    .order('display_order', { ascending: true });

  if (req.query.product_id) {
    query = query.eq('product_id', req.query.product_id);
  }

  const { data, error } = await query;
  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, data || []);
});

export const createOptionGroup = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('product_option_groups')
    .insert(req.validatedBody)
    .select('*')
    .single();
  if (error) throw new AppError(400, 'OPTION_GROUP_CREATE_FAILED', error.message);
  return sendSuccess(res, data, 201);
});

export const deleteOptionGroup = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { groupId } = req.params;
  const { error } = await supabase.from('product_option_groups').delete().eq('id', groupId);
  if (error) throw new AppError(400, 'OPTION_GROUP_DELETE_FAILED', error.message);
  return sendSuccess(res, { deleted: true, id: groupId });
});

export const createOptionItem = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('product_options')
    .insert(req.validatedBody)
    .select('*')
    .single();
  if (error) throw new AppError(400, 'OPTION_CREATE_FAILED', error.message);
  return sendSuccess(res, data, 201);
});

export const deleteOptionItem = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { optionId } = req.params;
  const { error } = await supabase.from('product_options').delete().eq('id', optionId);
  if (error) throw new AppError(400, 'OPTION_DELETE_FAILED', error.message);
  return sendSuccess(res, { deleted: true, id: optionId });
});
