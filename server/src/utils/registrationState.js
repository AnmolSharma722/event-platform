// The single place that decides whether people can register right now.
export function getRegistrationState(event, now = new Date()) {
  const closed = (reason, message) => ({ open: false, reason, message });

  if (event.status === 'cancelled') return closed('cancelled', 'This event has been cancelled.');
  if (event.status !== 'published') return closed('unpublished', 'This event is not published yet.');
  if (now > event.endsAt) return closed('over', 'This event has already taken place.');
  if (event.registrationsClosed) return closed('closed', 'Registrations are closed.');
  if (now < event.registrationStartsAt) return closed('not_started', 'Registrations have not opened yet.');
  if (now > event.registrationEndsAt) return closed('ended', 'The registration period has ended.');

  const soldOut =
    event.registeredCount >= event.maxRegistrations ||
    event.ticketCategories.every((t) => t.registeredCount >= t.quantity);
  if (soldOut) return closed('sold_out', 'All seats are filled.');

  return { open: true, reason: 'open', message: 'Registrations are open.' };
}

// A category can never offer more seats than the event has left overall.
export function getSeats(event) {
  const eventRemaining = Math.max(event.maxRegistrations - event.registeredCount, 0);
  const categories = event.ticketCategories.map((t) => ({
    _id: t._id,
    name: t.name,
    description: t.description,
    quantity: t.quantity,
    registeredCount: t.registeredCount,
    remaining: Math.max(Math.min(t.quantity - t.registeredCount, eventRemaining), 0),
  }));
  const categoryRemaining = categories.reduce((sum, c) => sum + Math.max(c.quantity - c.registeredCount, 0), 0);
  return { remaining: Math.min(eventRemaining, categoryRemaining), categories };
}
