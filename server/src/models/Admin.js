import mongoose from 'mongoose';

// Platform owners live in their own collection, so an organization
// account can never become an admin by changing a field.
const adminSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true }
);

export const Admin = mongoose.model('Admin', adminSchema);
