import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { env } from '../config/env.js';
import { createUniqueSlug } from '../utils/slug.js';
import { toDate } from '../utils/dates.js';
import { defaultFormFields, defaultSections } from '../utils/defaults.js';
import { ownerEvent } from '../utils/serialize.js';
import { getSeats } from '../utils/registrationState.js';
import { HttpError } from '../utils/httpError.js';

const withDerivedDates = (details) => ({
  ...details,
  startsAt: toDate(details.date, details.startTime),
  endsAt: toDate(details.date, details.endTime),
});

export async function listEvents(req, res) {
  const events = await Event.find({ organization: req.organization._id })
    .sort({ startsAt: -1 })
    .select('name slug date startTime endsAt status registrationsClosed takenDown registeredCount maxRegistrations banner category');
  res.json({ events });
}

export async function createEvent(req, res) {
  const details = withDerivedDates(req.body);
  if (details.endsAt < new Date()) {
    throw new HttpError(400, 'The event date is in the past', { date: 'Choose a future date' });
  }

  const event = await Event.create({
    ...details,
    organization: req.organization._id,
    slug: await createUniqueSlug(details.name),
    landingPage: { heading: details.name, highlights: [], sections: defaultSections() },
    formFields: defaultFormFields(),
    ticketCategories: [{ name: 'General', quantity: 100 }],
    maxRegistrations: 100,
    registrationStartsAt: new Date(),
    registrationEndsAt: details.endsAt,
  });
  res.status(201).json({ event: ownerEvent(event) });
}

export function getEvent(req, res) {
  res.json({ event: ownerEvent(req.event) });
}

// The slug is not changed on rename, so links already shared keep working.
export async function updateDetails(req, res) {
  req.event.set(withDerivedDates(req.body));
  await req.event.save();
  res.json({ event: ownerEvent(req.event) });
}

export async function updateMedia(req, res) {
  req.event.set(req.body);
  await req.event.save();
  res.json({ event: ownerEvent(req.event) });
}

export async function updateLandingPage(req, res) {
  req.event.landingPage = req.body;
  await req.event.save();
  res.json({ event: ownerEvent(req.event) });
}

export async function updateForm(req, res) {
  req.event.formFields = req.body.formFields;
  await req.event.save();
  res.json({ event: ownerEvent(req.event) });
}

export async function updateTickets(req, res) {
  const { ticketCategories, maxRegistrations, registrationStartsAt, registrationEndsAt } = req.body;
  const event = req.event;

  if (maxRegistrations < event.registeredCount) {
    throw new HttpError(400, `${event.registeredCount} people have already registered. The limit cannot be lower.`);
  }

  const existing = new Map(event.ticketCategories.map((t) => [String(t._id), t]));
  const keptIds = new Set(ticketCategories.map((t) => t._id).filter(Boolean));

  for (const [id, category] of existing) {
    if (!keptIds.has(id) && category.registeredCount > 0) {
      throw new HttpError(400, `"${category.name}" has registrations and cannot be removed`);
    }
  }

  const merged = ticketCategories.map((incoming) => {
    const current = incoming._id && existing.get(incoming._id);
    const registeredCount = current ? current.registeredCount : 0; // never taken from the client
    if (incoming.quantity < registeredCount) {
      throw new HttpError(400, `"${incoming.name}" already has ${registeredCount} registrations`);
    }
    const { _id, ...rest } = incoming;
    return { ...rest, ...(current && { _id: current._id }), registeredCount };
  });

  // Optimistic lock: save only if nobody registered since we read the event,
  // otherwise this write would overwrite the newer seat counts.
  const updated = await Event.findOneAndUpdate(
    { _id: event._id, registeredCount: event.registeredCount },
    { ticketCategories: merged, maxRegistrations, registrationStartsAt, registrationEndsAt },
    { returnDocument: 'after', runValidators: true }
  );
  if (!updated) throw new HttpError(409, 'New registrations arrived while saving. Please try again.');

  res.json({ event: ownerEvent(updated) });
}

export async function changeStatus(req, res) {
  const { action } = req.body;
  const event = req.event;

  if (event.status === 'cancelled') throw new HttpError(400, 'A cancelled event cannot be changed');

  if (action === 'publish') {
    if (event.takenDown) throw new HttpError(403, 'This event was taken down by the platform admin');
    if (event.endsAt < new Date()) throw new HttpError(400, 'This event is already over. Update the date first.');
    event.status = 'published';
  }
  if (action === 'unpublish') event.status = 'draft';
  if (action === 'close') event.registrationsClosed = true;
  if (action === 'reopen') event.registrationsClosed = false;
  if (action === 'cancel') event.status = 'cancelled';

  await event.save();
  res.json({ event: ownerEvent(event) });
}

export async function deleteEvent(req, res) {
  await Registration.deleteMany({ event: req.event._id });
  await req.event.deleteOne();
  res.status(204).end();
}

export async function getStats(req, res) {
  const event = req.event;
  const seats = getSeats(event);

  const timeline = await Registration.aggregate([
    { $match: { event: event._id } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: env.tzOffset } }, count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  res.json({
    total: event.registeredCount,
    maxRegistrations: event.maxRegistrations,
    remaining: seats.remaining,
    categories: seats.categories,
    timeline: timeline.map(({ _id, count }) => ({ date: _id, count })),
  });
}
