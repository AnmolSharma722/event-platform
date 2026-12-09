import { Link, useParams } from 'react-router';
import { CheckCircle2, Download } from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { ErrorState, Spinner } from '../components/ui';
import { formatDate, formatTime, readableOn } from '../utils/format';

export default function Confirmation() {
  const { registrationId } = useParams();
  const { data, error } = useFetch(`/public/registrations/${registrationId}`);

  if (error) return <ErrorState message={error.message} />;
  if (!data) return <Spinner />;

  const { registration, event } = data;
  const color = event.theme.primaryColor;
  const rows = [
    ['Name', registration.name],
    ['Email', registration.email],
    ['Ticket', registration.ticketCategoryName],
    ['Date', `${formatDate(event.date)}, ${formatTime(event.startTime)} – ${formatTime(event.endTime)}`],
    ['Venue', event.mode === 'online' ? 'Online (link sent by email)' : event.venue],
  ];

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-md text-center">
        <CheckCircle2 className="mx-auto size-12 text-emerald-500" />
        <h1 className="mt-2 text-2xl font-bold">{event.status === 'cancelled' ? 'Event cancelled' : "You're registered!"}</h1>
        <p className="text-slate-600">{event.name}</p>
        <p className="mt-4 text-xs uppercase tracking-wide text-slate-500">Registration ID</p>
        <p className="font-mono text-xl font-bold">{registration.registrationId}</p>
        <dl className="mt-4 divide-y divide-slate-100 text-left text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-2">
              <dt className="text-slate-500">{label}</dt>
              <dd className="break-all text-right font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-slate-500">A confirmation email is on its way.</p>
        {event.status !== 'cancelled' && (
          <a href={`/api/public/registrations/${registrationId}/ticket`} className="btn mt-4 w-full" style={{ backgroundColor: color, color: readableOn(color) }}>
            <Download className="size-4" />Download ticket (PDF with QR)
          </a>
        )}
        <Link to={`/event/${event.slug}`} className="mt-3 block text-sm text-indigo-600">Back to event page</Link>
      </div>
    </div>
  );
}
