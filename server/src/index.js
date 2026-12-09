import { app } from './app.js';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { usesCloudinary } from './services/storage.js';
import { usesSmtp } from './services/email.js';

await connectDatabase(env.mongoUri);

app.listen(env.port, () => {
  console.log(`API running on http://localhost:${env.port}`);
  console.log(`File storage: ${usesCloudinary ? 'Cloudinary' : 'local disk'} | Email: ${usesSmtp ? 'SMTP' : 'console only'}`);
});
