import { getSupabaseAdmin } from '../config/supabase.js';
import { createNotification } from '../services/activityLogService.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { parsePagination } from '../utils/helpers.js';

export const getStoreBootstrap = asyncHandler(async (_req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new AppError(503, 'SUPABASE_NOT_CONFIGURED', 'Database not configured');

  const nowIso = new Date().toISOString();
  const [
    businessRes,
    hoursRes,
    deliveryRes,
    pickupRes,
    categoriesRes,
    productsCountRes,
    bannersRes,
    contentRes,
    taxRes,
  ] = await Promise.all([
    supabase.from('business_settings').select('*').eq('singleton_key', 'default').maybeSingle(),
    supabase.from('operating_hours').select('*').order('day_of_week', { ascending: true }),
    supabase.from('delivery_settings').select('*').eq('singleton_key', 'default').maybeSingle(),
    supabase.from('pickup_settings').select('*').eq('singleton_key', 'default').maybeSingle(),
    supabase
      .from('categories')
      .select('id, parent_id, name, slug, description, image_url, display_order')
      .eq('is_active', true)
      .eq('is_archived', false)
      .order('display_order', { ascending: true }),
    supabase
      .from('products')
      .select('category_id, subcategory_id')
      .eq('is_active', true)
      .eq('is_archived', false),
    supabase
      .from('banners')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true }),
    supabase
      .from('website_content')
      .select('section_key, title, subtitle, body, media_url, content_json')
      .eq('is_active', true),
    supabase
      .from('tax_configurations')
      .select('tax_mode, cgst_rate, sgst_rate, igst_rate')
      .eq('is_default', true)
      .eq('is_active', true)
      .maybeSingle(),
  ]);

  const countMap = new Map();
  for (const p of productsCountRes.data || []) {
    if (p.category_id) countMap.set(p.category_id, (countMap.get(p.category_id) || 0) + 1);
    if (p.subcategory_id) countMap.set(p.subcategory_id, (countMap.get(p.subcategory_id) || 0) + 1);
  }

  const categories = (categoriesRes.data || []).map((c) => ({
    ...c,
    product_count: countMap.get(c.id) || 0,
  }));

  const activeBanners = (bannersRes.data || []).filter((b) => {
    if (b.starts_at && b.starts_at > nowIso) return false;
    if (b.ends_at && b.ends_at < nowIso) return false;
    return true;
  });

  const contentMap = {};
  for (const row of contentRes.data || []) {
    contentMap[row.section_key] = row;
  }

  return sendSuccess(res, {
    business: businessRes.data || { bakery_name: 'Cream & Crumbs', currency_code: 'INR', currency_symbol: '₹' },
    operating_hours: hoursRes.data || [],
    delivery: deliveryRes.data || { is_enabled: true },
    pickup: pickupRes.data || { is_enabled: true },
    categories,
    banners: activeBanners,
    content: contentMap,
    default_tax: taxRes.data || null,
  });
});

export const listStoreProducts = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { page, limit } = parsePagination(req.query);
  const {
    search,
    category,
    subcategory,
    minPrice,
    maxPrice,
    inStock,
    eggless,
    featured,
    productType,
    minRating,
    sort = 'featured',
  } = req.query;

  const { data: products, error } = await supabase
    .from('products')
    .select(
      `*,
      category:categories!products_category_id_fkey(id, name, slug),
      subcategory:categories!products_subcategory_id_fkey(id, name, slug),
      images:product_images(id, image_url, alt_text, is_primary, display_order),
      variants:product_variants(id, variant_name, size_label, weight_grams, flavour, selling_price, mrp, is_default, is_active),
      inventory(id, stock_quantity, track_inventory, allow_negative_stock, variant_id)`
    )
    .eq('is_active', true)
    .eq('is_archived', false);

  if (error) throw new AppError(500, 'DB_ERROR', error.message);

  // Fetch approved review ratings & sales counts for sorting/badges
  const productIds = (products || []).map((p) => p.id);
  const [reviewsRes, salesRes] = await Promise.all([
    productIds.length
      ? supabase.from('product_reviews').select('product_id, rating').in('product_id', productIds).eq('is_approved', true)
      : Promise.resolve({ data: [] }),
    productIds.length
      ? supabase.from('order_items').select('product_id, quantity').in('product_id', productIds)
      : Promise.resolve({ data: [] }),
  ]);

  const ratingStats = new Map();
  for (const r of reviewsRes.data || []) {
    const prev = ratingStats.get(r.product_id) || { sum: 0, count: 0 };
    prev.sum += Number(r.rating);
    prev.count += 1;
    ratingStats.set(r.product_id, prev);
  }

  const salesCountMap = new Map();
  for (const s of salesRes.data || []) {
    salesCountMap.set(s.product_id, (salesCountMap.get(s.product_id) || 0) + Number(s.quantity || 0));
  }

  let enriched = (products || []).map((p) => {
    const rStat = ratingStats.get(p.id);
    const avgRating = rStat ? Number((rStat.sum / rStat.count).toFixed(1)) : null;
    const effectivePrice = Number(p.discount_price ?? p.base_price);
    const baseInv = (p.inventory || []).find((i) => !i.variant_id) || (p.inventory || [])[0];
    const inStockFlag =
      p.is_available &&
      (!baseInv || !baseInv.track_inventory || baseInv.allow_negative_stock || Number(baseInv.stock_quantity) > 0);
    const sortedImages = (p.images || []).sort((a, b) => a.display_order - b.display_order);

    return {
      ...p,
      images: sortedImages,
      variants: (p.variants || []).filter((v) => v.is_active),
      effective_price: effectivePrice,
      average_rating: avgRating,
      review_count: rStat?.count || 0,
      units_sold: salesCountMap.get(p.id) || 0,
      in_stock: inStockFlag,
    };
  });

  if (search && String(search).trim()) {
    const q = String(search).trim().toLowerCase();
    enriched = enriched.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.short_description || '').toLowerCase().includes(q) ||
        (p.full_description || '').toLowerCase().includes(q) ||
        (p.category?.name || '').toLowerCase().includes(q) ||
        (p.subcategory?.name || '').toLowerCase().includes(q)
    );
  }

  if (category) {
    enriched = enriched.filter((p) => p.category?.slug === category || p.category_id === category);
  }
  if (subcategory) {
    enriched = enriched.filter((p) => p.subcategory?.slug === subcategory || p.subcategory_id === subcategory);
  }
  if (minPrice !== undefined && minPrice !== '') {
    enriched = enriched.filter((p) => p.effective_price >= Number(minPrice));
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    enriched = enriched.filter((p) => p.effective_price <= Number(maxPrice));
  }
  if (inStock === 'true') {
    enriched = enriched.filter((p) => p.in_stock);
  }
  if (eggless === 'true') {
    enriched = enriched.filter((p) => p.is_eggless_available);
  }
  if (featured === 'true') {
    enriched = enriched.filter((p) => p.is_featured);
  }
  if (productType) {
    enriched = enriched.filter((p) => p.product_type === productType);
  }
  if (minRating) {
    enriched = enriched.filter((p) => (p.average_rating || 0) >= Number(minRating));
  }

  switch (sort) {
    case 'price_asc':
      enriched.sort((a, b) => a.effective_price - b.effective_price);
      break;
    case 'price_desc':
      enriched.sort((a, b) => b.effective_price - a.effective_price);
      break;
    case 'newest':
      enriched.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      break;
    case 'popularity':
      enriched.sort((a, b) => b.units_sold - a.units_sold || Number(b.is_featured) - Number(a.is_featured));
      break;
    case 'rating':
      enriched.sort((a, b) => (b.average_rating || 0) - (a.average_rating || 0));
      break;
    case 'featured':
    default:
      enriched.sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || new Date(b.created_at) - new Date(a.created_at));
      break;
  }

  const total = enriched.length;
  const start = (page - 1) * limit;
  const paged = enriched.slice(start, start + limit);

  return sendSuccess(res, paged, 200, {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit) || 1,
  });
});

export const getStoreProductDetail = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { slugOrId } = req.params;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slugOrId);

  const query = supabase
    .from('products')
    .select(
      `*,
      category:categories!products_category_id_fkey(id, name, slug),
      subcategory:categories!products_subcategory_id_fkey(id, name, slug),
      tax_config:tax_configurations(id, name, tax_mode, cgst_rate, sgst_rate, igst_rate),
      images:product_images(*),
      variants:product_variants(*),
      inventory(id, product_id, variant_id, stock_quantity, unit, track_inventory, allow_negative_stock)`
    )
    .eq('is_active', true)
    .eq('is_archived', false);

  const { data: product, error } = isUuid
    ? await query.eq('id', slugOrId).single()
    : await query.eq('slug', slugOrId).single();

  if (error || !product) throw new AppError(404, 'NOT_FOUND', 'Product not found');

  const [optionGroupsRes, reviewsRes, relatedRes] = await Promise.all([
    supabase
      .from('product_option_groups')
      .select('*, options:product_options(*)')
      .or(`product_id.eq.${product.id},product_id.is.null`)
      .eq('is_active', true)
      .order('display_order', { ascending: true }),
    supabase
      .from('product_reviews')
      .select('id, customer_id, rating, title, review_text, is_verified_purchase, created_at, customer:profiles(full_name)')
      .eq('product_id', product.id)
      .eq('is_approved', true)
      .order('created_at', { ascending: false }),
    supabase
      .from('products')
      .select('id, name, slug, short_description, base_price, discount_price, mrp, is_featured, images:product_images(image_url, is_primary, display_order)')
      .eq('category_id', product.category_id)
      .neq('id', product.id)
      .eq('is_active', true)
      .eq('is_archived', false)
      .limit(4),
  ]);

  product.images = (product.images || []).sort((a, b) => a.display_order - b.display_order);
  product.variants = (product.variants || []).filter((v) => v.is_active);
  product.option_groups = (optionGroupsRes.data || []).map((g) => ({
    ...g,
    options: (g.options || []).filter((o) => o.is_active).sort((a, b) => a.display_order - b.display_order),
  }));

  const reviews = reviewsRes.data || [];
  const avgRating = reviews.length
    ? Number((reviews.reduce((s, r) => s + Number(r.rating), 0) / reviews.length).toFixed(1))
    : null;

  return sendSuccess(res, {
    product,
    reviews,
    rating_summary: {
      average: avgRating,
      count: reviews.length,
    },
    related_products: relatedRes.data || [],
  });
});

export const listStoreGallery = asyncHandler(async (_req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('gallery_images')
    .select('id, title, caption, collection_name, image_url, display_order')
    .eq('is_active', true)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });
  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, data || []);
});

export const listStoreTestimonials = asyncHandler(async (_req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('product_reviews')
    .select('id, rating, title, review_text, is_verified_purchase, created_at, customer:profiles(full_name), product:products(name, slug)')
    .eq('is_approved', true)
    .gte('rating', 4)
    .order('created_at', { ascending: false })
    .limit(6);

  if (error) {
    // Gracefully return empty testimonials if Phase 2 migration table hasn't been created yet
    if (error.code === '42P01' || error.message?.includes('product_reviews')) {
      return sendSuccess(res, []);
    }
    throw new AppError(500, 'DB_ERROR', error.message);
  }
  return sendSuccess(res, data || []);
});

export const submitContactInquiry = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('contact_inquiries')
    .insert(req.validatedBody)
    .select('id, created_at')
    .single();
  if (error) throw new AppError(400, 'INQUIRY_FAILED', error.message);

  await createNotification({
    type: 'contact_inquiry',
    title: 'New Customer Inquiry',
    message: `${req.validatedBody.name} sent a message: ${req.validatedBody.subject || 'General Inquiry'}`,
    entityType: 'contact_inquiry',
    entityId: data.id,
  });

  return sendSuccess(res, { submitted: true, id: data.id }, 201);
});

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const email = req.validatedBody.email.toLowerCase();
  const { error } = await supabase
    .from('newsletter_subscribers')
    .upsert({ email, is_active: true }, { onConflict: 'email' });
  if (error) throw new AppError(400, 'NEWSLETTER_FAILED', error.message);
  return sendSuccess(res, { subscribed: true, email }, 201);
});
