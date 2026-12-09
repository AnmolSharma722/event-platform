// Small building blocks used on every screen.
import { useId, cloneElement } from 'react';
import { Link } from 'react-router';
import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500" role="status">
      <Loader2 className="size-5 animate-spin" /> {label}
    </div>
  );
}

export function Button({ loading, children, variant = 'primary', className = '', disabled, type = 'button', ...props }) {
  return (
    <button type={type} className={`btn btn-${variant} ${className}`} disabled={disabled || loading} {...props}>
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

// Connects a label, a control and its error message.
export function Field({ label, error, hint, required, children, className = '' }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {cloneElement(children, {
        id,
        'aria-invalid': Boolean(error),
        className: `${children.props.className || 'input'} ${error ? 'input-error' : ''}`,
      })}
      {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function EmptyState({ title, text, actionTo, actionLabel }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center">
      <Inbox className="size-8 text-slate-400" />
      <p className="font-medium">{title}</p>
      {text && <p className="text-sm text-slate-500">{text}</p>}
      {actionTo && <Link to={actionTo} className="btn btn-primary mt-2">{actionLabel}</Link>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center" role="alert">
      <AlertTriangle className="size-8 text-amber-500" />
      <p className="max-w-md text-sm text-slate-600">{message}</p>
      {onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

export function Alert({ children }) {
  if (!children) return null;
  return <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{children}</p>;
}

const BADGES = {
  published: 'bg-emerald-100 text-emerald-800',
  draft: 'bg-slate-200 text-slate-700',
  completed: 'bg-sky-100 text-sky-800',
  cancelled: 'bg-red-100 text-red-800',
  closed: 'bg-amber-100 text-amber-800',
  removed: 'bg-red-100 text-red-800',
};

export function StatusBadge({ event }) {
  let status = event.status;
  if (event.takenDown) status = 'removed';
  else if (status === 'published' && new Date(event.endsAt) < new Date()) status = 'completed';
  else if (status === 'published' && event.registrationsClosed) status = 'closed';
  const label = { removed: 'Taken down', closed: 'Registrations closed' }[status] || status;
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${BADGES[status]}`}>{label}</span>;
}

export function StatCard({ label, value, icon: Icon }) {
  return (
    <div className="card flex items-center gap-4">
      {Icon && <span className="rounded-lg bg-indigo-50 p-3 text-indigo-600"><Icon className="size-5" /></span>}
      <div>
        <p className="text-2xl font-semibold">{value}</p>
        <p className="text-sm text-slate-500">{label}</p>
      </div>
    </div>
  );
}

export function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4" onClick={onClose}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 text-slate-900 shadow-xl sm:max-w-lg sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} autoFocus aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
