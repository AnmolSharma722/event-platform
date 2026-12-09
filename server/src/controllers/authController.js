import bcrypt from 'bcryptjs';
import { Organization } from '../models/Organization.js';
import { startSession, endSession } from '../middleware/auth.js';
import { saveFile } from '../services/storage.js';
import { HttpError } from '../utils/httpError.js';

const profile = ({ _id, name, email, phone, logo, description }) => ({ _id, name, email, phone, logo, description });

export async function register(req, res) {
  const { password, ...details } = req.body;

  if (await Organization.exists({ email: details.email })) {
    throw new HttpError(409, 'An account with this email already exists', { email: 'Email already registered' });
  }

  const logo = req.file ? await saveFile(req.file) : undefined;
  const passwordHash = await bcrypt.hash(password, 12);
  const organization = await Organization.create({ ...details, passwordHash, logo });

  startSession(res, 'organization', organization._id);
  res.status(201).json({ organization: profile(organization) });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const organization = await Organization.findOne({ email }).select('+passwordHash');

  // One message for both cases, so it does not reveal which emails exist.
  if (!organization || !(await bcrypt.compare(password, organization.passwordHash))) {
    throw new HttpError(401, 'Incorrect email or password');
  }
  if (!organization.isActive) throw new HttpError(403, 'This account has been deactivated');

  startSession(res, 'organization', organization._id);
  res.json({ organization: profile(organization) });
}

export function logout(req, res) {
  endSession(res, 'organization');
  res.status(204).end();
}

export function me(req, res) {
  res.json({ organization: profile(req.organization) });
}
