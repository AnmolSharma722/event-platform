import { Link } from 'react-router';
import { CheckCircle2, Eye } from 'lucide-react';
import EventActions from '../../components/EventActions';
import { formatDate, formatDateTime } from '../../utils/format';

export default function PublishStep({ event, onUpdated }) {
  const summary = [
    `${formatDate(event.date)}, ${event.startTime} to ${event.endTime}`,
    `${event.landingPage.sections.filter((s) => s.visible).length} page sections, ${event.landingPage.template} template`,
    `${event.formFields.length} form fields`,
    `${event.ticketCategories.length} ticket categories, ${event.maxRegistrations} seats maximum`,
    `Registration closes ${formatDateTime(event.registrationEndsAt)}`,
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="card space-y-2">
        <h2 className="font-semibold">Check before publishing</h2>
        {summary.map((line) => (
          <p key={line} className="flex items-start gap-2 text-sm"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />{line}</p>
        ))}
        <Link to={`/events/${event._id}/preview`} className="btn btn-secondary mt-2"><Eye className="size-4" />Preview page</Link>
      </div>
      <EventActions event={event} onUpdated={onUpdated} />
    </div>
  );
}
