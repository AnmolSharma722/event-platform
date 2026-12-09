import { useState } from 'react';
import { useUnsavedWarning } from './useUnsavedWarning';

/**
 * Editable copy of server data with save, error and "unsaved" state.
 * Used by every builder step.
 */
export function useDraft(initial, onSubmit, validate) {
  const [draft, setDraft] = useState(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const dirty = JSON.stringify(draft) !== saved;
  useUnsavedWarning(dirty && !saving);

  const change = (changes) => setDraft((d) => ({ ...d, ...changes }));

  const submit = async (e) => {
    e?.preventDefault();
    const found = validate?.(draft) || {};
    setErrors(found);
    const first = Object.values(found)[0];
    setMessage(first || '');
    if (first) return;

    setSaving(true);
    const previous = saved;
    setSaved(JSON.stringify(draft)); // marked clean before saving, so navigating afterwards is not blocked
    try {
      await onSubmit(draft);
    } catch (error) {
      setSaved(previous);
      setErrors(error.fields || {});
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  };

  // Replace the draft with fresh server data (for example after new ids are assigned).
  const reset = (value) => {
    setDraft(value);
    setSaved(JSON.stringify(value));
  };

  return { draft, change, errors, message, saving, dirty, submit, reset };
}
