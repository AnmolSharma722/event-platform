import { Link } from 'react-router';
import { CalendarDays } from 'lucide-react';
import { StatusBadge } from './ui';
import { formatDate, formatTime } from '../utils/format';

export default function EventCard({ event }) {
  return (
    <Link to={`/events/${event._id}`} className="flex gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition hover:border-indigo-300 hover:shadow">
      {event.banner?.url
        ? <img src={event.banner.url} alt="" className="size-16 shrink-0 rounded-lg object-cover" />
        : <span className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-500"><CalendarDays className="size-6" /></span>}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{event.name}</span>
        <span className="block text-xs text-slate-500">{formatDate(event.date)} · {formatTime(event.startTime)}</span>
        <span className="mt-1 flex flex-wrap items-center gap-2">
          <StatusBadge event={event} />
          <span className="text-xs text-slate-500">{event.registeredCount}/{event.maxRegistrations} registered</span>
        </span>
      </span>
    </Link>
  );
}
