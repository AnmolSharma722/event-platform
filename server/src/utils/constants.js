export const FIELD_TYPES = ['text', 'textarea', 'email', 'phone', 'number', 'dropdown', 'radio', 'checkbox', 'date', 'file'];
export const OPTION_FIELD_TYPES = ['dropdown', 'radio', 'checkbox'];
export const SECTION_TYPES = ['about', 'schedule', 'speakers', 'sponsors', 'venue', 'faqs', 'contact', 'gallery', 'custom'];
export const TEMPLATES = ['classic', 'bold', 'minimal'];
export const FONTS = ['Inter', 'Poppins', 'Playfair Display', 'Merriweather', 'Space Grotesk'];
export const CATEGORIES = ['Technology', 'Business', 'Education', 'Cultural', 'Sports', 'Workshop', 'Conference', 'Other'];

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Digits with optional +, spaces, dashes and brackets; 7 to 15 digits in total.
export const PHONE_REGEX = /^\+?[\d\s\-()]+$/;
export const isValidPhone = (value) => {
  const digits = value.replace(/\D/g, '').length;
  return PHONE_REGEX.test(value) && digits >= 7 && digits <= 15;
};
