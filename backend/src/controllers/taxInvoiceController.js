import { getSupabaseAdmin } from '../config/supabase.js';
import { logActivity } from '../services/activityLogService.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { parsePagination } from '../utils/helpers.js';

// Tax / GST Configurations
export const listTaxConfigs = asyncHandler(async (_req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('tax_configurations')
    .select('*')
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, data || []);
});

export const createTaxConfig = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const payload = req.validatedBody;
  if (payload.is_default) {
    await supabase.from('tax_configurations').update({ is_default: false }).neq('id', '00000000-0000-0000-0000-000000000000');
  }

  const { data, error } = await supabase
    .from('tax_configurations')
    .insert(payload)
    .select('*')
    .single();
  if (error) throw new AppError(400, 'TAX_CREATE_FAILED', error.message);

  await logActivity({
    actor: req.user,
    action: 'tax_config_created',
    entityType: 'tax_configuration',
    entityId: data.id,
    metadata: { name: data.name },
  });

  return sendSuccess(res, data, 201);
});

export const updateTaxConfig = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const payload = req.validatedBody;
  if (payload.is_default) {
    await supabase.from('tax_configurations').update({ is_default: false }).neq('id', id);
  }

  const { data, error } = await supabase
    .from('tax_configurations')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();
  if (error || !data) throw new AppError(400, 'TAX_UPDATE_FAILED', error?.message || 'Not found');

  await logActivity({
    actor: req.user,
    action: 'tax_config_updated',
    entityType: 'tax_configuration',
    entityId: data.id,
    metadata: { name: data.name },
  });

  return sendSuccess(res, data);
});

export const deleteTaxConfig = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { data: existing } = await supabase
    .from('tax_configurations')
    .select('id, is_default')
    .eq('id', id)
    .single();
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Tax configuration not found');
  if (existing.is_default) {
    throw new AppError(400, 'CANNOT_DELETE_DEFAULT_TAX', 'Cannot delete the default tax configuration');
  }

  const { error } = await supabase.from('tax_configurations').delete().eq('id', id);
  if (error) throw new AppError(400, 'TAX_DELETE_FAILED', error.message);
  return sendSuccess(res, { deleted: true, id });
});

// Immutable Invoices
export const listInvoices = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { page, limit, from, to } = parsePagination(req.query);
  const { search } = req.query;

  let query = supabase
    .from('invoices')
    .select('*, order:orders(id, order_number, order_status, payment_status)', { count: 'exact' })
    .order('issued_at', { ascending: false })
    .range(from, to);

  if (search && String(search).trim()) {
    const q = String(search).trim();
    query = query.or(`invoice_number.ilike.%${q}%,customer_name_snapshot.ilike.%${q}%`);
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

export const getInvoiceById = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { data, error } = await supabase
    .from('invoices')
    .select('*, items:invoice_items(*), order:orders(id, order_number, order_status, payment_status, fulfilment_method)')
    .eq('id', id)
    .single();

  if (error || !data) throw new AppError(404, 'NOT_FOUND', 'Invoice not found');
  return sendSuccess(res, data);
});
