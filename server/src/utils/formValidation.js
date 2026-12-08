import { EMAIL_REGEX, isValidPhone } from './constants.js';

const isEmpty = (value) =>
  value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);

// Returns { value } when valid or { error } when not.
function checkValue(field, raw) {
  if (field.type === 'checkbox') {
    // With options it is a multi-select; without options it is a single tick box.
    if (!field.options?.length) {
      return typeof raw === 'boolean' ? { value: raw } : { error: 'Invalid value' };
    }
    const valid = Array.isArray(raw) && raw.every((item) => field.options.includes(item));
    return valid ? { value: [...new Set(raw)] } : { error: 'Choose from the given options' };
  }

  if (typeof raw !== 'string' && typeof raw !== 'number') return { error: 'Invalid value' };
  const text = String(raw).trim();

  switch (field.type) {
    case 'email':
      return EMAIL_REGEX.test(text) && text.length <= 200
        ? { value: text.toLowerCase() }
        : { error: 'Enter a valid email address' };
    case 'phone':
      return isValidPhone(text) ? { value: text } : { error: 'Enter a valid phone number' };
    case 'number': {
      const number = Number(text);
      if (!Number.isFinite(number)) return { error: 'Enter a number' };
      if (field.min != null && number < field.min) return { error: `Must be at least ${field.min}` };
      if (field.max != null && number > field.max) return { error: `Must be at most ${field.max}` };
      return { value: number };
    }
    case 'date': {
      const date = new Date(`${text}T00:00:00Z`);
      const valid = /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
      return valid ? { value: text } : { error: 'Enter a valid date' };
    }
    case 'dropdown':
    case 'radio':
      return field.options.includes(text) ? { value: text } : { error: 'Choose from the given options' };
    default: {
      const limit = field.type === 'textarea' ? 2000 : 300;
      if (text.length > limit) return { error: `Must be ${limit} characters or fewer` };
      if (field.min != null && text.length < field.min) return { error: `Must be at least ${field.min} characters` };
      if (field.max != null && text.length > field.max) return { error: `Must be at most ${field.max} characters` };
      return { value: text };
    }
  }
}

/**
 * Validates submitted data against the organizer's form definition.
 * Only fields that exist in the definition are kept.
 * File values are verified beforehand by the caller.
 */
export function validateAnswers(formFields, data = {}) {
  const answers = [];
  const errors = {};

  for (const field of formFields) {
    const raw = typeof data[field.id] === 'string' ? data[field.id].trim() : data[field.id];
    const missing = isEmpty(raw) || (field.type === 'checkbox' && raw === false);

    if (missing) {
      if (field.required) errors[field.id] = `${field.label} is required`;
      continue;
    }

    const result = field.type === 'file' ? { value: raw } : checkValue(field, raw);
    if (result.error) errors[field.id] = result.error;
    else answers.push({ fieldId: field.id, label: field.label, type: field.type, value: result.value });
  }

  return { answers, errors };
}
