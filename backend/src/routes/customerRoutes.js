import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  addMyCartItem,
  addToWishlist,
  createMyAddress,
  deleteMyAddress,
  deleteMyCartItem,
  deleteMyReview,
  getMyOrderDetail,
  listMyAddresses,
  listMyCart,
  listMyOrders,
  listMyReviews,
  listMyWishlist,
  mergeGuestCart,
  placeCustomerOrder,
  previewCheckout,
  removeFromWishlist,
  setDefaultAddress,
  submitCustomCakeRequest,
  submitOrUpdateReview,
  updateMyAddress,
  updateMyCartItem,
  validateCustomerCoupon,
} from '../controllers/customerPortalController.js';
import { requireAuth } from '../middleware/auth.js';
import { imageUpload } from '../middleware/upload.js';
import { validateBody } from '../middleware/validate.js';
import {
  addressSchema,
  cartItemSchema,
  cartMergeSchema,
  cartUpdateSchema,
  checkoutPreviewSchema,
  couponValidateSchema,
  customCakeRequestSchema,
  placeOrderSchema,
  reviewSchema,
  wishlistToggleSchema,
} from '../validators/customerValidators.js';

const router = Router();

const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMITED', message: 'Too many order requests. Please wait a moment.' },
  },
});

router.use(requireAuth);

// Addresses
router.get('/addresses', listMyAddresses);
router.post('/addresses', validateBody(addressSchema), createMyAddress);
router.put('/addresses/:id', validateBody(addressSchema), updateMyAddress);
router.patch('/addresses/:id/default', setDefaultAddress);
router.delete('/addresses/:id', deleteMyAddress);

// Wishlist
router.get('/wishlist', listMyWishlist);
router.post('/wishlist', validateBody(wishlistToggleSchema), addToWishlist);
router.delete('/wishlist/:productId', removeFromWishlist);

// Cart
router.get('/cart', listMyCart);
router.post('/cart', validateBody(cartItemSchema), addMyCartItem);
router.post('/cart/merge', validateBody(cartMergeSchema), mergeGuestCart);
router.patch('/cart/:id', validateBody(cartUpdateSchema), updateMyCartItem);
router.delete('/cart/:id', deleteMyCartItem);

// Coupons & Checkout
router.post('/coupons/validate', validateBody(couponValidateSchema), validateCustomerCoupon);
router.post('/checkout/preview', validateBody(checkoutPreviewSchema), previewCheckout);
router.post('/orders', orderLimiter, validateBody(placeOrderSchema), placeCustomerOrder);

// Custom Cake Request (multipart upload to private bucket + quote order)
router.post(
  '/custom-cakes',
  orderLimiter,
  imageUpload.single('reference_image'),
  validateBody(customCakeRequestSchema),
  submitCustomCakeRequest
);

// Orders & Tracking
router.get('/orders', listMyOrders);
router.get('/orders/:id', getMyOrderDetail);

// Reviews
router.get('/reviews', listMyReviews);
router.post('/reviews', validateBody(reviewSchema), submitOrUpdateReview);
router.delete('/reviews/:id', deleteMyReview);

export default router;
