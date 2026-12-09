// Creates demo accounts and sample data. Safe to run more than once.
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { Admin } from './models/Admin.js';
import { Organization } from './models/Organization.js';
import { Event } from './models/Event.js';
import { Registration } from './models/Registration.js';
import { createUniqueSlug } from './utils/slug.js';
import { toDate } from './utils/dates.js';
import { defaultFormFields, defaultSections } from './utils/defaults.js';
import { createRegistrationId, createShortId } from './utils/ids.js';

const DEMO = { email: 'demo@example.com', password: 'Demo@12345' };
const ADMIN = {
  email: process.env.ADMIN_EMAIL || 'admin@example.com',
  password: process.env.ADMIN_PASSWORD || 'Admin@12345',
};

const DAY = 24 * 60 * 60 * 1000;
const isoDay = (offsetDays) => new Date(Date.now() + offsetDays * DAY).toISOString().slice(0, 10);

const content = {
  about: { text: 'A full day of talks, workshops and a hackathon for students and young developers.' },
  schedule: {
    items: [
      { time: '10:00 AM', title: 'Opening keynote', description: 'The year ahead in web development' },
      { time: '11:30 AM', title: 'Hands-on workshop', description: 'Build and deploy a REST API' },
      { time: '2:00 PM', title: 'Mini hackathon', description: 'Teams of up to four' },
    ],
  },
  speakers: { items: [{ name: 'Priya Nair', role: 'Senior Engineer' }, { name: 'Rahul Verma', role: 'Product Designer' }] },
  sponsors: { items: [{ name: 'CloudNine Labs' }, { name: 'ByteWorks' }] },
  venue: { text: 'Main Auditorium, Block A. Parking is available at Gate 2.' },
  faqs: {
    items: [
      { question: 'Is there an entry fee?', answer: 'No, registration is free.' },
      { question: 'Do I need a laptop?', answer: 'Yes, for the workshop and the hackathon.' },
    ],
  },
  contact: { text: 'Write to us for any question.', email: 'hello@techclub.example', phone: '+91 98765 43210' },
};

async function createEvent(organization, { name, dayOffset, categories, people }) {
  const date = isoDay(dayOffset);
  const formFields = [
    ...defaultFormFields(),
    { id: createShortId(), label: 'College / University', type: 'text', required: false, options: [] },
    { id: createShortId(), label: 'Year of Study', type: 'dropdown', required: false, options: ['1st', '2nd', '3rd', '4th'] },
  ];
  const [nameField, emailField, phoneField] = formFields;

  const event = await Event.create({
    organization: organization._id,
    slug: await createUniqueSlug(name),
    name,
    description: 'Learn, build and meet people who love technology.',
    category: 'Technology',
    date,
    startTime: '10:00',
    endTime: '17:00',
    startsAt: toDate(date, '10:00'),
    endsAt: toDate(date, '17:00'),
    mode: 'offline',
    venue: 'Main Auditorium, Block A',
    organizerName: 'Tech Club',
    contactEmail: 'hello@techclub.example',
    contactPhone: '+91 98765 43210',
    landingPage: {
      heading: name,
      subheading: 'One day of talks, workshops and building',
      highlights: ['Free entry', 'Certificates for participants', 'Prizes for hackathon winners'],
      sections: defaultSections().map((s) => ({ ...s, content: content[s.type] })),
    },
    formFields,
    ticketCategories: categories,
    maxRegistrations: categories.reduce((sum, c) => sum + c.quantity, 0),
    registrationStartsAt: new Date(Date.now() - 20 * DAY),
    registrationEndsAt: toDate(date, '09:00'),
    status: 'published',
  });

  for (let i = 0; i < people.length; i += 1) {
    const category = event.ticketCategories[i % event.ticketCategories.length];
    const email = `${people[i].split(' ')[0].toLowerCase()}${i}@example.com`;
    const phone = `98765${String(10000 + i)}`;
    const createdAt = new Date(Date.now() - ((people.length - i) % 7) * DAY - (dayOffset < 0 ? -dayOffset * DAY : 0));
    await Registration.create({
      registrationId: createRegistrationId(),
      event: event._id,
      organization: organization._id,
      ticketCategoryId: category._id,
      ticketCategoryName: category.name,
      name: people[i],
      email,
      phone,
      answers: [
        { fieldId: nameField.id, label: nameField.label, type: 'text', value: people[i] },
        { fieldId: emailField.id, label: emailField.label, type: 'email', value: email },
        { fieldId: phoneField.id, label: phoneField.label, type: 'phone', value: phone },
      ],
      emailStatus: 'logged',
      createdAt,
    });
    category.registeredCount += 1;
    event.registeredCount += 1;
  }
  await event.save();
}

await connectDatabase(env.mongoUri);

if (!(await Admin.exists({ email: ADMIN.email }))) {
  await Admin.create({ email: ADMIN.email, passwordHash: await bcrypt.hash(ADMIN.password, 12) });
}

if (!(await Organization.exists({ email: DEMO.email }))) {
  const organization = await Organization.create({
    name: 'Demo Tech Club',
    email: DEMO.email,
    phone: '+91 98765 43210',
    description: 'A sample organization for reviewers.',
    passwordHash: await bcrypt.hash(DEMO.password, 12),
  });
  const people = ['Aarav Shah', 'Diya Patel', 'Kabir Singh', 'Meera Iyer', 'Ishaan Gupta', 'Ananya Das',
    'Vivaan Joshi', 'Sara Khan', 'Rohan Mehta', 'Nisha Roy', 'Arjun Reddy', 'Tara Bose'];

  await createEvent(organization, {
    name: `TechFest ${new Date(Date.now() + 45 * DAY).getFullYear()}`,
    dayOffset: 45,
    categories: [{ name: 'General', quantity: 100 }, { name: 'Student Pass', quantity: 50 }, { name: 'VIP', quantity: 10 }],
    people,
  });
  await createEvent(organization, {
    name: 'Web Dev Bootcamp',
    dayOffset: -20,
    categories: [{ name: 'General', quantity: 40 }],
    people: people.slice(0, 6),
  });
}

console.log(`Organization login: ${DEMO.email} / ${DEMO.password}`);
console.log(`Admin login:        ${ADMIN.email} / ${ADMIN.password === 'Admin@12345' ? ADMIN.password : '(from ADMIN_PASSWORD)'}`);
await mongoose.disconnect();
