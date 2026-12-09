import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { Event } from '../models/Event.js';
import { Organization } from '../models/Organization.js';
import { Registration } from '../models/Registration.js';
import { env } from '../config/env.js';
import { saveFile } from '../services/storage.js';
import { sendConfirmationEmail } from '../services/email.js';
import { writeTicketPdf } from '../services/ticket.js';
import { validateAnswers } from '../utils/formValidation.js';
import { getRegistrationState } from '../utils/registrationState.js';
import { publicEvent } from '../utils/serialize.js';
import { createRegistrationId } from '../utils/ids.js';
import { HttpError } from '../utils/httpError.js';

// Drafts, taken-down events and deactivated organizations all look like "not found".
async function findVisibleEvent(slug) {
  const event = await Event.findOne({ slug, status: { $ne: 'draft' }, takenDown: false });
  const organization = event && (await Organization.findOne({ _id: event.organization, isActive: true }));
  if (!organization) throw new HttpError(404, 'This event does not exist or is no longer available');
  return { event, organization };
}

export async function getPublicEvent(req, res) {
  const { event, organization } = await findVisibleEvent(req.params.slug);
  res.json({ event: publicEvent(event, organization) });
}

export async function uploadRegistrationFile(req, res) {
  const { event } = await findVisibleEvent(req.params.slug);
  if (!getRegistrationState(event).open || !event.formFields.some((f) => f.type === 'file')) {
    throw new HttpError(400, 'File upload is not available for this event');
  }
  const { url } = await saveFile(req.file);
  const name = req.file.originalname.slice(0, 120);
  // The signed token proves the URL came from this upload, so a visitor
  // cannot submit an arbitrary link as their "file".
  const token = jwt.sign({ url, name, event: String(event._id) }, env.jwtSecret, { expiresIn: '2h' });
  res.status(201).json({ token, name });
}

function resolveFiles(event, data) {
  const resolved = { ...data };
  const errors = {};
  for (const field of event.formFields.filter((f) => f.type === 'file')) {
    const token = resolved[field.id];
    if (!token) continue;
    try {
      const file = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
      if (file.event !== String(event._id) || !file.url) throw new Error('wrong event');
      resolved[field.id] = { url: file.url, name: file.name };
    } catch {
      errors[field.id] = 'Please upload the file again';
      delete resolved[field.id];
    }
  }
  return { resolved, errors };
}

/**
 * Takes one seat atomically. The conditions and the increment happen in a
 * single database operation, so two people can never get the last seat.
 */
function reserveSeat(eventId, categoryId) {
  const now = new Date();
  return Event.findOneAndUpdate(
    {
      _id: eventId,
      status: 'published',
      takenDown: false,
      registrationsClosed: false,
      endsAt: { $gte: now },
      registrationStartsAt: { $lte: now },
      registrationEndsAt: { $gte: now },
      'ticketCategories._id': categoryId,
      $expr: {
        $and: [
          { $lt: ['$registeredCount', '$maxRegistrations'] },
          {
            $anyElementTrue: {
              $map: {
                input: '$ticketCategories',
                as: 't',
                in: { $and: [{ $eq: ['$$t._id', categoryId] }, { $lt: ['$$t.registeredCount', '$$t.quantity'] }] },
              },
            },
          },
        ],
      },
    },
    { $inc: { registeredCount: 1, 'ticketCategories.$.registeredCount': 1 } },
    { returnDocument: 'after' }
  );
}

const releaseSeat = (eventId, categoryId) =>
  Event.updateOne(
    { _id: eventId, 'ticketCategories._id': categoryId },
    { $inc: { registeredCount: -1, 'ticketCategories.$.registeredCount': -1 } }
  );

export async function registerParticipant(req, res) {
  const { event } = await findVisibleEvent(req.params.slug);

  const state = getRegistrationState(event);
  if (!state.open) throw new HttpError(409, state.message);

  const category = event.ticketCategories.id(req.body.ticketCategoryId);
  if (!category) throw new HttpError(400, 'Choose a ticket category', { ticketCategoryId: 'Choose a ticket category' });

  const files = resolveFiles(event, req.body.answers);
  const { answers, errors } = validateAnswers(event.formFields, files.resolved);
  const allErrors = { ...errors, ...files.errors };
  if (Object.keys(allErrors).length) {
    throw new HttpError(400, 'Please correct the highlighted fields', allErrors);
  }

  const valueOf = (system) => {
    const field = event.formFields.find((f) => f.system === system);
    return answers.find((a) => a.fieldId === field?.id)?.value ?? '';
  };
  const email = valueOf('email');
  const duplicate = () => new HttpError(409, 'This email is already registered for this event');
  if (await Registration.exists({ event: event._id, email })) throw duplicate();

  const categoryId = new mongoose.Types.ObjectId(String(category._id));
  if (!(await reserveSeat(event._id, categoryId))) {
    throw new HttpError(409, `Sorry, no seats are left in "${category.name}"`);
  }

  let registration;
  try {
    registration = await Registration.create({
      registrationId: createRegistrationId(),
      event: event._id,
      organization: event.organization,
      ticketCategoryId: categoryId,
      ticketCategoryName: category.name,
      name: valueOf('name'),
      email,
      phone: valueOf('phone'),
      answers,
    });
  } catch (error) {
    await releaseSeat(event._id, categoryId); // give the seat back
    // The unique index catches two requests with the same email at the same moment.
    throw error.code === 11000 ? duplicate() : error;
  }

  res.status(201).json({ registrationId: registration.registrationId });
  sendConfirmationEmail(event, registration); // not awaited: the visitor does not wait for SMTP
}

async function findRegistration(registrationId) {
  const registration = await Registration.findOne({ registrationId });
  const event = registration && (await Event.findById(registration.event));
  if (!event) throw new HttpError(404, 'Registration not found');
  return { registration, event };
}

// Anyone holding the (random, unguessable) ID can see this summary.
export async function getConfirmation(req, res) {
  const { registration, event } = await findRegistration(req.params.registrationId);
  const { registrationId, name, email, ticketCategoryName, createdAt } = registration;
  res.json({
    registration: { registrationId, name, email, ticketCategoryName, createdAt },
    event: {
      name: event.name,
      slug: event.slug,
      date: event.date,
      startTime: event.startTime,
      endTime: event.endTime,
      mode: event.mode,
      venue: event.venue,
      status: event.status,
      theme: event.landingPage.theme,
    },
  });
}

export async function downloadTicket(req, res) {
  const { registration, event } = await findRegistration(req.params.registrationId);
  if (event.status === 'cancelled') throw new HttpError(410, 'This event has been cancelled');
  await writeTicketPdf(res, event, registration);
}

export async function reportEvent(req, res) {
  const { event } = await findVisibleEvent(req.params.slug);
  // Keep only the latest 50 reports so the document cannot grow without limit.
  await Event.updateOne({ _id: event._id }, { $push: { reports: { $each: [{ reason: req.body.reason }], $slice: -50 } } });
  res.status(201).json({ message: 'Thank you. Our team will review this event.' });
}
