import { Link, useParams } from 'react-router';
import { Armchair, Eye, LayoutTemplate, Pencil, Ticket, Users } from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import EventActions from '../components/EventActions';
import Participants from '../components/Participants';
import BarChart from '../components/BarChart';
import { EmptyState, ErrorState, Spinner, StatCard, StatusBadge } from '../components/ui';
import { formatDate, formatTime } from '../utils/format';

export default function ManageEvent() {
  const { eventId } = useParams();
  const eventRequest = useFetch(`/events/${eventId}`);
  const statsRequest = useFetch(`/events/${eventId}/stats`);
  const error = eventRequest.error || statsRequest.error;

  if (error) return <ErrorState message={error.message} onRetry={() => { eventRequest.reload(); statsRequest.reload(); }} />;
  if (!eventRequest.data || !statsRequest.data) return <Spinner />;

  const { event } = eventRequest.data;
  const stats = statsRequest.data;
  const links = [
    ['details', 'Edit details', Pencil],
    ['page', 'Edit landing page', LayoutTemplate],
    ['tickets', 'Edit tickets', Ticket],
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold">{event.name} <StatusBadge event={event} /></h1>
        <p className="text-sm text-slate-500">{formatDate(event.date)} · {formatTime(event.startTime)} · {event.mode === 'online' ? 'Online' : event.venue}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {links.map(([step, label, Icon]) => (
            <Link key={step} to={`/events/${eventId}/edit/${step}`} className="btn btn-secondary btn-sm"><Icon className="size-3.5" />{label}</Link>
          ))}
          <Link to={`/events/${eventId}/preview`} className="btn btn-secondary btn-sm"><Eye className="size-3.5" />Preview</Link>
        </div>
      </div>

      <EventActions event={event} onUpdated={(data) => { eventRequest.setData(data); statsRequest.reload(); }} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total registrations" value={stats.total} icon={Users} />
        <StatCard label="Seats remaining" value={stats.remaining} icon={Armchair} />
        <StatCard label="Maximum limit" value={stats.maxRegistrations} icon={Ticket} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card min-w-0 space-y-3">
          <h2 className="font-semibold">Registrations by category</h2>
          {stats.categories.map((c) => (
            <div key={c._id}>
              <div className="flex justify-between gap-2 text-sm">
                <span className="font-medium">{c.name}</span>
                <span className="text-slate-500">{c.registeredCount}/{c.quantity} · {c.remaining} left</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-slate-100">
                <div className="h-2 rounded-full bg-indigo-500" style={{ width: `${Math.min((c.registeredCount / c.quantity) * 100, 100)}%` }} />
              </div>
            </div>
          ))}
        </div>
        <div className="card min-w-0 space-y-3">
          <h2 className="font-semibold">Registrations over time</h2>
          {stats.timeline.length ? <BarChart data={stats.timeline} /> : <EmptyState title="No data yet" />}
        </div>
      </div>

      <Participants eventId={eventId} categories={event.ticketCategories} />
    </div>
  );
}
