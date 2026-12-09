import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { env } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import publicRoutes from './routes/publicRoutes.js';
import organizationRoutes from './routes/organizationRoutes.js';
import { errorHandler, notFound } from './middleware/error.js';
import { UPLOAD_DIR } from './services/storage.js';

const CLIENT_DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');

export const app = express();

app.set('trust proxy', 1); // real client IP behind Render/Railway, used by rate limiting
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        'img-src': ["'self'", 'data:', 'blob:', 'https:', 'http:'],
        'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        'font-src': ["'self'", 'data:', 'https://fonts.gstatic.com'],
        'frame-src': ['https://www.youtube-nocookie.com', 'https://player.vimeo.com'],
        // Only force HTTPS when deployed, so a local production build still works.
        'upgrade-insecure-requests': env.appUrl.startsWith('https') ? [] : null,
      },
    },
    // YouTube refuses to play an embed that sends no referrer.
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);
app.use(express.json({ limit: '300kb' }));
app.use(cookieParser());
app.use('/uploads', express.static(UPLOAD_DIR));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/public', publicRoutes);
app.use('/api', organizationRoutes);
app.use('/api', notFound);

// In production the same server also serves the built React app.
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
  app.get('/{*path}', (req, res) => res.sendFile(path.join(CLIENT_DIST, 'index.html')));
}

app.use(errorHandler);
