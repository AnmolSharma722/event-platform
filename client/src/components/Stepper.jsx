import { Link } from 'react-router';

export const STEPS = [
  { id: 'details', label: 'Details' },
  { id: 'media', label: 'Media' },
  { id: 'page', label: 'Landing page' },
  { id: 'form', label: 'Form' },
  { id: 'tickets', label: 'Tickets' },
  { id: 'publish', label: 'Publish' },
];

// Steps are links once the event exists; before that only step 1 is available.
export default function Stepper({ current, eventId }) {
  return (
    <ol className="flex gap-2 overflow-x-auto pb-2">
      {STEPS.map((step, i) => {
        const active = step.id === current;
        const className = `flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-medium ${active ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white text-slate-600'}`;
        const content = <><span className="text-xs opacity-70">{i + 1}</span>{step.label}</>;
        return (
          <li key={step.id}>
            {eventId
              ? <Link to={`/events/${eventId}/edit/${step.id}`} className={className} aria-current={active ? 'step' : undefined}>{content}</Link>
              : <span className={`${className} ${active ? '' : 'opacity-50'}`}>{content}</span>}
          </li>
        );
      })}
    </ol>
  );
}
