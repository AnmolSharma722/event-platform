import { Plus, Trash2 } from 'lucide-react';
import { Field } from '../../components/ui';
import SaveBar from '../../components/SaveBar';
import { useDraft } from '../../hooks/useDraft';
import { newId, toLocalInput } from '../../utils/format';

function validate(d) {
  const errors = {};
  if (!d.ticketCategories.length) errors.ticketCategories = 'Add at least one ticket category';
  for (const t of d.ticketCategories) {
    if (!t.name.trim()) errors.ticketCategories = 'Every category needs a name';
    if (!Number.isInteger(Number(t.quantity)) || Number(t.quantity) < 1) errors.ticketCategories = 'Quantity must be a whole number, at least 1';
  }
  if (!Number.isInteger(Number(d.maxRegistrations)) || Number(d.maxRegistrations) < 1) errors.maxRegistrations = 'Limit must be at least 1';
  if (!d.registrationStartsAt) errors.registrationStartsAt = 'Start date is required';
  if (!d.registrationEndsAt || d.registrationEndsAt <= d.registrationStartsAt) errors.registrationEndsAt = 'End must be after the start';
  return errors;
}

// "key" is only for React; "_id" exists once a category is saved.
const toDraft = (event) => ({
  ticketCategories: event.ticketCategories.map((t) => ({
    key: t._id, _id: t._id, name: t.name, description: t.description, quantity: t.quantity, registeredCount: t.registeredCount,
  })),
  maxRegistrations: event.maxRegistrations,
  registrationStartsAt: toLocalInput(event.registrationStartsAt),
  registrationEndsAt: toLocalInput(event.registrationEndsAt),
});

export default function TicketsStep({ event, onSubmit, submitLabel }) {
  const save = async (draft) => {
    const updated = await onSubmit({
      ticketCategories: draft.ticketCategories.map(({ _id, name, description, quantity }) => ({ _id, name, description, quantity: Number(quantity) })),
      maxRegistrations: Number(draft.maxRegistrations),
      registrationStartsAt: new Date(draft.registrationStartsAt).toISOString(),
      registrationEndsAt: new Date(draft.registrationEndsAt).toISOString(),
    });
    reset(toDraft(updated)); // pick up the ids given to new categories
  };
  const { draft, change, errors, message, saving, dirty, submit, reset } = useDraft(toDraft(event), save, validate);
  const categories = draft.ticketCategories;
  const total = categories.reduce((sum, t) => sum + (Number(t.quantity) || 0), 0);

  const update = (key, changes) => change({ ticketCategories: categories.map((t) => (t.key === key ? { ...t, ...changes } : t)) });

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-3xl space-y-4">
      <div className="card space-y-3">
        <h2 className="font-semibold">Ticket categories (all free)</h2>
        {categories.map((t) => (
          <div key={t.key} className="grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-[1fr_1.4fr_7rem_auto]">
            <input className="input" aria-label="Category name" placeholder="Name, e.g. VIP" value={t.name} onChange={(e) => update(t.key, { name: e.target.value })} />
            <input className="input" aria-label="Description" placeholder="Description (optional)" value={t.description} onChange={(e) => update(t.key, { description: e.target.value })} />
            <input className="input" aria-label="Quantity" type="number" min={Math.max(t.registeredCount || 0, 1)} value={t.quantity} onChange={(e) => update(t.key, { quantity: e.target.value })} />
            <button type="button" className="icon-btn justify-self-end" aria-label="Remove category"
              disabled={categories.length === 1 || t.registeredCount > 0}
              onClick={() => change({ ticketCategories: categories.filter((c) => c.key !== t.key) })}>
              <Trash2 className="size-4" />
            </button>
            {t.registeredCount > 0 && <p className="text-xs text-slate-500 sm:col-span-4">{t.registeredCount} registered</p>}
          </div>
        ))}
        {errors.ticketCategories && <p className="text-xs text-red-600">{errors.ticketCategories}</p>}
        <button type="button" className="btn btn-secondary btn-sm" disabled={categories.length >= 10}
          onClick={() => change({ ticketCategories: [...categories, { key: newId(), name: '', description: '', quantity: 50, registeredCount: 0 }] })}>
          <Plus className="size-3" /> Add category
        </button>
      </div>

      <div className="card grid gap-4 sm:grid-cols-2">
        <Field label="Maximum registrations for the event" required error={errors.maxRegistrations} hint={`Category quantities add up to ${total}`} className="sm:col-span-2">
          <input type="number" min="1" value={draft.maxRegistrations} onChange={(e) => change({ maxRegistrations: e.target.value })} />
        </Field>
        <Field label="Registration opens" required error={errors.registrationStartsAt}>
          <input type="datetime-local" value={draft.registrationStartsAt} onChange={(e) => change({ registrationStartsAt: e.target.value })} />
        </Field>
        <Field label="Registration closes" required error={errors.registrationEndsAt}>
          <input type="datetime-local" value={draft.registrationEndsAt} onChange={(e) => change({ registrationEndsAt: e.target.value })} />
        </Field>
      </div>
      <SaveBar saving={saving} dirty={dirty} message={message} label={submitLabel} />
    </form>
  );
}
