import { Router } from 'express';
import * as auth from '../controllers/authController.js';
import { requireOrganization } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { singleFile } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, registerSchema } from '../validators/schemas.js';

const router = Router();

// The upload middleware runs first because it also parses the multipart text fields.
router.post('/register', authLimiter, singleFile('logo', { optional: true }), validate(registerSchema), auth.register);
router.post('/login', authLimiter, validate(loginSchema), auth.login);
router.post('/logout', auth.logout);
router.get('/me', requireOrganization, auth.me);

export default router;
