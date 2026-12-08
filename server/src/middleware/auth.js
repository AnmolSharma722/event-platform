import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Organization } from '../models/Organization.js';
import { Admin } from '../models/Admin.js';
import { HttpError } from '../utils/httpError.js';

const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
export const COOKIES = { organization: 'org_token', admin: 'admin_token' };

const cookieOptions = {
  httpOnly: true, // JavaScript cannot read it, which protects it from XSS
  sameSite: 'lax', // not sent on cross-site POSTs, which blocks CSRF
  secure: env.isProduction, // HTTPS only in production
};

export function startSession(res, role, id) {
  const token = jwt.sign({ sub: String(id), role }, env.jwtSecret, { expiresIn: '7d' });
  res.cookie(COOKIES[role], token, { ...cookieOptions, maxAge: SEVEN_DAYS });
}

export function endSession(res, role) {
  res.clearCookie(COOKIES[role], cookieOptions);
}

function readToken(req, role) {
  try {
    const payload = jwt.verify(req.cookies[COOKIES[role]], env.jwtSecret, { algorithms: ['HS256'] });
    return payload.role === role ? payload : null;
  } catch {
    return null;
  }
}

export async function requireOrganization(req, res, next) {
  const payload = readToken(req, 'organization');
  if (!payload) throw new HttpError(401, 'Please log in to continue');

  // Looked up on every request so deactivation takes effect immediately.
  const organization = await Organization.findById(payload.sub);
  if (!organization) throw new HttpError(401, 'Account not found');
  if (!organization.isActive) throw new HttpError(403, 'This account has been deactivated');

  req.organization = organization;
  next();
}

export async function requireAdmin(req, res, next) {
  const payload = readToken(req, 'admin');
  const admin = payload && (await Admin.findById(payload.sub));
  if (!admin) throw new HttpError(401, 'Admin login required');
  req.admin = admin;
  next();
}
