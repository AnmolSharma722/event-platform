// Client-side checks give instant feedback. The server repeats all of them,
// because anything in the browser can be bypassed.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isEmail = (value) => EMAIL.test(value.trim());

export const isPhone = (value) => {
  const digits = value.replace(/\D/g, '').length;
  return /^\+?[\d\s\-()]+$/.test(value.trim()) && digits >= 7 && digits <= 15;
};

export function validateField(field, value) {
  const empty = value === undefined || value === '' || value === false || (Array.isArray(value) && !value.length);
  if (empty || (typeof value === 'string' && !value.trim())) return field.required ? `${field.label} is required` : null;

  if (field.type === 'email' && !isEmail(value)) return 'Enter a valid email address';
  if (field.type === 'phone' && !isPhone(value)) return 'Enter a valid phone number';

  if (field.type === 'number') {
    const number = Number(value);
    if (Number.isNaN(number)) return 'Enter a number';
    if (field.min != null && number < field.min) return `Must be at least ${field.min}`;
    if (field.max != null && number > field.max) return `Must be at most ${field.max}`;
  }
  if (field.type === 'text' || field.type === 'textarea') {
    const length = value.trim().length;
    if (field.min != null && length < field.min) return `Must be at least ${field.min} characters`;
    if (field.max != null && length > field.max) return `Must be at most ${field.max} characters`;
  }
  return null;
}
