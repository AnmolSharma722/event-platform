import { createShortId } from './ids.js';

const section = (type, title, content = {}) => ({ id: createShortId(), type, title, visible: true, content });

export function defaultSections() {
  return [
    section('about', 'About the Event'),
    section('schedule', 'Event Schedule', { items: [] }),
    section('speakers', 'Speakers & Guests', { items: [] }),
    section('sponsors', 'Our Sponsors', { items: [] }),
    section('venue', 'Venue Details'),
    section('faqs', 'Frequently Asked Questions', { items: [] }),
    section('contact', 'Contact Information'),
  ];
}

const field = (label, type, required, system = null) => ({
  id: createShortId(),
  label,
  type,
  required,
  system,
  options: [],
});

export function defaultFormFields() {
  return [
    field('Full Name', 'text', true, 'name'),
    field('Email', 'email', true, 'email'),
    field('Phone', 'phone', true, 'phone'),
  ];
}
