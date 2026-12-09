// Everything here needs a logged-in organization.
import { Router } from 'express';
import * as events from '../controllers/eventController.js';
import * as participants from '../controllers/participantController.js';
import { getDashboard } from '../controllers/dashboardController.js';
import { requireOrganization } from '../middleware/auth.js';
import { loadOwnEvent } from '../middleware/loadOwnEvent.js';
import { singleFile } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { saveFile } from '../services/storage.js';
import * as schemas from '../validators/schemas.js';

const router = Router();
router.use(requireOrganization);

router.get('/dashboard', getDashboard);
router.post('/uploads', singleFile('file'), async (req, res) => res.status(201).json(await saveFile(req.file)));

router.get('/events', events.listEvents);
router.post('/events', validate(schemas.eventDetailsSchema), events.createEvent);

// All /events/:eventId routes pass the ownership check first.
const eventRouter = Router({ mergeParams: true });
router.use('/events/:eventId', loadOwnEvent, eventRouter);

eventRouter.get('/', events.getEvent);
eventRouter.delete('/', events.deleteEvent);
eventRouter.put('/details', validate(schemas.eventDetailsSchema), events.updateDetails);
eventRouter.put('/media', validate(schemas.mediaSchema), events.updateMedia);
eventRouter.put('/landing-page', validate(schemas.landingPageSchema), events.updateLandingPage);
eventRouter.put('/form', validate(schemas.formSchema), events.updateForm);
eventRouter.put('/tickets', validate(schemas.ticketsSchema), events.updateTickets);
eventRouter.post('/status', validate(schemas.statusSchema), events.changeStatus);
eventRouter.get('/stats', events.getStats);
eventRouter.get('/registrations', participants.listParticipants);
eventRouter.get('/registrations/export', participants.exportParticipants);
eventRouter.get('/registrations/:registrationId', participants.getParticipant);

export default router;
