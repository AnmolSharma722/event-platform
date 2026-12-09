export const CATEGORIES = ['Technology', 'Business', 'Education', 'Cultural', 'Sports', 'Workshop', 'Conference', 'Other'];
export const FONTS = ['Inter', 'Poppins', 'Playfair Display', 'Merriweather', 'Space Grotesk'];
export const TEMPLATES = [
  { id: 'classic', name: 'Classic', hint: 'Full-width banner with centred title' },
  { id: 'bold', name: 'Bold', hint: 'Colour block beside the banner' },
  { id: 'minimal', name: 'Minimal', hint: 'Text first, quiet layout' },
];
export const SECTION_LABELS = {
  about: 'About the Event',
  schedule: 'Event Schedule',
  speakers: 'Speakers / Guests',
  sponsors: 'Sponsors',
  venue: 'Venue Details',
  faqs: 'FAQs',
  contact: 'Contact Information',
  gallery: 'Photo Gallery',
  custom: 'Custom Section',
};
export const FIELD_TYPE_LABELS = {
  text: 'Short text',
  textarea: 'Long text',
  email: 'Email',
  phone: 'Phone',
  number: 'Number',
  dropdown: 'Dropdown',
  radio: 'Radio buttons',
  checkbox: 'Checkbox',
  date: 'Date',
  file: 'File upload',
};
export const PRESET_FIELDS = [
  { label: 'College / University', type: 'text' },
  { label: 'Course / Branch', type: 'text' },
  { label: 'Year of Study', type: 'dropdown', options: ['1st', '2nd', '3rd', '4th'] },
  { label: 'Company', type: 'text' },
  { label: 'Designation', type: 'text' },
  { label: 'Age', type: 'number', min: 1, max: 120 },
  { label: 'Gender', type: 'radio', options: ['Female', 'Male', 'Other', 'Prefer not to say'] },
  { label: 'Address', type: 'textarea' },
];
