import { Event } from '../models/Event.js';

export function slugify(text) {
  const slug = text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '') // remove accents
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 60)
    .replace(/^-+|-+$/g, '');
  return slug || 'event';
}

// techfest-2027, techfest-2027-2, techfest-2027-3 ...
export async function createUniqueSlug(name) {
  const base = slugify(name);
  let slug = base;
  for (let n = 2; await Event.exists({ slug }); n += 1) {
    slug = `${base}-${n}`;
  }
  return slug;
}
