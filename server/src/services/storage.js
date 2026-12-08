import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';

export const UPLOAD_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');

const { cloudName, apiKey, apiSecret } = env.cloudinary;
export const usesCloudinary = Boolean(cloudName && apiKey && apiSecret);
if (usesCloudinary) {
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
}

function uploadToCloudinary(file) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'event-platform', resource_type: 'auto' },
      (error, result) => (error ? reject(error) : resolve({ url: result.secure_url, publicId: result.public_id }))
    );
    stream.end(file.buffer);
  });
}

// Used when no Cloudinary keys are set, so the app runs without any account.
async function saveToDisk(file) {
  const filename = `${crypto.randomUUID()}.${file.detected.ext}`;
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, filename), file.buffer);
  return { url: `/uploads/${filename}`, publicId: filename };
}

export const saveFile = (file) => (usesCloudinary ? uploadToCloudinary(file) : saveToDisk(file));
