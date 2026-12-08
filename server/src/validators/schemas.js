import { z } from 'zod';
import { CATEGORIES, FIELD_TYPES, FONTS, OPTION_FIELD_TYPES, SECTION_TYPES, TEMPLATES, isValidPhone } from '../utils/constants.js';

const text = (max) => z.string().trim().max(max);
const required = (max, label) => text(max).min(1, `${label} is required`);
const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address'));
const optionalEmail = z.union([z.literal(''), email]);
const phone = z.string().trim().refine(isValidPhone, 'Enter a valid phone number');
const optionalPhone = z.union([z.literal(''), phone]);
// Only http(s) links, so nobody can store a "javascript:" URL.
const link = z.union([z.literal(''), z.url({ protocol: /^https?$/, error: 'Enter a full link starting with http' }).max(500)]);
// Images are either uploaded to this server or hosted over http(s).
const imageUrl = z.union([link, z.string().regex(/^\/uploads\/[\w.-]+$/, 'Invalid image')]);
const image = z.object({ url: imageUrl, publicId: text(300).optional() }).nullable();
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a colour like #4f46e5');
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date is required');
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time is required');

export const registerSchema = z.object({
  name: required(120, 'Organization name'),
  email,
  phone,
  password: z.string().min(8, 'Use at least 8 characters').max(72)
    .regex(/[A-Za-z]/, 'Include at least one letter')
    .regex(/\d/, 'Include at least one number'),
  description: text(1000).default(''),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required').max(72),
});

export const eventDetailsSchema = z
  .object({
    name: required(120, 'Event name').min(3, 'Use at least 3 characters'),
    description: required(5000, 'Description'),
    category: z.enum(CATEGORIES),
    date,
    startTime: time,
    endTime: time,
    mode: z.enum(['online', 'offline']),
    venue: text(300).default(''),
    onlineLink: link.default(''),
    organizerName: required(120, 'Organizer name'),
    contactEmail: email,
    contactPhone: optionalPhone.default(''),
  })
  .superRefine((data, ctx) => {
    if (data.endTime <= data.startTime) {
      ctx.addIssue({ code: 'custom', path: ['endTime'], message: 'End time must be after start time' });
    }
    if (data.mode === 'offline' && !data.venue) {
      ctx.addIssue({ code: 'custom', path: ['venue'], message: 'Venue is required for offline events' });
    }
  });

export const mediaSchema = z.object({
  banner: image,
  logo: image,
  gallery: z.array(z.object({ url: imageUrl, publicId: text(300).optional() })).max(12),
  videoUrl: link,
});

const sectionItem = z.object({
  time: text(50),
  title: text(200),
  description: text(1000),
  name: text(120),
  role: text(160),
  photo: imageUrl,
  logo: imageUrl,
  website: link,
  question: text(300),
  answer: text(2000),
}).partial();

const section = z.object({
  id: required(40, 'Section id'),
  type: z.enum(SECTION_TYPES),
  title: text(120),
  visible: z.boolean(),
  content: z.object({
    text: text(5000),
    image: imageUrl,
    mapLink: link,
    email: optionalEmail,
    phone: optionalPhone,
    items: z.array(sectionItem).max(50),
  }).partial().default({}),
});

export const landingPageSchema = z.object({
  template: z.enum(TEMPLATES),
  theme: z.object({ primaryColor: color, backgroundColor: color, textColor: color, font: z.enum(FONTS) }),
  heading: text(150),
  subheading: text(300),
  highlights: z.array(required(200, 'Highlight')).max(12),
  sections: z.array(section).max(20),
});

const formField = z.object({
  id: required(40, 'Field id').regex(/^\w+$/),
  label: required(100, 'Label'),
  type: z.enum(FIELD_TYPES),
  required: z.boolean(),
  placeholder: text(150).optional(),
  options: z.array(required(100, 'Option')).max(50).default([]),
  min: z.number().nullable().optional(),
  max: z.number().nullable().optional(),
  system: z.enum(['name', 'email', 'phone']).nullable().default(null),
});

export const formSchema = z.object({ formFields: z.array(formField).min(2).max(30) }).superRefine(({ formFields }, ctx) => {
  const issue = (message) => ctx.addIssue({ code: 'custom', path: ['formFields'], message });
  const ids = formFields.map((f) => f.id);
  if (new Set(ids).size !== ids.length) issue('Field ids must be unique');

  for (const system of ['name', 'email']) {
    const matches = formFields.filter((f) => f.system === system);
    const expectedType = system === 'email' ? 'email' : 'text';
    if (matches.length !== 1 || !matches[0].required || matches[0].type !== expectedType) {
      issue(`The form needs exactly one required "${system}" field`);
    }
  }
  if (formFields.filter((f) => f.system === 'phone').length > 1) issue('Only one primary phone field is allowed');

  for (const field of formFields) {
    // A dropdown or radio group needs choices. A checkbox may be a single tick box.
    if (OPTION_FIELD_TYPES.includes(field.type) && field.type !== 'checkbox' && field.options.length < 2) {
      issue(`"${field.label}" needs at least two options`);
    }
    if (new Set(field.options).size !== field.options.length) issue(`"${field.label}" has duplicate options`);
    if (field.min != null && field.max != null && field.min > field.max) {
      issue(`"${field.label}": minimum cannot be larger than maximum`);
    }
  }
});

export const ticketsSchema = z
  .object({
    ticketCategories: z.array(z.object({
      _id: z.string().regex(/^[a-f\d]{24}$/i).optional(),
      name: required(60, 'Category name'),
      description: text(200).default(''),
      quantity: z.number().int().min(1, 'Quantity must be at least 1').max(100000),
    })).min(1, 'Add at least one ticket category').max(10),
    maxRegistrations: z.number().int().min(1, 'Limit must be at least 1').max(100000),
    registrationStartsAt: z.coerce.date(),
    registrationEndsAt: z.coerce.date(),
  })
  .superRefine((data, ctx) => {
    if (data.registrationEndsAt <= data.registrationStartsAt) {
      ctx.addIssue({ code: 'custom', path: ['registrationEndsAt'], message: 'Must be after the start date' });
    }
    const names = data.ticketCategories.map((t) => t.name.toLowerCase());
    if (new Set(names).size !== names.length) {
      ctx.addIssue({ code: 'custom', path: ['ticketCategories'], message: 'Category names must be unique' });
    }
  });

export const statusSchema = z.object({ action: z.enum(['publish', 'unpublish', 'close', 'reopen', 'cancel']) });

export const registrationSchema = z.object({
  ticketCategoryId: z.string().regex(/^[a-f\d]{24}$/i, 'Choose a ticket category'),
  answers: z.record(z.string(), z.unknown()),
});

export const reportSchema = z.object({ reason: required(500, 'Reason') });
export const organizationStatusSchema = z.object({ isActive: z.boolean() });
export const takedownSchema = z.object({ takenDown: z.boolean(), reason: text(500).default('') });
