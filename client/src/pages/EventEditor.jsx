import { Link, useNavigate, useParams } from 'react-router';
import { Eye } from 'lucide-react';
import { api } from '../api/client';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../context/ToastContext';
import Stepper, { STEPS } from '../components/Stepper';
import { ErrorState, Spinner, StatusBadge } from '../components/ui';
import DetailsStep from './steps/DetailsStep';
import MediaStep from './steps/MediaStep';
import LandingStep from './steps/LandingStep';
import FormStep from './steps/FormStep';
import TicketsStep from './steps/TicketsStep';
import PublishStep from './steps/PublishStep';

const COMPONENTS = { details: DetailsStep, media: MediaStep, page: LandingStep, form: FormStep, tickets: TicketsStep, publish: PublishStep };
const ENDPOINTS = { details: 'details', media: 'media', page: 'landing-page', form: 'form', tickets: 'tickets' };

export default function EventEditor() {
  const { eventId, step } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data, error, loading, reload, setData } = useFetch(`/events/${eventId}`);

  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  if (loading) return <Spinner />;

  const { event } = data;
  const Step = COMPONENTS[step] || DetailsStep;
  const next = STEPS[STEPS.findIndex((s) => s.id === step) + 1];

  // Every step saves through here. Errors are thrown back to the step to display.
  const save = async (body) => {
    const result = await api.put(`/events/${eventId}/${ENDPOINTS[step]}`, body);
    setData(result);
    toast('Changes saved');
    return result.event;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <Link to={`/events/${eventId}`} className="text-sm text-indigo-600">← Manage event</Link>
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold">{event.name} <StatusBadge event={event} /></h1>
        </div>
        <Link to={`/events/${eventId}/preview`} className="btn btn-secondary"><Eye className="size-4" />Preview</Link>
      </div>
      <Stepper current={step} eventId={eventId} />
      <Step key={step} event={event} onSubmit={save} onUpdated={setData} submitLabel="Save changes" />
      {next && (
        <div className="flex justify-end">
          <button type="button" className="btn btn-secondary" onClick={() => navigate(`/events/${eventId}/edit/${next.id}`)}>
            Next: {next.label} →
          </button>
        </div>
      )}
    </div>
  );
}
