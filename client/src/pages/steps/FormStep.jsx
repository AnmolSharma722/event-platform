import { useState } from 'react';
import { Lock, Plus } from 'lucide-react';
import ReorderList from '../../components/ReorderList';
import SaveBar from '../../components/SaveBar';
import { useDraft } from '../../hooks/useDraft';
import { FIELD_TYPE_LABELS, PRESET_FIELDS } from '../../utils/constants';
import { newId } from '../../utils/format';

const hasOptions = (type) => ['dropdown', 'radio', 'checkbox'].includes(type);
const hasLimits = (type) => ['text', 'textarea', 'number'].includes(type);
// Name and email are needed to confirm and search registrations.
const isLocked = (field) => field.system === 'name' || field.system === 'email';

function validate({ formFields }) {
  for (const field of formFields) {
    if (!field.label.trim()) return { form: 'Every field needs a label' };
    const options = (field.options || []).map((o) => o.trim()).filter(Boolean);
    if (['dropdown', 'radio'].includes(field.type) && options.length < 2) return { form: `"${field.label}" needs at least two options` };
    if (new Set(options).size !== options.length) return { form: `"${field.label}" has duplicate options` };
    if (field.min != null && field.max != null && field.min > field.max) return { form: `"${field.label}": minimum is larger than maximum` };
  }
  return {};
}

function FieldEditor({ field, update }) {
  const locked = isLocked(field);
  const toNumber = (value) => (value === '' ? null : Number(value));

  return (
    <div className="space-y-3 border-t border-slate-100 p-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
        <input className="input" aria-label="Field label" placeholder="Field label" maxLength={100} value={field.label} onChange={(e) => update({ label: e.target.value })} />
        <select className="input" aria-label="Field type" disabled={Boolean(field.system)} value={field.type}
          onChange={(e) => update({ type: e.target.value, options: [], min: null, max: null })}>
          {Object.entries(FIELD_TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>

      {hasOptions(field.type) && (
        <label className="block text-xs font-medium">
          Options, one per line {field.type === 'checkbox' && '(leave empty for a single yes/no box)'}
          <textarea className="input mt-1" rows={3} value={(field.options || []).join('\n')} onChange={(e) => update({ options: e.target.value.split('\n') })} />
        </label>
      )}

      {hasLimits(field.type) && (
        <div className="grid grid-cols-2 gap-3">
          {['min', 'max'].map((key) => (
            <label key={key} className="text-xs font-medium">
              {key === 'min' ? 'Minimum' : 'Maximum'} {field.type === 'number' ? 'value' : 'length'}
              <input type="number" className="input mt-1" value={field[key] ?? ''} onChange={(e) => update({ [key]: toNumber(e.target.value) })} />
            </label>
          ))}
        </div>
      )}

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={field.required} disabled={locked} onChange={(e) => update({ required: e.target.checked })} />
        Mandatory
      </label>
    </div>
  );
}

export default function FormStep({ event, onSubmit, submitLabel }) {
  // Blank option lines are removed before saving.
  const save = ({ formFields }) =>
    onSubmit({
      formFields: formFields.map((f) => ({
        ...f,
        options: hasOptions(f.type) ? (f.options || []).map((o) => o.trim()).filter(Boolean) : [],
      })),
    });
  const { draft, change, message, saving, dirty, submit } = useDraft({ formFields: event.formFields }, save, validate);
  const [openId, setOpenId] = useState(null);
  const fields = draft.formFields;

  const addField = (preset) => {
    const field = { id: newId(), label: 'New field', type: 'text', required: false, options: [], system: null, ...preset };
    change({ formFields: [...fields, field] });
    setOpenId(field.id);
  };

  const unused = PRESET_FIELDS.filter((p) => !fields.some((f) => f.label === p.label));

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-3xl space-y-4">
      <p className="text-sm text-slate-600">Choose what participants fill in. Drag or use the arrows to reorder.</p>
      <ReorderList
        items={fields}
        onChange={(formFields) => change({ formFields })}
        canRemove={(field) => !isLocked(field)}
        renderTitle={(field) => (
          <button type="button" className="flex w-full cursor-pointer flex-wrap items-center gap-2 text-left" onClick={() => setOpenId(openId === field.id ? null : field.id)}>
            <span>{field.label || 'Untitled'}{field.required && <span className="text-red-500"> *</span>}</span>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-normal text-slate-600">{FIELD_TYPE_LABELS[field.type]}</span>
            {isLocked(field) && <Lock className="size-3 text-slate-400" aria-label="Required by the system" />}
            <span className="ml-auto text-xs font-normal text-indigo-600">{openId === field.id ? 'Done' : 'Edit'}</span>
          </button>
        )}
        renderBody={(field, update) => openId === field.id && <FieldEditor field={field} update={update} />}
      />
      <div className="card space-y-3">
        <p className="text-sm font-medium">Add a field</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary btn-sm" disabled={fields.length >= 30} onClick={() => addField()}><Plus className="size-3" />Custom field</button>
          {unused.map((preset) => (
            <button key={preset.label} type="button" className="btn btn-secondary btn-sm" disabled={fields.length >= 30} onClick={() => addField(preset)}>
              <Plus className="size-3" />{preset.label}
            </button>
          ))}
        </div>
      </div>
      <SaveBar saving={saving} dirty={dirty} message={message} label={submitLabel} />
    </form>
  );
}
