import { useNavigate } from 'react-router';
import { api } from '../api/client';
import Stepper from '../components/Stepper';
import DetailsStep from './steps/DetailsStep';
import { useToast } from '../context/ToastContext';

export default function NewEvent() {
  const navigate = useNavigate();
  const toast = useToast();

  const create = async (details) => {
    const { event } = await api.post('/events', details);
    toast('Draft created');
    // Wait a tick so the "unsaved changes" guard sees the form as saved.
    setTimeout(() => navigate(`/events/${event._id}/edit/media`), 0);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">Create event</h1>
      <Stepper current="details" />
      <DetailsStep onSubmit={create} submitLabel="Save and continue" />
    </div>
  );
}
