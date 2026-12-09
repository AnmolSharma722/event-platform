import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { Flag } from 'lucide-react';
import { api } from '../api/client';
import LandingPage from '../components/landing/LandingPage';
import { Alert, Button, ErrorState, Modal, Spinner } from '../components/ui';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../context/ToastContext';

function ReportDialog({ slug, onClose }) {
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const toast = useToast();

  const submit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) return setMessage('Tell us what is wrong');
    setSending(true);
    try {
      const result = await api.post(`/public/events/${slug}/report`, { reason });
      toast(result.message);
      onClose();
    } catch (error) {
      setMessage(error.message);
      setSending(false);
    }
  };

  return (
    <Modal title="Report this event" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <textarea className="input" rows={4} maxLength={500} aria-label="Reason" placeholder="Why is this event inappropriate?" value={reason} onChange={(e) => setReason(e.target.value)} />
        <Alert>{message}</Alert>
        <Button type="submit" loading={sending}>Send report</Button>
      </form>
    </Modal>
  );
}

export default function PublicEvent() {
  const { slug } = useParams();
  const { data, error, loading, reload } = useFetch(`/public/events/${slug}`);
  const [reporting, setReporting] = useState(false);
  const name = data?.event.name;

  useEffect(() => {
    if (name) document.title = name;
    return () => { document.title = 'Eventora'; };
  }, [name]);

  if (error) {
    return (
      <div className="mx-auto max-w-md p-4 text-center">
        <ErrorState message={error.message} onRetry={error.status === 404 ? undefined : reload} />
        <Link to="/" className="text-sm text-indigo-600">Go to Eventora</Link>
      </div>
    );
  }
  if (!data || (loading && data.event.slug !== slug)) return <Spinner label="Loading event…" />;

  return (
    <div className="min-h-screen" style={{ backgroundColor: data.event.landingPage.theme.backgroundColor }}>
      <LandingPage event={data.event} onSeatsChanged={reload} />
      <div className="pb-4 text-center">
        <button type="button" onClick={() => setReporting(true)} className="inline-flex cursor-pointer items-center gap-1 text-xs opacity-60" style={{ color: data.event.landingPage.theme.textColor }}>
          <Flag className="size-3" /> Report event
        </button>
      </div>
      {reporting && <ReportDialog slug={slug} onClose={() => setReporting(false)} />}
    </div>
  );
}
