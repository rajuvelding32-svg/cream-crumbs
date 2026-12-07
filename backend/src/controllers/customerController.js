import { getSupabaseAdmin } from '../config/supabase.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { parsePagination } from '../utils/helpers.js';

export const listCustomers = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { page, limit, from, to } = parsePagination(req.query);
  const { search } = req.query;

  let query = supabase
    .from('profiles')
    .select('id, email, full_name, phone, is_active, created_at', { count: 'exact' })
    .eq('role', 'customer')
    .order('created_at', { ascending: false })
    .range(from, to);

  if (search && String(search).trim()) {
    const q = String(search).trim();
    query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%`);
  }

  const { data: customers, error, count } = await query;
  if (error) throw new AppError(500, 'DB_ERROR', error.message);

  // Attach order counts & totals without exposing auth secrets
  const ids = (customers || []).map((c) => c.id);
  let orderStats = new Map();
  if (ids.length) {
    const { data: orders } = await supabase
      .from('orders')
      .select('customer_id, grand_total, order_status')
      .in('customer_id', ids);

    for (const o of orders || []) {
      const prev = orderStats.get(o.customer_id) || { order_count: 0, total_spent: 0 };
      prev.order_count += 1;
      if (o.order_status !== 'cancelled') {
        prev.total_spent = Number((prev.total_spent + Number(o.grand_total || 0)).toFixed(2));
      }
      orderStats.set(o.customer_id, prev);
    }
  }

  const enriched = (customers || []).map((c) => ({
    ...c,
    ...(orderStats.get(c.id) || { order_count: 0, total_spent: 0 }),
  }));

  return sendSuccess(res, enriched, 200, {
    page,
    limit,
    total: count || 0,
    totalPages: Math.ceil((count || 0) / limit) || 1,
  });
});

export const getCustomerById = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;

  const [{ data: profile, error }, { data: addresses }, { data: orders }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, email, full_name, phone, role, is_active, created_at')
      .eq('id', id)
      .eq('role', 'customer')
      .single(),
    supabase.from('customer_addresses').select('*').eq('customer_id', id).order('is_default', { ascending: false }),
    supabase
      .from('orders')
      .select('id, order_number, order_type, fulfilment_method, order_status, payment_status, grand_total, created_at')
      .eq('customer_id', id)
      .order('created_at', { ascending: false }),
  ]);

  if (error || !profile) throw new AppError(404, 'NOT_FOUND', 'Customer not found');

  return sendSuccess(res, {
    customer: profile,
    addresses: addresses || [],
    orders: orders || [],
  });
});
