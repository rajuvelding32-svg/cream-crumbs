import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  getStoreBootstrap,
  getStoreProductDetail,
  listStoreGallery,
  listStoreProducts,
  listStoreTestimonials,
  submitContactInquiry,
  subscribeNewsletter,
} from '../controllers/storeController.js';
import { validateBody } from '../middleware/validate.js';
import { contactInquirySchema, newsletterSchema } from '../validators/customerValidators.js';

const router = Router();

const publicFormLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMITED', message: 'Too many submissions. Please try again shortly.' },
  },
});

router.get('/bootstrap', getStoreBootstrap);
router.get('/products', listStoreProducts);
router.get('/products/:slugOrId', getStoreProductDetail);
router.get('/gallery', listStoreGallery);
router.get('/testimonials', listStoreTestimonials);
router.post('/contact', publicFormLimiter, validateBody(contactInquirySchema), submitContactInquiry);
router.post('/newsletter', publicFormLimiter, validateBody(newsletterSchema), subscribeNewsletter);

export default router;
