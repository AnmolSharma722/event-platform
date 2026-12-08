import mongoose from 'mongoose';
import { Event } from '../models/Event.js';
import { HttpError } from '../utils/httpError.js';

// Server-side access control: the query includes the logged-in organization,
// so another organization's event simply does not exist for this request.
export async function loadOwnEvent(req, res, next) {
  const { eventId } = req.params;
  const event =
    mongoose.isValidObjectId(eventId) &&
    (await Event.findOne({ _id: eventId, organization: req.organization._id }));

  if (!event) throw new HttpError(404, 'Event not found');
  req.event = event;
  next();
}
