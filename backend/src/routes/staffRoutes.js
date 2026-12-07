import { Router } from 'express';
import {
  requireActiveStaff,
  requireAnyPermission,
  requirePermission,
} from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  adjustStaffStock,
  getStaffDashboard,
  getStaffMe,
  getStaffOrderById,
  getStaffTaskById,
  listStaffDeliveries,
  listStaffInventory,
  listStaffNotifications,
  listStaffOrders,
  listStaffProducts,
  listStaffStockMovements,
  listStaffSupportCustomers,
  listStaffSupportInquiries,
  listStaffTasks,
  markAllStaffNotificationsRead,
  markStaffNotificationRead,
  recordStaffLoginAudit,
  recordStaffLogoutAudit,
  updateStaffDeliveryStatus,
  updateStaffOrderNotes,
  updateStaffOrderStatus,
  updateStaffProductAvailability,
  updateStaffSelfProfile,
  updateStaffSupportInquiry,
  updateStaffTask,
} from '../controllers/staffController.js';
import { stockAdjustSchema } from '../validators/adminValidators.js';
import {
  staffDeliveryStatusSchema,
  staffOrderNotesSchema,
  staffOrderStatusSchema,
  staffProductAvailabilitySchema,
  staffSelfProfileSchema,
  staffSupportUpdateSchema,
  staffTaskUpdateSchema,
} from '../validators/staffValidators.js';

const router = Router();

router.use(...requireActiveStaff);

// Profile & Auth Audits
router.get('/me', getStaffMe);
router.get('/profile', getStaffMe);
router.put('/profile', validateBody(staffSelfProfileSchema), updateStaffSelfProfile);
router.post('/login-audit', recordStaffLoginAudit);
router.post('/logout-audit', recordStaffLogoutAudit);

// Dashboard
router.get('/dashboard', requirePermission('dashboard.view'), getStaffDashboard);

// Orders
router.get(
  '/orders',
  requireAnyPermission('orders.view', 'orders.view_assigned', 'orders.view_all'),
  listStaffOrders
);
router.get(
  '/orders/:id',
  requireAnyPermission('orders.view', 'orders.view_assigned', 'orders.view_all'),
  getStaffOrderById
);
router.patch(
  '/orders/:id/status',
  requireAnyPermission('orders.update_status', 'orders.confirm', 'orders.cancel'),
  validateBody(staffOrderStatusSchema),
  updateStaffOrderStatus
);
router.patch(
  '/orders/:id/notes',
  requireAnyPermission('orders.update_status', 'custom_orders.update'),
  validateBody(staffOrderNotesSchema),
  updateStaffOrderNotes
);

// Products & Inventory
router.get('/products', requirePermission('products.view'), listStaffProducts);
router.patch(
  '/products/:id/availability',
  requirePermission('products.update'),
  validateBody(staffProductAvailabilitySchema),
  updateStaffProductAvailability
);
router.get('/inventory', requirePermission('inventory.view'), listStaffInventory);
router.post(
  '/inventory/:id/adjust',
  requirePermission('inventory.adjust'),
  validateBody(stockAdjustSchema),
  adjustStaffStock
);
router.get('/inventory/movements', requirePermission('inventory.view'), listStaffStockMovements);

// Deliveries
router.get('/deliveries', requirePermission('delivery.view'), listStaffDeliveries);
router.patch(
  '/deliveries/:id/status',
  requirePermission('delivery.update_status'),
  validateBody(staffDeliveryStatusSchema),
  updateStaffDeliveryStatus
);

// Customer Support
router.get('/support/customers', requirePermission('customers.view'), listStaffSupportCustomers);
router.get('/support/inquiries', requirePermission('customers.support'), listStaffSupportInquiries);
router.patch(
  '/support/inquiries/:id',
  requirePermission('customers.support'),
  validateBody(staffSupportUpdateSchema),
  updateStaffSupportInquiry
);

// Tasks
router.get('/tasks', requirePermission('tasks.view'), listStaffTasks);
router.get('/tasks/:id', requirePermission('tasks.view'), getStaffTaskById);
router.patch(
  '/tasks/:id',
  requireAnyPermission('tasks.update', 'tasks.complete'),
  validateBody(staffTaskUpdateSchema),
  updateStaffTask
);

// Notifications
router.get('/notifications', requirePermission('notifications.view'), listStaffNotifications);
router.patch('/notifications/read-all', requirePermission('notifications.manage'), markAllStaffNotificationsRead);
router.patch('/notifications/:id/read', requirePermission('notifications.manage'), markStaffNotificationRead);

export default router;
