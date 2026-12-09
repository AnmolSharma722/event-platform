import { useFetch } from '../hooks/useFetch';
import EventCard from '../components/EventCard';
import { EmptyState, ErrorState, Spinner } from '../components/ui';

export default function Events() {
  const { data, error, reload } = useFetch('/events');
  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  if (!data) return <Spinner />;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Your events</h1>
      {data.events.length === 0
        ? <EmptyState title="No events yet" text="Create your first event page." actionTo="/events/new" actionLabel="Create event" />
        : <div className="grid gap-3 md:grid-cols-2">{data.events.map((e) => <EventCard key={e._id} event={e} />)}</div>}
    </div>
  );
}
