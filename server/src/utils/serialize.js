import { getRegistrationState, getSeats } from './registrationState.js';

// Event as the owner sees it.
export function ownerEvent(event) {
  const data = event.toObject();
  delete data.reports;
  return { ...data, registrationState: getRegistrationState(event), seats: getSeats(event) };
}

// Event as the public sees it: only what the landing page needs.
export function publicEvent(event, organization) {
  const keys = [
    '_id', 'slug', 'name', 'description', 'category', 'date', 'startTime', 'endTime', 'mode', 'venue',
    'organizerName', 'contactEmail', 'contactPhone', 'banner', 'logo', 'gallery', 'videoUrl',
    'landingPage', 'formFields', 'registrationStartsAt', 'registrationEndsAt', 'status',
  ];
  const data = event.toObject();
  const result = Object.fromEntries(keys.map((key) => [key, data[key]]));
  const seats = getSeats(event);

  return {
    ...result,
    // onlineLink is deliberately left out: it is emailed to registered people only.
    organization: organization && { name: organization.name, logo: organization.logo },
    registrationState: getRegistrationState(event),
    seats: {
      remaining: seats.remaining,
      categories: seats.categories.map(({ _id, name, description, remaining }) => ({ _id, name, description, remaining })),
    },
  };
}
