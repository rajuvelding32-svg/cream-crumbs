import { Router } from 'express';
import { getMyProfile, updateMyProfile } from '../controllers/customerPortalController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { profileUpdateSchema } from '../validators/customerValidators.js';

const router = Router();

router.use(requireAuth);
router.get('/me', getMyProfile);
router.patch('/profile', validateBody(profileUpdateSchema), updateMyProfile);

export default router;
