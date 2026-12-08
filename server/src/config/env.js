import 'dotenv/config';

const isTest = process.env.NODE_ENV === 'test';
const isProduction = process.env.NODE_ENV === 'production';

// Fail at start-up instead of failing on the first request.
if (!isTest) {
  for (const key of ['MONGO_URI', 'JWT_SECRET']) {
    if (!process.env[key]) {
      throw new Error(`Missing environment variable ${key}. Copy .env.example to .env and fill it in.`);
    }
  }
}

export const env = {
  isTest,
  isProduction,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET || 'test-only-secret',
  appUrl: (process.env.APP_URL || 'http://localhost:5173').replace(/\/$/, ''),
  tzOffset: process.env.APP_TZ_OFFSET || '+05:30',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.MAIL_FROM || 'Event Platform <no-reply@example.com>',
  },
};
