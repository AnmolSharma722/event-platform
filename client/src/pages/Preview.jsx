import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { Monitor, Smartphone } from 'lucide-react';
import LandingPage from '../components/landing/LandingPage';
import { ErrorState, Spinner } from '../components/ui';
import { useFetch } from '../hooks/useFetch';
import { useAuth } from '../context/AuthContext';

// Works for drafts too, because it reads from the organizer's own API.
export default function Preview() {
  const { eventId } = useParams();
  const { organization, loading } = useAuth();
  const [device, setDevice] = useState('desktop');
  const { data, error } = useFetch(`/events/${eventId}`);

  if (loading) return <Spinner />;
  if (!organization) return <Navigate to="/login" replace />;
  if (error) return <ErrorState message={error.message} />;
  if (!data) return <Spinner />;

  const toggle = (id, Icon, label) => (
    <button type="button" onClick={() => setDevice(id)} aria-pressed={device === id} className={`btn btn-sm ${device === id ? 'btn-primary' : 'btn-secondary'}`}>
      <Icon className="size-4" />{label}
    </button>
  );

  return (
    <div className="flex h-screen flex-col bg-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-4 py-2 text-sm text-white">
        <Link to={`/events/${eventId}/edit/page`}>← Back to builder</Link>
        <span className="hidden sm:block">Preview (saved version)</span>
        <span className="flex gap-1">{toggle('desktop', Monitor, 'Desktop')}{toggle('mobile', Smartphone, 'Mobile')}</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className={`mx-auto ${device === 'mobile' ? 'my-4 max-w-[390px] overflow-hidden rounded-3xl shadow-xl' : 'min-h-full'}`}>
          <LandingPage event={{ ...data.event, organization }} preview />
        </div>
      </div>
    </div>
  );
}
