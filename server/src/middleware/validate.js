import { HttpError } from '../utils/httpError.js';

// Replaces req.body with the parsed data, which also drops unknown keys.
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    const fields = {};
    for (const issue of result.error.issues) {
      fields[issue.path.join('.')] ??= issue.message;
    }
    throw new HttpError(400, Object.values(fields)[0] || 'Invalid input', fields);
  }
  req.body = result.data;
  next();
};
