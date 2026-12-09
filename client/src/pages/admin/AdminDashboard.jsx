import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { Building2, CalendarDays, LogOut, Users } from 'lucide-react';
import { api } from '../../api/client';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { Button, EmptyState, ErrorState, Spinner, StatCard, StatusBadge } from '../../components/ui';
import { formatDate } from '../../utils/format';

function Table({ headings, children }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full min-w-[40rem] text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
          <tr>{headings.map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const toast = useToast();
  const [tab, setTab] = useState('organizations');
  const overview = useFetch('/admin/overview');
  const organizations = useFetch('/admin/organizations');
  const events = useFetch('/admin/events');

  const error = overview.error || organizations.error || events.error;
  if (error?.status === 401) return <Navigate to="/admin/login" replace />;
  if (error) return <ErrorState message={error.message} />;
  if (!overview.data || !organizations.data || !events.data) return <Spinner />;

  const act = async (task, message, reload) => {
    try {
      await task();
      toast(message);
      reload();
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  const toggleOrganization = (org) => {
    if (org.isActive && !window.confirm(`Deactivate ${org.name}? Their events will be hidden.`)) return;
    act(() => api.patch(`/admin/organizations/${org._id}`, { isActive: !org.isActive }), org.isActive ? 'Organization deactivated' : 'Organization activated', organizations.reload);
  };

  const toggleEvent = (event) => {
    const reason = event.takenDown ? '' : window.prompt(`Reason for taking down "${event.name}":`, 'Violates platform rules');
    if (reason === null) return;
    act(() => api.patch(`/admin/events/${event._id}`, { takenDown: !event.takenDown, reason }), event.takenDown ? 'Event restored' : 'Event taken down', events.reload);
  };

  const logout = async () => {
    await api.post('/admin/logout');
    navigate('/admin/login');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Platform admin</h1>
        <Button variant="secondary" onClick={logout}><LogOut className="size-4" />Log out</Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Organizations" value={overview.data.organizations} icon={Building2} />
        <StatCard label="Events" value={overview.data.events} icon={CalendarDays} />
        <StatCard label="Registrations" value={overview.data.registrations} icon={Users} />
      </div>
      <div className="flex gap-2">
        {['organizations', 'events'].map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`btn capitalize ${tab === t ? 'btn-primary' : 'btn-secondary'}`}>{t}</button>
        ))}
      </div>

      {tab === 'organizations' && (
        organizations.data.organizations.length === 0 ? <EmptyState title="No organizations yet" /> : (
          <Table headings={['Organization', 'Email', 'Events', 'Registrations', 'Status', '']}>
            {organizations.data.organizations.map((org) => (
              <tr key={org._id}>
                <td className="px-3 py-2 font-medium">{org.name}</td>
                <td className="px-3 py-2">{org.email}</td>
                <td className="px-3 py-2">{org.events}</td>
                <td className="px-3 py-2">{org.registrations}</td>
                <td className="px-3 py-2">{org.isActive ? 'Active' : 'Deactivated'}</td>
                <td className="px-3 py-2 text-right">
                  <Button variant="secondary" className="btn-sm" onClick={() => toggleOrganization(org)}>{org.isActive ? 'Deactivate' : 'Activate'}</Button>
                </td>
              </tr>
            ))}
          </Table>
        )
      )}

      {tab === 'events' && (
        events.data.events.length === 0 ? <EmptyState title="No events yet" /> : (
          <Table headings={['Event', 'Organization', 'Date', 'Status', 'Reports', '']}>
            {events.data.events.map((event) => (
              <tr key={event._id}>
                <td className="px-3 py-2 font-medium">
                  {event.status === 'published' && !event.takenDown
                    ? <a href={`/event/${event.slug}`} target="_blank" rel="noreferrer" className="text-indigo-600">{event.name}</a>
                    : event.name}
                </td>
                <td className="px-3 py-2">{event.organization?.name}</td>
                <td className="px-3 py-2 whitespace-nowrap">{formatDate(event.date)}</td>
                <td className="px-3 py-2"><StatusBadge event={event} /></td>
                <td className="px-3 py-2">
                  {event.reports.length === 0 ? '0' : (
                    <details>
                      <summary className="cursor-pointer font-medium text-red-600">{event.reports.length}</summary>
                      <ul className="max-w-xs text-xs text-slate-600">{event.reports.map((r, i) => <li key={i}>• {r.reason}</li>)}</ul>
                    </details>
                  )}
                </td>
                <td className="px-3 py-2 text-right">
                  <Button variant="secondary" className="btn-sm" onClick={() => toggleEvent(event)}>{event.takenDown ? 'Restore' : 'Take down'}</Button>
                </td>
              </tr>
            ))}
          </Table>
        )
      )}
    </div>
  );
}
