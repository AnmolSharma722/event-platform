// No login needed.
import { Router } from 'express';
import * as pub from '../controllers/publicController.js';
import { publicWriteLimiter } from '../middleware/rateLimit.js';
import { singleFile } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { registrationSchema, reportSchema } from '../validators/schemas.js';

const router = Router();

router.get('/events/:slug', pub.getPublicEvent);
router.post('/events/:slug/register', publicWriteLimiter, validate(registrationSchema), pub.registerParticipant);
router.post('/events/:slug/uploads', publicWriteLimiter, singleFile('file', { allowPdf: true }), pub.uploadRegistrationFile);
router.post('/events/:slug/report', publicWriteLimiter, validate(reportSchema), pub.reportEvent);
router.get('/registrations/:registrationId', pub.getConfirmation);
router.get('/registrations/:registrationId/ticket', pub.downloadTicket);

export default router;
