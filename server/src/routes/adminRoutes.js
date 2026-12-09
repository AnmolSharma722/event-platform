import { Router } from 'express';
import * as admin from '../controllers/adminController.js';
import { requireAdmin } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, organizationStatusSchema, takedownSchema } from '../validators/schemas.js';

const router = Router();

router.post('/login', authLimiter, validate(loginSchema), admin.login);
router.post('/logout', admin.logout);

router.use(requireAdmin);
router.get('/me', admin.me);
router.get('/overview', admin.overview);
router.get('/organizations', admin.listOrganizations);
router.patch('/organizations/:id', validate(organizationStatusSchema), admin.setOrganizationStatus);
router.get('/events', admin.listEvents);
router.patch('/events/:id', validate(takedownSchema), admin.setTakedown);

export default router;
