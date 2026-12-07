import { Router } from 'express';
import {
  assignIndividualPermissions,
  assignOrderToStaff,
  createAdminTask,
  createRole,
  createStaffMember,
  deleteAdminTask,
  deleteRole,
  deleteStaffMember,
  getAdminStaffReports,
  getStaffMemberDetail,
  listAdminStaffActivity,
  listAdminTasks,
  listOrderAssignments,
  listPermissionsCatalog,
  listRoles,
  listStaffMembers,
  updateAdminTask,
  updateRole,
  updateStaffMember,
  updateStaffStatus,
  uploadStaffAvatar,
} from '../controllers/adminStaffController.js';
import { getAdminProfile, updateAdminProfile } from '../controllers/authController.js';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
  uploadCategoryImage,
} from '../controllers/categoryController.js';
import {
  createBanner,
  createGalleryItem,
  deleteBanner,
  deleteGalleryItem,
  listBanners,
  listGallery,
  listWebsiteContent,
  updateBanner,
  updateGalleryItem,
  upsertWebsiteContent,
  uploadBannerImage,
} from '../controllers/contentController.js';
import { getCustomerById, listCustomers } from '../controllers/customerController.js';
import { createCoupon, deleteCoupon, listCoupons, updateCoupon } from '../controllers/couponController.js';
import { getDashboardSummary } from '../controllers/dashboardController.js';
import {
  adjustStock,
  listInventory,
  listStockMovements,
  updateInventorySettings,
  upsertInventoryConfig,
} from '../controllers/inventoryController.js';
import {
  listActivityLogs,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../controllers/logsController.js';
import {
  getOrderById,
  listOrders,
  setCustomCakeQuote,
  updateOrderNotes,
  updateOrderStatus,
} from '../controllers/orderController.js';
import {
  archiveProduct,
  createOptionGroup,
  createOptionItem,
  createProduct,
  createVariant,
  deleteOptionGroup,
  deleteOptionItem,
  deleteProductImage,
  deleteVariant,
  getProductById,
  listAllVariants,
  listOptionGroups,
  listProducts,
  reorderProductImages,
  setPrimaryProductImage,
  updateProduct,
  updateVariant,
  uploadProductImages,
} from '../controllers/productController.js';
import {
  getAllSettings,
  updateBusinessSettings,
  updateDeliverySettings,
  updateOperatingHours,
  updatePickupSettings,
} from '../controllers/settingsController.js';
import {
  createTaxConfig,
  deleteTaxConfig,
  getInvoiceById,
  listInvoices,
  listTaxConfigs,
  updateTaxConfig,
} from '../controllers/taxInvoiceController.js';
import { requireAdmin } from '../middleware/auth.js';
import { imageUpload } from '../middleware/upload.js';
import { validateBody } from '../middleware/validate.js';
import {
  adminProfileUpdateSchema,
  bannerSchema,
  businessSettingsSchema,
  categorySchema,
  couponSchema,
  deliverySettingsSchema,
  gallerySchema,
  inventoryCreateSchema,
  operatingHoursSchema,
  optionGroupSchema,
  optionItemSchema,
  orderNotesSchema,
  orderStatusUpdateSchema,
  pickupSettingsSchema,
  productSchema,
  stockAdjustSchema,
  taxConfigSchema,
  variantSchema,
  websiteContentSchema,
} from '../validators/adminValidators.js';
import { adminQuoteSchema } from '../validators/customerValidators.js';
import {
  adminAssignPermissionsSchema,
  adminCreateStaffSchema,
  adminOrderAssignSchema,
  adminRoleSchema,
  adminStaffStatusSchema,
  adminTaskSchema,
  adminUpdateStaffSchema,
} from '../validators/staffValidators.js';

const router = Router();

// Every admin route requires verified Supabase JWT + active admin profile
router.use(...requireAdmin);

// Auth / Profile
router.get('/auth/me', getAdminProfile);
router.patch('/auth/profile', validateBody(adminProfileUpdateSchema), updateAdminProfile);

// Dashboard
router.get('/dashboard', getDashboardSummary);

// Categories
router.get('/categories', listCategories);
router.post('/categories', validateBody(categorySchema), createCategory);
router.put('/categories/:id', validateBody(categorySchema), updateCategory);
router.post('/categories/:id/image', imageUpload.single('image'), uploadCategoryImage);
router.delete('/categories/:id', deleteCategory);

// Products & Images
router.get('/products', listProducts);
router.post('/products', validateBody(productSchema), createProduct);
router.get('/products/:id', getProductById);
router.put('/products/:id', validateBody(productSchema), updateProduct);
router.patch('/products/:id/archive', archiveProduct);
router.post('/products/:id/images', imageUpload.array('images', 10), uploadProductImages);
router.patch('/products/:id/images/:imageId/primary', setPrimaryProductImage);
router.patch('/products/:id/images/reorder', reorderProductImages);
router.delete('/products/:id/images/:imageId', deleteProductImage);

// Variants & Customization Options
router.get('/variants', listAllVariants);
router.post('/variants', validateBody(variantSchema), createVariant);
router.put('/variants/:variantId', validateBody(variantSchema), updateVariant);
router.delete('/variants/:variantId', deleteVariant);

router.get('/option-groups', listOptionGroups);
router.post('/option-groups', validateBody(optionGroupSchema), createOptionGroup);
router.delete('/option-groups/:groupId', deleteOptionGroup);
router.post('/options', validateBody(optionItemSchema), createOptionItem);
router.delete('/options/:optionId', deleteOptionItem);

// Inventory
router.get('/inventory', listInventory);
router.post('/inventory', validateBody(inventoryCreateSchema), upsertInventoryConfig);
router.patch('/inventory/:id', updateInventorySettings);
router.post('/inventory/:id/adjust', validateBody(stockAdjustSchema), adjustStock);
router.get('/inventory/movements', listStockMovements);

// Orders
router.get('/orders', listOrders);
router.get('/orders/:id', getOrderById);
router.patch('/orders/:id/status', validateBody(orderStatusUpdateSchema), updateOrderStatus);
router.patch('/orders/:id/notes', validateBody(orderNotesSchema), updateOrderNotes);
router.patch('/orders/:id/quote', validateBody(adminQuoteSchema), setCustomCakeQuote);

// Customers
router.get('/customers', listCustomers);
router.get('/customers/:id', getCustomerById);

// Coupons
router.get('/coupons', listCoupons);
router.post('/coupons', validateBody(couponSchema), createCoupon);
router.put('/coupons/:id', validateBody(couponSchema), updateCoupon);
router.delete('/coupons/:id', deleteCoupon);

// Content (Banners, Gallery, Website Content)
router.get('/banners', listBanners);
router.post('/banners', validateBody(bannerSchema), createBanner);
router.put('/banners/:id', validateBody(bannerSchema), updateBanner);
router.post('/banners/:id/image', imageUpload.single('image'), uploadBannerImage);
router.delete('/banners/:id', deleteBanner);

router.get('/gallery', listGallery);
router.post('/gallery', imageUpload.single('image'), createGalleryItem);
router.put('/gallery/:id', validateBody(gallerySchema), updateGalleryItem);
router.delete('/gallery/:id', deleteGalleryItem);

router.get('/website-content', listWebsiteContent);
router.put('/website-content', validateBody(websiteContentSchema), upsertWebsiteContent);

// Taxes & Invoices
router.get('/taxes', listTaxConfigs);
router.post('/taxes', validateBody(taxConfigSchema), createTaxConfig);
router.put('/taxes/:id', validateBody(taxConfigSchema), updateTaxConfig);
router.delete('/taxes/:id', deleteTaxConfig);
router.get('/invoices', listInvoices);
router.get('/invoices/:id', getInvoiceById);

// Settings (Business, Hours, Delivery, Pickup)
router.get('/settings', getAllSettings);
router.put('/settings/business', validateBody(businessSettingsSchema), updateBusinessSettings);
router.put('/settings/hours', validateBody(operatingHoursSchema), updateOperatingHours);
router.put('/settings/delivery', validateBody(deliverySettingsSchema), updateDeliverySettings);
router.put('/settings/pickup', validateBody(pickupSettingsSchema), updatePickupSettings);

// Notifications & Activity Logs
router.get('/notifications', listNotifications);
router.patch('/notifications/read-all', markAllNotificationsRead);
router.patch('/notifications/:id/read', markNotificationRead);
router.get('/activity-logs', listActivityLogs);

// Staff, Roles, Permissions, Tasks & Performance Reports (Admin Only)
router.get('/staff/activity', listAdminStaffActivity);
router.get('/staff/reports', getAdminStaffReports);
router.get('/staff', listStaffMembers);
router.post('/staff', validateBody(adminCreateStaffSchema), createStaffMember);
router.get('/staff/:id', getStaffMemberDetail);
router.patch('/staff/:id', validateBody(adminUpdateStaffSchema), updateStaffMember);
router.patch('/staff/:id/status', validateBody(adminStaffStatusSchema), updateStaffStatus);
router.post('/staff/:id/avatar', imageUpload.single('image'), uploadStaffAvatar);
router.delete('/staff/:id', deleteStaffMember);

router.get('/roles', listRoles);
router.post('/roles', validateBody(adminRoleSchema), createRole);
router.patch('/roles/:id', validateBody(adminRoleSchema), updateRole);
router.delete('/roles/:id', deleteRole);

router.get('/permissions', listPermissionsCatalog);
router.post('/permissions/assign', validateBody(adminAssignPermissionsSchema), assignIndividualPermissions);

router.get('/orders/:id/assignments', listOrderAssignments);
router.post('/orders/:id/assign', validateBody(adminOrderAssignSchema), assignOrderToStaff);

router.get('/tasks', listAdminTasks);
router.post('/tasks', validateBody(adminTaskSchema), createAdminTask);
router.patch('/tasks/:id', validateBody(adminTaskSchema), updateAdminTask);
router.delete('/tasks/:id', deleteAdminTask);

export default router;
