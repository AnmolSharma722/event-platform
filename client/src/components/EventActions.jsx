// Publish, unpublish, close, cancel and delete buttons with the public link.
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Ban, Copy, ExternalLink, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Alert, Button } from './ui';

const DONE = { publish: 'Event published', unpublish: 'Event unpublished', close: 'Registrations closed', reopen: 'Registrations reopened', cancel: 'Event cancelled' };

export default function EventActions({ event, onUpdated }) {
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const toast = useToast();
  const navigate = useNavigate();
  const link = `${window.location.origin}/event/${event.slug}`;
  const live = event.status === 'published' && !event.takenDown;

  const run = async (name, confirmText, task) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(name);
    setMessage('');
    try {
      await task();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy('');
    }
  };

  const setStatus = (action, confirmText) =>
    run(action, confirmText, async () => {
      onUpdated(await api.post(`/events/${event._id}/status`, { action }));
      toast(DONE[action]);
    });

  const remove = () =>
    run('delete', `Delete "${event.name}" and all its registrations? This cannot be undone.`, async () => {
      await api.delete(`/events/${event._id}`);
      toast('Event deleted');
      navigate('/events');
    });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast('Link copied');
    } catch {
      toast('Could not copy. Select the link and copy it.', 'error');
    }
  };

  return (
    <div className="card space-y-4">
      {event.takenDown && <Alert>Taken down by the platform admin{event.takedownReason ? `: ${event.takedownReason}` : '.'}</Alert>}
      <div>
        <p className="text-sm font-medium">Public link</p>
        <div className="mt-1 flex gap-2">
          <input className="input" readOnly value={link} aria-label="Public link" onFocus={(e) => e.target.select()} />
          <button type="button" className="btn btn-secondary" onClick={copy} aria-label="Copy link"><Copy className="size-4" /></button>
          {live && <a className="btn btn-secondary" href={link} target="_blank" rel="noreferrer" aria-label="Open public page"><ExternalLink className="size-4" /></a>}
        </div>
        {!live && <p className="mt-1 text-xs text-slate-500">The link works once the event is published.</p>}
      </div>

      <p className="text-sm text-slate-600">Registration status: <b>{event.registrationState.message}</b></p>
      <Alert>{message}</Alert>

      {event.status !== 'cancelled' ? (
        <div className="flex flex-wrap gap-2">
          {event.status === 'draft'
            ? <Button loading={busy === 'publish'} onClick={() => setStatus('publish')}>Publish event</Button>
            : <Button variant="secondary" loading={busy === 'unpublish'} onClick={() => setStatus('unpublish')}>Unpublish</Button>}
          {event.registrationsClosed
            ? <Button variant="secondary" loading={busy === 'reopen'} onClick={() => setStatus('reopen')}>Reopen registrations</Button>
            : <Button variant="secondary" loading={busy === 'close'} onClick={() => setStatus('close')}>Close registrations</Button>}
          <Button variant="secondary" loading={busy === 'cancel'} onClick={() => setStatus('cancel', 'Cancel this event? This cannot be undone.')}>
            <Ban className="size-4" />Cancel event
          </Button>
          <Button variant="danger" loading={busy === 'delete'} onClick={remove}><Trash2 className="size-4" />Delete</Button>
        </div>
      ) : (
        <Button variant="danger" loading={busy === 'delete'} onClick={remove}><Trash2 className="size-4" />Delete event</Button>
      )}
    </div>
  );
}
