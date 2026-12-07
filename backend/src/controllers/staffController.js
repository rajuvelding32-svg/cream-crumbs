import { getSupabaseAdmin } from '../config/supabase.js';
import { createNotification } from '../services/activityLogService.js';
import { notifyStaff, recordStaffActivity } from '../services/rbacService.js';
import { getSignedUrl } from '../services/storageService.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { parsePagination } from '../utils/helpers.js';
import { VALID_ORDER_TRANSITIONS } from '../validators/adminValidators.js';

export const getStaffMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    user: req.user,
    staff_profile: req.staffProfile,
    roles: req.staffRoles,
    permissions: Array.from(req.permissions),
  });
});

export const recordStaffLoginAudit = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const now = new Date().toISOString();

  await supabase
    .from('staff_profiles')
    .update({ last_login_at: now })
    .eq('user_id', req.user.id);

  await recordStaffActivity({
    supabase,
    staffUserId: req.user.id,
    action: 'staff_login',
    module: 'auth',
    entityType: 'staff_profile',
    entityId: req.staffProfile.id,
    newValues: { last_login_at: now },
    correlationId: req.correlationId,
  });

  return sendSuccess(res, { recorded: true, last_login_at: now });
});

export const recordStaffLogoutAudit = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  await recordStaffActivity({
    supabase,
    staffUserId: req.user.id,
    action: 'staff_logout',
    module: 'auth',
    entityType: 'staff_profile',
    entityId: req.staffProfile.id,
    correlationId: req.correlationId,
  });
  return sendSuccess(res, { recorded: true });
});

export const updateStaffSelfProfile = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { full_name, phone } = req.validatedBody;
  const previous = { full_name: req.user.full_name, phone: req.user.phone };

  const { data, error } = await supabase
    .from('profiles')
    .update({ full_name, phone: phone || null })
    .eq('id', req.user.id)
    .select('id, email, full_name, phone, role, avatar_url, is_active')
    .single();

  if (error) throw new AppError(400, 'PROFILE_UPDATE_FAILED', error.message);

  await recordStaffActivity({
    supabase,
    staffUserId: req.user.id,
    action: 'staff_profile_updated',
    module: 'profile',
    entityType: 'profile',
    entityId: req.user.id,
    previousValues: previous,
    newValues: { full_name: data.full_name, phone: data.phone },
    correlationId: req.correlationId,
  });

  return sendSuccess(res, { user: data });
});

export const getStaffDashboard = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const perms = req.permissions;

  const [tasksRes, assignmentsRes, unreadRes, logsRes] = await Promise.all([
    supabase
      .from('staff_tasks')
      .select('id, title, priority, status, due_at, created_at')
      .eq('assigned_to', req.user.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('staff_order_assignments')
      .select(
        'id, assignment_type, delivery_status, assigned_at, order:orders(id, order_number, order_status, order_type, fulfilment_method, scheduled_date, customer_name_snapshot)'
      )
      .eq('staff_user_id', req.user.id)
      .order('assigned_at', { ascending: false }),
    supabase
      .from('staff_notifications')
      .select('id', { count: 'exact', head: true })
      .eq('recipient_user_id', req.user.id)
      .eq('is_read', false),
    supabase
      .from('staff_activity_logs')
      .select('id, action, module, entity_type, created_at')
      .eq('staff_user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(8),
  ]);

  const tasks = tasksRes.data || [];
  const assignments = assignmentsRes.data || [];

  const summary = {
    tasks: {
      total: tasks.length,
      pending: tasks.filter((t) => t.status === 'pending' || t.status === 'in_progress').length,
      completed: tasks.filter((t) => t.status === 'completed').length,
    },
    unreadNotifications: unreadRes.count || 0,
  };

  // Permission-gated operational summaries (never expose unauthorized modules)
  if (perms.has('orders.view') || perms.has('orders.view_assigned') || perms.has('orders.view_all')) {
    let allOrders = [];
    if (perms.has('orders.view_all')) {
      const { data } = await supabase
        .from('orders')
        .select('id, order_number, order_status, order_type, fulfilment_method, scheduled_date, customer_name_snapshot')
        .order('created_at', { ascending: false })
        .limit(50);
      allOrders = data || [];
    } else {
      allOrders = assignments.map((a) => a.order).filter(Boolean);
    }
    summary.orders = {
      assignedCount: assignments.filter((a) => a.assignment_type !== 'delivery').length,
      pending: allOrders.filter((o) => o.order_status === 'pending').length,
      preparing: allOrders.filter((o) => o.order_status === 'preparing').length,
      customRequests: allOrders.filter((o) => o.order_type === 'custom').length,
    };
  }

  if (perms.has('inventory.view')) {
    const { data: invRows } = await supabase
      .from('inventory')
      .select('id, stock_quantity, low_stock_threshold, unit, track_inventory, product:products(id, name, is_archived)')
      .eq('track_inventory', true);
    const activeInv = (invRows || []).filter((r) => !r.product?.is_archived);
    summary.inventory = {
      trackedItems: activeInv.length,
      lowStockCount: activeInv.filter((r) => Number(r.stock_quantity) <= Number(r.low_stock_threshold)).length,
    };
  }

  if (perms.has('delivery.view')) {
    const deliveries = assignments.filter((a) => a.assignment_type === 'delivery');
    summary.deliveries = {
      total: deliveries.length,
      active: deliveries.filter((d) => !['delivered', 'delivery_failed'].includes(d.delivery_status)).length,
      completed: deliveries.filter((d) => d.delivery_status === 'delivered').length,
    };
  }

  return sendSuccess(res, {
    staff: {
      ...req.user,
      staff_profile: req.staffProfile,
      roles: req.staffRoles,
    },
    summary,
    recentTasks: tasks.slice(0, 5),
    assignedOrders: assignments.slice(0, 6),
    recentActivities: logsRes.data || [],
  });
});

// Orders (Strictly scoped to assigned unless orders.view_all)
export const listStaffOrders = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const perms = req.permissions;
  const { page, limit, from, to } = parsePagination(req.query);
  const { order_status, search } = req.query;

  let assignedOrderIds = null;
  if (!perms.has('orders.view_all')) {
    const { data: assignments } = await supabase
      .from('staff_order_assignments')
      .select('order_id')
      .eq('staff_user_id', req.user.id);
    assignedOrderIds = [...new Set((assignments || []).map((a) => a.order_id))];
    if (assignedOrderIds.length === 0) {
      return sendSuccess(res, [], 200, { page, limit, total: 0, totalPages: 1 });
    }
  }

  let query = supabase
    .from('orders')
    .select(
      'id, order_number, order_type, fulfilment_method, order_status, scheduled_date, scheduled_time_slot, customer_name_snapshot, created_at',
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (assignedOrderIds) query = query.in('id', assignedOrderIds);
  if (order_status) query = query.eq('order_status', order_status);
  if (search && String(search).trim()) {
    const q = String(search).trim();
    query = query.or(`order_number.ilike.%${q}%,customer_name_snapshot.ilike.%${q}%`);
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

export const getStaffOrderById = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const perms = req.permissions;
  const { id } = req.params;

  if (!perms.has('orders.view_all')) {
    const { data: assignment } = await supabase
      .from('staff_order_assignments')
      .select('id')
      .eq('order_id', id)
      .eq('staff_user_id', req.user.id)
      .limit(1)
      .maybeSingle();
    if (!assignment) {
      throw new AppError(403, 'FORBIDDEN', 'You can only access orders assigned to you');
    }
  }

  const { data: order, error } = await supabase
    .from('orders')
    .select(
      `id, order_number, order_type, fulfilment_method, order_status, payment_status,
      scheduled_date, scheduled_time_slot, customer_name_snapshot, customer_phone_snapshot,
      delivery_address_snapshot, pickup_details_snapshot, customer_notes, admin_notes, created_at,
      items:order_items(id, product_name_snapshot, variant_label_snapshot, quantity),
      customizations:order_customizations(id, flavour, size_label, design_theme, toppings, personalised_message, extra_notes, review_status),
      reference_images:order_reference_images(*),
      status_history:order_status_history(id, from_status, to_status, note, created_at)`
    )
    .eq('id', id)
    .single();

  if (error || !order) throw new AppError(404, 'NOT_FOUND', 'Order not found');

  // Redact phone/address unless customer contact or delivery view permission is granted
  if (!perms.has('customers.view_contact') && !perms.has('delivery.view')) {
    order.customer_phone_snapshot = null;
  }

  if (Array.isArray(order.reference_images) && order.reference_images.length) {
    order.reference_images = await Promise.all(
      order.reference_images.map(async (img) => ({
        ...img,
        signed_url: await getSignedUrl('custom-cake-references', img.storage_path, 3600),
      }))
    );
  }

  order.status_history = (order.status_history || []).sort(
    (a, b) => new Date(b.created_at) - new Date(a.created_at)
  );

  return sendSuccess(res, order);
});

export const updateStaffOrderStatus = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const perms = req.permissions;
  const { id } = req.params;
  const { order_status: nextStatus, note } = req.validatedBody;

  if (!perms.has('orders.view_all')) {
    const { data: assignment } = await supabase
      .from('staff_order_assignments')
      .select('id')
      .eq('order_id', id)
      .eq('staff_user_id', req.user.id)
      .limit(1)
      .maybeSingle();
    if (!assignment) {
      throw new AppError(403, 'FORBIDDEN', 'You can only update orders assigned to you');
    }
  }

  if (nextStatus === 'confirmed' && !perms.has('orders.confirm') && !perms.has('orders.update_status')) {
    throw new AppError(403, 'PERMISSION_DENIED', 'Missing permission to confirm orders');
  }
  if (nextStatus === 'cancelled' && !perms.has('orders.cancel')) {
    throw new AppError(403, 'PERMISSION_DENIED', 'Missing orders.cancel permission');
  }

  const { data: existing, error: fetchErr } = await supabase
    .from('orders')
    .select('id, order_number, order_status')
    .eq('id', id)
    .single();
  if (fetchErr || !existing) throw new AppError(404, 'NOT_FOUND', 'Order not found');

  const allowedNext = VALID_ORDER_TRANSITIONS[existing.order_status] || [];
  if (!allowedNext.includes(nextStatus)) {
    throw new AppError(
      400,
      'INVALID_STATUS_TRANSITION',
      `Cannot transition from "${existing.order_status}" to "${nextStatus}"`
    );
  }

  const { data: updated, error: updateErr } = await supabase
    .from('orders')
    .update({ order_status: nextStatus })
    .eq('id', id)
    .select('id, order_number, order_status, updated_at')
    .single();
  if (updateErr) throw new AppError(400, 'ORDER_UPDATE_FAILED', updateErr.message);

  const { data: latestHist } = await supabase
    .from('order_status_history')
    .select('id')
    .eq('order_id', id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (latestHist) {
    await supabase
      .from('order_status_history')
      .update({
        changed_by: req.user.id,
        note: note || `Updated by staff (${req.user.full_name || req.user.email})`,
      })
      .eq('id', latestHist.id);
  }

  await recordStaffActivity({
    supabase,
    staffUserId: req.user.id,
    action: 'order_status_updated',
    module: 'orders',
    entityType: 'order',
    entityId: id,
    previousValues: { order_status: existing.order_status },
    newValues: { order_status: nextStatus, note },
    correlationId: req.correlationId,
  });

  await createNotification({
    type: 'staff_order_update',
    title: `Staff Updated ${existing.order_number}`,
    message: `${req.user.full_name || req.user.email} moved order to ${nextStatus}.`,
    entityType: 'order',
    entityId: id,
  });

  return sendSuccess(res, updated);
});

export const updateStaffOrderNotes = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  if (!req.permissions.has('orders.view_all')) {
    const { data: assignment } = await supabase
      .from('staff_order_assignments')
      .select('id')
      .eq('order_id', id)
      .eq('staff_user_id', req.user.id)
      .limit(1)
      .maybeSingle();
    if (!assignment) throw new AppError(403, 'FORBIDDEN', 'Order is not assigned to you');
  }

  const { data, error } = await supabase
    .from('orders')
    .update({ admin_notes: req.validatedBody.admin_notes })
    .eq('id', id)
    .select('id, admin_notes')
    .single();
  if (error || !data) throw new AppError(404, 'NOT_FOUND', 'Order not found');
  return sendSuccess(res, data);
});

// Products & Inventory (Permitted fields only — no pricing/GST edits)
export const listStaffProducts = asyncHandler(async (_req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('products')
    .select(
      'id, name, sku, product_type, prep_time_hours, is_available, is_active, category:categories!products_category_id_fkey(name), variants:product_variants(id, variant_name, size_label, flavour, is_active)'
    )
    .eq('is_archived', false)
    .order('name', { ascending: true });
  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, data || []);
});

export const updateStaffProductAvailability = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { is_available } = req.validatedBody;

  const { data: prev } = await supabase.from('products').select('is_available').eq('id', id).single();
  if (!prev) throw new AppError(404, 'NOT_FOUND', 'Product not found');

  const { data, error } = await supabase
    .from('products')
    .update({ is_available })
    .eq('id', id)
    .select('id, name, is_available')
    .single();
  if (error) throw new AppError(400, 'PRODUCT_UPDATE_FAILED', error.message);

  await recordStaffActivity({
    supabase,
    staffUserId: req.user.id,
    action: 'product_availability_updated',
    module: 'products',
    entityType: 'product',
    entityId: id,
    previousValues: { is_available: prev.is_available },
    newValues: { is_available },
    correlationId: req.correlationId,
  });

  return sendSuccess(res, data);
});

export const listStaffInventory = asyncHandler(async (_req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('inventory')
    .select(
      '*, product:products(id, name, sku, is_archived), variant:product_variants(id, variant_name, sku)'
    )
    .order('updated_at', { ascending: false });
  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, (data || []).filter((r) => !r.product?.is_archived));
});

export const adjustStaffStock = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { quantity_change, movement_type, reason } = req.validatedBody;

  const { data: before } = await supabase
    .from('inventory')
    .select('stock_quantity, product_id')
    .eq('id', id)
    .single();

  const { data, error } = await supabase.rpc('adjust_inventory_stock', {
    p_inventory_id: id,
    p_quantity_change: quantity_change,
    p_movement_type: movement_type,
    p_reason: reason,
    p_acted_by: req.user.id,
  });
  if (error) throw new AppError(400, 'STOCK_ADJUST_FAILED', error.message);

  await recordStaffActivity({
    supabase,
    staffUserId: req.user.id,
    action: 'inventory_adjusted',
    module: 'inventory',
    entityType: 'inventory',
    entityId: id,
    previousValues: { stock_quantity: before?.stock_quantity },
    newValues: { stock_quantity: data.stock_quantity, quantity_change, reason },
    correlationId: req.correlationId,
  });

  if (data.track_inventory && Number(data.stock_quantity) <= Number(data.low_stock_threshold)) {
    await notifyStaff({
      supabase,
      recipientUserId: req.user.id,
      type: 'low_stock',
      title: 'Low Stock Alert',
      message: `Stock is now ${data.stock_quantity} ${data.unit}.`,
      linkPath: '/staff/inventory',
      entityType: 'inventory',
      entityId: id,
    });
  }

  return sendSuccess(res, data);
});

export const listStaffStockMovements = asyncHandler(async (_req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('stock_movements')
    .select('*, product:products(name), variant:product_variants(variant_name), actor:profiles(full_name, email)')
    .order('created_at', { ascending: false })
    .limit(40);
  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, data || []);
});

// Deliveries
export const listStaffDeliveries = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('staff_order_assignments')
    .select(
      `id, delivery_status, notes, assigned_at, updated_at,
      order:orders(id, order_number, order_status, fulfilment_method, scheduled_date, scheduled_time_slot, customer_name_snapshot, customer_phone_snapshot, delivery_address_snapshot)`
    )
    .eq('staff_user_id', req.user.id)
    .eq('assignment_type', 'delivery')
    .order('assigned_at', { ascending: false });

  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, data || []);
});

export const updateStaffDeliveryStatus = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { delivery_status, notes } = req.validatedBody;

  const { data: existing } = await supabase
    .from('staff_order_assignments')
    .select('*')
    .eq('id', id)
    .eq('staff_user_id', req.user.id)
    .eq('assignment_type', 'delivery')
    .single();

  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Assigned delivery not found');

  const { data, error } = await supabase
    .from('staff_order_assignments')
    .update({
      delivery_status,
      ...(notes !== undefined ? { notes } : {}),
    })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new AppError(400, 'DELIVERY_UPDATE_FAILED', error.message);

  // Sync underlying order status cleanly when out_for_delivery / delivered
  if (delivery_status === 'out_for_delivery' || delivery_status === 'delivered') {
    await supabase
      .from('orders')
      .update({ order_status: delivery_status })
      .eq('id', existing.order_id);
  }

  await recordStaffActivity({
    supabase,
    staffUserId: req.user.id,
    action: 'delivery_status_updated',
    module: 'delivery',
    entityType: 'staff_order_assignment',
    entityId: id,
    previousValues: { delivery_status: existing.delivery_status },
    newValues: { delivery_status, notes },
    correlationId: req.correlationId,
  });

  return sendSuccess(res, data);
});

// Customer Support
export const listStaffSupportCustomers = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const canSeeContact = req.permissions.has('customers.view_contact');
  const fields = canSeeContact
    ? 'id, full_name, email, phone, is_active, created_at'
    : 'id, full_name, is_active, created_at';

  let query = supabase
    .from('profiles')
    .select(fields)
    .eq('role', 'customer')
    .order('created_at', { ascending: false })
    .limit(50);

  if (req.query.search && String(req.query.search).trim()) {
    const q = String(req.query.search).trim();
    query = canSeeContact
      ? query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%`)
      : query.ilike('full_name', `%${q}%`);
  }

  const { data, error } = await query;
  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, data || []);
});

export const listStaffSupportInquiries = asyncHandler(async (_req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('contact_inquiries')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, data || []);
});

export const updateStaffSupportInquiry = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { status, note } = req.validatedBody;

  const { data: existing } = await supabase
    .from('contact_inquiries')
    .select('*')
    .eq('id', id)
    .single();
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Inquiry not found');

  const nextNotes = Array.isArray(existing.support_notes) ? [...existing.support_notes] : [];
  if (note) {
    nextNotes.push({
      staff_id: req.user.id,
      staff_name: req.user.full_name || req.user.email,
      note,
      created_at: new Date().toISOString(),
    });
  }

  const { data, error } = await supabase
    .from('contact_inquiries')
    .update({
      ...(status ? { status } : {}),
      support_notes: nextNotes,
      assigned_to: existing.assigned_to || req.user.id,
    })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new AppError(400, 'INQUIRY_UPDATE_FAILED', error.message);

  await recordStaffActivity({
    supabase,
    staffUserId: req.user.id,
    action: 'support_inquiry_updated',
    module: 'support',
    entityType: 'contact_inquiry',
    entityId: id,
    previousValues: { status: existing.status },
    newValues: { status: data.status, note },
    correlationId: req.correlationId,
  });

  return sendSuccess(res, data);
});

// Tasks
export const listStaffTasks = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('staff_tasks')
    .select('*, assigner:profiles!staff_tasks_assigned_by_fkey(full_name, email)')
    .eq('assigned_to', req.user.id)
    .order('created_at', { ascending: false });
  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, data || []);
});

export const getStaffTaskById = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('staff_tasks')
    .select('*, assigner:profiles!staff_tasks_assigned_by_fkey(full_name, email)')
    .eq('id', req.params.id)
    .eq('assigned_to', req.user.id)
    .single();
  if (error || !data) throw new AppError(404, 'NOT_FOUND', 'Assigned task not found');
  return sendSuccess(res, data);
});

export const updateStaffTask = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { id } = req.params;
  const { status, comment } = req.validatedBody;

  const { data: existing } = await supabase
    .from('staff_tasks')
    .select('*')
    .eq('id', id)
    .eq('assigned_to', req.user.id)
    .single();

  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Task not found or not assigned to you');

  if (status === 'completed' && !req.permissions.has('tasks.complete')) {
    throw new AppError(403, 'PERMISSION_DENIED', 'Missing tasks.complete permission');
  }

  const nextComments = Array.isArray(existing.comments) ? [...existing.comments] : [];
  if (comment) {
    nextComments.push({
      author_id: req.user.id,
      author_name: req.user.full_name || req.user.email,
      comment,
      created_at: new Date().toISOString(),
    });
  }

  const patch = {
    comments: nextComments,
    ...(status ? { status } : {}),
    ...(status === 'completed' ? { completed_at: new Date().toISOString() } : {}),
  };

  const { data, error } = await supabase
    .from('staff_tasks')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new AppError(400, 'TASK_UPDATE_FAILED', error.message);

  await recordStaffActivity({
    supabase,
    staffUserId: req.user.id,
    action: status === 'completed' ? 'task_completed' : 'task_updated',
    module: 'tasks',
    entityType: 'staff_task',
    entityId: id,
    previousValues: { status: existing.status },
    newValues: { status: data.status, comment },
    correlationId: req.correlationId,
  });

  return sendSuccess(res, data);
});

// Staff Notifications
export const listStaffNotifications = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  let query = supabase
    .from('staff_notifications')
    .select('*', { count: 'exact' })
    .eq('recipient_user_id', req.user.id)
    .order('created_at', { ascending: false })
    .limit(40);

  if (req.query.unreadOnly === 'true') {
    query = query.eq('is_read', false);
  }

  const { data, error, count } = await query;
  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, data || [], 200, { total: count || 0 });
});

export const markStaffNotificationRead = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('staff_notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('id', req.params.id)
    .eq('recipient_user_id', req.user.id)
    .select('*')
    .single();
  if (error || !data) throw new AppError(404, 'NOT_FOUND', 'Notification not found');
  return sendSuccess(res, data);
});

export const markAllStaffNotificationsRead = asyncHandler(async (req, res) => {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from('staff_notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('recipient_user_id', req.user.id)
    .eq('is_read', false);
  if (error) throw new AppError(500, 'DB_ERROR', error.message);
  return sendSuccess(res, { updated: true });
});
