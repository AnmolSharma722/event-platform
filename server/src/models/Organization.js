import mongoose from 'mongoose';
import { imageSchema } from './shared.js';

const organizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    // select: false means the hash is never returned unless we ask for it.
    passwordHash: { type: String, required: true, select: false },
    logo: imageSchema,
    description: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Organization = mongoose.model('Organization', organizationSchema);
