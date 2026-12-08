import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const limiter = (limit, message) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => env.isTest,
    message: { message },
  });

export const authLimiter = limiter(30, 'Too many attempts. Try again in a few minutes.');
export const publicWriteLimiter = limiter(60, 'Too many requests. Try again in a few minutes.');
