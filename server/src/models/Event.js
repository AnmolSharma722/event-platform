import mongoose from 'mongoose';
import { imageSchema } from './shared.js';
import { FIELD_TYPES, SECTION_TYPES, TEMPLATES, FONTS } from '../utils/constants.js';

const sectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    type: { type: String, enum: SECTION_TYPES, required: true },
    title: String,
    visible: { type: Boolean, default: true },
    // Shape depends on the section type; it is validated with Zod before saving.
    content: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

const formFieldSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, enum: FIELD_TYPES, required: true },
    required: { type: Boolean, default: false },
    placeholder: String,
    options: [String],
    min: Number, // minimum length (text) or minimum value (number)
    max: Number,
    // "name" and "email" are locked fields; "phone" marks the searchable phone.
    system: { type: String, enum: ['name', 'email', 'phone', null], default: null },
  },
  { _id: false }
);

// Ticket categories are embedded so that one atomic update can check
// both the category quota and the event-wide limit.
const ticketCategorySchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, default: '' },
  quantity: { type: Number, required: true, min: 1 },
  registeredCount: { type: Number, default: 0, min: 0 },
});

const eventSchema = new mongoose.Schema(
  {
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    slug: { type: String, required: true, unique: true },

    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    category: { type: String, default: 'Other' },
    date: { type: String, required: true }, // YYYY-MM-DD
    startTime: { type: String, required: true }, // HH:mm
    endTime: { type: String, required: true },
    startsAt: { type: Date, required: true }, // derived, used for sorting
    endsAt: { type: Date, required: true }, // derived, used for upcoming / past
    mode: { type: String, enum: ['online', 'offline'], default: 'offline' },
    venue: { type: String, default: '' },
    onlineLink: { type: String, default: '' },
    organizerName: { type: String, default: '' },
    contactEmail: { type: String, default: '' },
    contactPhone: { type: String, default: '' },

    banner: imageSchema,
    logo: imageSchema,
    gallery: [imageSchema],
    videoUrl: { type: String, default: '' },

    landingPage: {
      template: { type: String, enum: TEMPLATES, default: 'classic' },
      theme: {
        primaryColor: { type: String, default: '#4f46e5' },
        backgroundColor: { type: String, default: '#ffffff' },
        textColor: { type: String, default: '#111827' },
        font: { type: String, enum: FONTS, default: 'Inter' },
      },
      heading: { type: String, default: '' },
      subheading: { type: String, default: '' },
      highlights: [String],
      sections: [sectionSchema],
    },

    formFields: [formFieldSchema],

    ticketCategories: [ticketCategorySchema],
    maxRegistrations: { type: Number, required: true, min: 1 },
    registeredCount: { type: Number, default: 0, min: 0 },
    registrationStartsAt: { type: Date, required: true },
    registrationEndsAt: { type: Date, required: true },

    status: { type: String, enum: ['draft', 'published', 'cancelled'], default: 'draft' },
    registrationsClosed: { type: Boolean, default: false },

    // Moderation (admin panel)
    takenDown: { type: Boolean, default: false },
    takedownReason: { type: String, default: '' },
    reports: [{ _id: false, reason: String, createdAt: { type: Date, default: Date.now } }],
  },
  { timestamps: true, minimize: false }
);

export const Event = mongoose.model('Event', eventSchema);
