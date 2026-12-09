import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';

export async function getDashboard(req, res) {
  const organization = req.organization._id;
  const now = new Date();
  const fields = 'name slug date startTime endsAt status registrationsClosed registeredCount maxRegistrations banner takenDown';
  const upcomingFilter = { organization, endsAt: { $gte: now } };

  // Independent queries run in parallel.
  const [totalEvents, activeEvents, totalRegistrations, upcoming, past, recent] = await Promise.all([
    Event.countDocuments({ organization }),
    Event.countDocuments({ ...upcomingFilter, status: 'published', takenDown: false }),
    Registration.countDocuments({ organization }),
    Event.find({ ...upcomingFilter, status: { $ne: 'cancelled' } }).sort({ startsAt: 1 }).limit(6).select(fields),
    Event.find({ organization, endsAt: { $lt: now } }).sort({ startsAt: -1 }).limit(6).select(fields),
    Registration.find({ organization })
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('event', 'name')
      .select('name email ticketCategoryName createdAt event registrationId'),
  ]);

  res.json({ totals: { totalEvents, activeEvents, totalRegistrations }, upcoming, past, recent });
}
