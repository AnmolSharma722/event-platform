import { Field } from '../../components/ui';
import SaveBar from '../../components/SaveBar';
import { useDraft } from '../../hooks/useDraft';
import { CATEGORIES } from '../../utils/constants';
import { isEmail, isPhone } from '../../utils/validation';
import { useAuth } from '../../context/AuthContext';

function validate(d) {
  const errors = {};
  if (d.name.trim().length < 3) errors.name = 'Event name needs at least 3 characters';
  if (!d.description.trim()) errors.description = 'Description is required';
  if (!d.date) errors.date = 'Date is required';
  if (!d.startTime) errors.startTime = 'Start time is required';
  if (!d.endTime || d.endTime <= d.startTime) errors.endTime = 'End time must be after start time';
  if (d.mode === 'offline' && !d.venue.trim()) errors.venue = 'Venue is required for offline events';
  if (!d.organizerName.trim()) errors.organizerName = 'Organizer name is required';
  if (!isEmail(d.contactEmail)) errors.contactEmail = 'Enter a valid email address';
  if (d.contactPhone && !isPhone(d.contactPhone)) errors.contactPhone = 'Enter a valid phone number';
  return errors;
}

export default function DetailsStep({ event, onSubmit, submitLabel }) {
  const { organization } = useAuth();
  const initial = {
    name: event?.name ?? '',
    description: event?.description ?? '',
    category: event?.category ?? CATEGORIES[0],
    date: event?.date ?? '',
    startTime: event?.startTime ?? '10:00',
    endTime: event?.endTime ?? '17:00',
    mode: event?.mode ?? 'offline',
    venue: event?.venue ?? '',
    onlineLink: event?.onlineLink ?? '',
    organizerName: event?.organizerName ?? organization.name,
    contactEmail: event?.contactEmail ?? organization.email,
    contactPhone: event?.contactPhone ?? organization.phone,
  };
  const { draft, change, errors, message, saving, dirty, submit } = useDraft(initial, onSubmit, validate);

  const bind = (name) => ({ name, value: draft[name], onChange: (e) => change({ [name]: e.target.value }) });

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="card grid gap-4 sm:grid-cols-6">
        <Field label="Event name" required error={errors.name} className="sm:col-span-4"><input {...bind('name')} placeholder="TechFest 2027" /></Field>
        <Field label="Category" className="sm:col-span-2">
          <select {...bind('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        </Field>
        <Field label="Description" required error={errors.description} className="sm:col-span-6"><textarea rows={4} {...bind('description')} /></Field>
        <Field label="Date" required error={errors.date} className="sm:col-span-2"><input type="date" {...bind('date')} /></Field>
        <Field label="Start time" required error={errors.startTime} className="sm:col-span-2"><input type="time" {...bind('startTime')} /></Field>
        <Field label="End time" required error={errors.endTime} className="sm:col-span-2"><input type="time" {...bind('endTime')} /></Field>
        <Field label="Mode" className="sm:col-span-2">
          <select {...bind('mode')}><option value="offline">Offline (in person)</option><option value="online">Online</option></select>
        </Field>
        <Field label={draft.mode === 'online' ? 'Platform / location' : 'Venue'} required={draft.mode === 'offline'} error={errors.venue} className="sm:col-span-4">
          <input {...bind('venue')} placeholder={draft.mode === 'online' ? 'Zoom, Google Meet…' : 'Hall, building, city'} />
        </Field>
        {draft.mode === 'online' && (
          <Field label="Joining link" error={errors.onlineLink} hint="Sent only to registered participants by email" className="sm:col-span-6">
            <input type="url" {...bind('onlineLink')} placeholder="https://…" />
          </Field>
        )}
      </div>
      <div className="card grid gap-4 sm:grid-cols-3">
        <Field label="Organizer name" required error={errors.organizerName}><input {...bind('organizerName')} /></Field>
        <Field label="Contact email" required error={errors.contactEmail}><input type="email" {...bind('contactEmail')} /></Field>
        <Field label="Contact phone" error={errors.contactPhone}><input type="tel" {...bind('contactPhone')} /></Field>
      </div>
      <SaveBar saving={saving} dirty={dirty && Boolean(event)} message={message} label={submitLabel} />
    </form>
  );
}
