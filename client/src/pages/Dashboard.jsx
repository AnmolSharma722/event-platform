import { Link } from 'react-router';
import { CalendarCheck, CalendarDays, Plus, Users } from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import EventCard from '../components/EventCard';
import { EmptyState, ErrorState, Spinner, StatCard } from '../components/ui';
import { formatDateTime } from '../utils/format';

function EventColumn({ title, events, emptyText }) {
  return (
    <section>
      <h2 className="mb-3 font-semibold">{title}</h2>
      {events.length
        ? <div className="space-y-3">{events.map((e) => <EventCard key={e._id} event={e} />)}</div>
        : <EmptyState title={emptyText} />}
    </section>
  );
}

export default function Dashboard() {
  const { data, error, reload } = useFetch('/dashboard');

  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  if (!data) return <Spinner />;
  const { totals, upcoming, past, recent } = data;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <Link to="/events/new" className="btn btn-primary"><Plus className="size-4" />Create new event</Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total events" value={totals.totalEvents} icon={CalendarDays} />
        <StatCard label="Active events" value={totals.activeEvents} icon={CalendarCheck} />
        <StatCard label="Total registrations" value={totals.totalRegistrations} icon={Users} />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <EventColumn title="Upcoming events" events={upcoming} emptyText="No upcoming events" />
        <EventColumn title="Past events" events={past} emptyText="No past events" />
      </div>

      <section>
        <h2 className="mb-3 font-semibold">Recent registrations</h2>
        {recent.length === 0 ? <EmptyState title="No registrations yet" text="Publish an event and share its link." /> : (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {recent.map((r) => (
              <li key={r._id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <span className="min-w-0">
                  <span className="font-medium">{r.name}</span> <span className="break-all text-slate-500">{r.email}</span>
                  {r.event && <Link to={`/events/${r.event._id}`} className="block text-xs text-indigo-600">{r.event.name} · {r.ticketCategoryName}</Link>}
                </span>
                <span className="text-xs text-slate-500">{formatDateTime(r.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
