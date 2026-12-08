import { env } from '../config/env.js';

// Combines "2027-01-20" and "10:30" in the app's time zone.
export function toDate(date, time) {
  return new Date(`${date}T${time}:00${env.tzOffset}`);
}
