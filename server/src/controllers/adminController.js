import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { Admin } from '../models/Admin.js';
import { Organization } from '../models/Organization.js';
import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { startSession, endSession } from '../middleware/auth.js';
import { HttpError } from '../utils/httpError.js';

export async function login(req, res) {
  const admin = await Admin.findOne({ email: req.body.email }).select('+passwordHash');
  if (!admin || !(await bcrypt.compare(req.body.password, admin.passwordHash))) {
    throw new HttpError(401, 'Incorrect email or password');
  }
  startSession(res, 'admin', admin._id);
  res.json({ admin: { email: admin.email } });
}

export function logout(req, res) {
  endSession(res, 'admin');
  res.status(204).end();
}

export function me(req, res) {
  res.json({ admin: { email: req.admin.email } });
}

export async function overview(req, res) {
  const [organizations, events, registrations] = await Promise.all([
    Organization.countDocuments(),
    Event.countDocuments(),
    Registration.countDocuments(),
  ]);
  res.json({ organizations, events, registrations });
}

export async function listOrganizations(req, res) {
  const [organizations, counts] = await Promise.all([
    Organization.find().sort({ createdAt: -1 }).lean(),
    // One grouped query instead of one count query per organization.
    Event.aggregate([{ $group: { _id: '$organization', events: { $sum: 1 }, registrations: { $sum: '$registeredCount' } } }]),
  ]);
  const byOrg = new Map(counts.map((c) => [String(c._id), c]));
  res.json({
    organizations: organizations.map((org) => ({
      ...org,
      events: byOrg.get(String(org._id))?.events ?? 0,
      registrations: byOrg.get(String(org._id))?.registrations ?? 0,
    })),
  });
}

async function findByIdOr404(Model, id, label) {
  const doc = mongoose.isValidObjectId(id) && (await Model.findById(id));
  if (!doc) throw new HttpError(404, `${label} not found`);
  return doc;
}

export async function setOrganizationStatus(req, res) {
  const organization = await findByIdOr404(Organization, req.params.id, 'Organization');
  organization.isActive = req.body.isActive;
  await organization.save();
  res.json({ organization });
}

export async function listEvents(req, res) {
  const events = await Event.find()
    .sort({ createdAt: -1 })
    .populate('organization', 'name')
    .select('name slug date endsAt status takenDown takedownReason registeredCount reports organization')
    .lean();
  res.json({ events });
}

export async function setTakedown(req, res) {
  const event = await findByIdOr404(Event, req.params.id, 'Event');
  event.takenDown = req.body.takenDown;
  event.takedownReason = req.body.takenDown ? req.body.reason : '';
  await event.save();
  res.json({ event });
}
