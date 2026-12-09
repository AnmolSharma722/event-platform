import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Loader2 } from 'lucide-react';
import { api, fileForm } from '../../api/client';
import { validateField } from '../../utils/validation';

const inputClass = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-[var(--primary)]';

// Renders one control for each field type chosen by the organizer.
function Control({ field, value, onChange, onFile, fileState }) {
  const common = { id: field.id, name: field.id, className: inputClass, placeholder: field.placeholder || '' };

  switch (field.type) {
    case 'textarea':
      return <textarea {...common} rows={3} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
    case 'dropdown':
      return (
        <select {...common} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
          <option value="">Select…</option>
          {field.options.map((o) => <option key={o}>{o}</option>)}
        </select>
      );
    case 'radio':
      return (
        <div className="flex flex-wrap gap-x-4 gap-y-2" role="radiogroup" aria-label={field.label}>
          {field.options.map((o) => (
            <label key={o} className="flex items-center gap-2 text-sm">
              <input type="radio" name={field.id} checked={value === o} onChange={() => onChange(o)} /> {o}
            </label>
          ))}
        </div>
      );
    case 'checkbox': {
      if (!field.options?.length) {
        return (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" id={field.id} checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} /> Yes
          </label>
        );
      }
      const selected = value || [];
      return (
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {field.options.map((o) => (
            <label key={o} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={selected.includes(o)}
                onChange={(e) => onChange(e.target.checked ? [...selected, o] : selected.filter((s) => s !== o))}
              />
              {o}
            </label>
          ))}
        </div>
      );
    }
    case 'file':
      return (
        <div>
          <input id={field.id} type="file" accept=".jpg,.jpeg,.png,.gif,.webp,.pdf" className="text-sm" onChange={(e) => onFile(e.target.files[0])} />
          <p className="mt-1 text-xs opacity-70">{fileState || 'Image or PDF, up to 5 MB'}</p>
        </div>
      );
    default: {
      const types = { email: 'email', phone: 'tel', number: 'number', date: 'date' };
      return <input {...common} type={types[field.type] || 'text'} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
    }
  }
}

export default function RegistrationForm({ event, preview, onSoldOut }) {
  const navigate = useNavigate();
  const [categoryId, setCategoryId] = useState('');
  const [answers, setAnswers] = useState({});
  const [errors, setErrors] = useState({});
  const [files, setFiles] = useState({}); // upload status text per field
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  const setAnswer = (id, value) => {
    setAnswers((a) => ({ ...a, [id]: value }));
    setErrors((e) => ({ ...e, [id]: undefined }));
  };

  const uploadFile = async (field, file) => {
    setAnswer(field.id, undefined);
    if (!file) return;
    if (preview) return setFiles((f) => ({ ...f, [field.id]: 'Uploads are disabled in preview' }));
    setUploading(true);
    setFiles((f) => ({ ...f, [field.id]: 'Uploading…' }));
    try {
      const { token, name } = await api.post(`/public/events/${event.slug}/uploads`, fileForm(file));
      setAnswer(field.id, token);
      setFiles((f) => ({ ...f, [field.id]: `Uploaded: ${name}` }));
    } catch (error) {
      setFiles((f) => ({ ...f, [field.id]: undefined }));
      setErrors((e) => ({ ...e, [field.id]: error.message }));
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (preview) return;

    const found = {};
    if (!categoryId) found.ticketCategoryId = 'Choose a ticket category';
    for (const field of event.formFields) {
      const error = validateField(field, answers[field.id]);
      if (error) found[field.id] = error;
    }
    setErrors(found);
    setMessage('');
    if (Object.keys(found).length) return setMessage('Please correct the highlighted fields');

    setSubmitting(true);
    try {
      const { registrationId } = await api.post(`/public/events/${event.slug}/register`, { ticketCategoryId: categoryId, answers });
      navigate(`/registration/${registrationId}`);
    } catch (error) {
      setErrors(error.fields || {});
      setMessage(error.message);
      setSubmitting(false);
      if (error.status === 409) onSoldOut?.(); // refresh the seat numbers
    }
  };

  if (!preview && !event.registrationState.open) {
    return <p className="rounded-lg bg-black/5 p-4 text-center font-medium">{event.registrationState.message}</p>;
  }

  const errorText = (id) => errors[id] && <p className="mt-1 text-xs text-red-600">{errors[id]}</p>;

  // The builder preview sits inside another form, and forms cannot be nested.
  const Wrapper = preview ? 'div' : 'form';

  return (
    <Wrapper onSubmit={preview ? undefined : submit} noValidate={!preview || undefined} className="space-y-5">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Ticket category *</legend>
        <div className="grid gap-2 @lg:grid-cols-2">
          {event.seats.categories.map((category) => (
            <label
              key={category._id}
              className={`flex cursor-pointer gap-3 rounded-lg border p-3 ${categoryId === category._id ? 'border-[var(--primary)] ring-1 ring-[var(--primary)]' : 'border-current/20'} ${category.remaining === 0 ? 'cursor-not-allowed opacity-50' : ''}`}
            >
              <input
                type="radio"
                name="ticket"
                className="mt-1"
                disabled={category.remaining === 0}
                checked={categoryId === category._id}
                onChange={() => { setCategoryId(category._id); setErrors((x) => ({ ...x, ticketCategoryId: undefined })); }}
              />
              <span className="min-w-0">
                <span className="block font-medium">{category.name}</span>
                {category.description && <span className="block text-xs opacity-70">{category.description}</span>}
                <span className="block text-xs font-medium">{category.remaining === 0 ? 'Sold out' : `${category.remaining} ${category.remaining === 1 ? 'seat' : 'seats'} left`}</span>
              </span>
            </label>
          ))}
        </div>
        {errorText('ticketCategoryId')}
      </fieldset>

      {event.formFields.map((field) => (
        <div key={field.id}>
          <label htmlFor={field.id} className="mb-1 block text-sm font-medium">
            {field.label} {field.required && <span className="text-red-600">*</span>}
          </label>
          <Control
            field={field}
            value={answers[field.id]}
            onChange={(value) => setAnswer(field.id, value)}
            onFile={(file) => uploadFile(field, file)}
            fileState={files[field.id]}
          />
          {errorText(field.id)}
        </div>
      ))}

      {message && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{message}</p>}

      <button
        type={preview ? 'button' : 'submit'}
        disabled={submitting || uploading || preview}
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-3 font-semibold text-[var(--on-primary)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting && <Loader2 className="size-4 animate-spin" />}
        {preview ? 'Register (disabled in preview)' : submitting ? 'Registering…' : 'Complete registration'}
      </button>
    </Wrapper>
  );
}
