import { getSupabaseAdmin } from '../config/supabase.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';

export const getDashboardSummary = asyncHandler(async (_req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    throw new AppError(503, 'SUPABASE_NOT_CONFIGURED', 'Supabase is not configured');
  }

  const [
    productsRes,
    activeProductsRes,
    categoriesRes,
    customersRes,
    ordersRes,
    recentOrdersRes,
    orderItemsRes,
    inventoryRes,
    logsRes,
    unreadNotificationsRes,
  ] = await Promise.all([
    supabase.from('products').select('id', { count: 'exact', head: true }).eq('is_archived', false),
    supabase
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('is_archived', false)
      .eq('is_active', true),
    supabase.from('categories').select('id', { count: 'exact', head: true }).eq('is_archived', false),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'customer'),
    supabase
      .from('orders')
      .select('id, order_status, payment_status, grand_total, created_at'),
    supabase
      .from('orders')
      .select('id, order_number, customer_name_snapshot, grand_total, order_status, payment_status, fulfilment_method, created_at')
      .order('created_at', { ascending: false })
      .limit(6),
    supabase
      .from('order_items')
      .select('product_id, product_name_snapshot, quantity, line_total'),
    supabase
      .from('inventory')
      .select('id, stock_quantity, low_stock_threshold, unit, track_inventory, product:products(id, name), variant:product_variants(id, variant_name)')
      .eq('track_inventory', true),
    supabase
      .from('activity_logs')
      .select('id, actor_email, action, entity_type, entity_id, created_at')
      .order('created_at', { ascending: false })
      .limit(8),
    supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('is_read', false),
  ]);

  const orders = ordersRes.data || [];
  const orderCounts = {
    total: orders.length,
    pending: 0,
    confirmed: 0,
    preparing: 0,
    ready_for_pickup: 0,
    out_for_delivery: 0,
    delivered: 0,
    cancelled: 0,
  };

  let totalSales = 0;
  let paidRevenue = 0;
  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(now.getDate() - 30);
  let last30DaysRevenue = 0;

  for (const order of orders) {
    if (order.order_status in orderCounts) {
      orderCounts[order.order_status] += 1;
    }
    const amount = Number(order.grand_total || 0);
    if (order.order_status !== 'cancelled') {
      totalSales += amount;
      if (order.payment_status === 'paid') {
        paidRevenue += amount;
      }
      if (new Date(order.created_at) >= thirtyDaysAgo) {
        last30DaysRevenue += amount;
      }
    }
  }

  // Aggregate popular products solely from actual order_items records
  const productSalesMap = new Map();
  for (const item of orderItemsRes.data || []) {
    const key = item.product_id || item.product_name_snapshot;
    const prev = productSalesMap.get(key) || {
      product_id: item.product_id,
      product_name: item.product_name_snapshot,
      units_sold: 0,
      revenue: 0,
    };
    prev.units_sold += Number(item.quantity || 0);
    prev.revenue = Number((prev.revenue + Number(item.line_total || 0)).toFixed(2));
    productSalesMap.set(key, prev);
  }
  const popularProducts = Array.from(productSalesMap.values())
    .sort((a, b) => b.units_sold - a.units_sold)
    .slice(0, 5);

  // Filter low-stock items cleanly
  const lowStockProducts = (inventoryRes.data || [])
    .filter((row) => Number(row.stock_quantity) <= Number(row.low_stock_threshold))
    .slice(0, 8);

  return sendSuccess(res, {
    stats: {
      totalProducts: productsRes.count || 0,
      activeProducts: activeProductsRes.count || 0,
      totalCategories: categoriesRes.count || 0,
      totalCustomers: customersRes.count || 0,
      orders: orderCounts,
      totalSales: Number(totalSales.toFixed(2)),
      paidRevenue: Number(paidRevenue.toFixed(2)),
      last30DaysRevenue: Number(last30DaysRevenue.toFixed(2)),
      unreadNotifications: unreadNotificationsRes.count || 0,
    },
    recentOrders: recentOrdersRes.data || [],
    popularProducts,
    lowStockProducts,
    recentActivities: logsRes.data || [],
  });
});
