import { useEffect, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { Button, EmptyState, ErrorState, Modal, Spinner } from './ui';
import { formatDateTime } from '../utils/format';

function AnswerValue({ answer }) {
  if (answer.type === 'file') {
    return <a href={answer.value.url} target="_blank" rel="noreferrer" className="text-indigo-600 underline">{answer.value.name || 'Open file'}</a>;
  }
  if (Array.isArray(answer.value)) return answer.value.join(', ');
  if (typeof answer.value === 'boolean') return answer.value ? 'Yes' : 'No';
  return String(answer.value);
}

function ParticipantDetails({ person, onClose }) {
  const rows = [
    ['Registration ID', person.registrationId],
    ['Ticket', person.ticketCategoryName],
    ['Registered on', formatDateTime(person.createdAt)],
    ['Confirmation email', { sent: 'Sent', failed: 'Failed', logged: 'Not sent (SMTP not set up)', pending: 'Pending' }[person.emailStatus]],
  ];
  return (
    <Modal title={person.name} onClose={onClose}>
      <dl className="space-y-3 text-sm">
        {rows.map(([label, value]) => (
          <div key={label}><dt className="text-xs text-slate-500">{label}</dt><dd className="font-medium">{value}</dd></div>
        ))}
        <hr className="border-slate-200" />
        {person.answers.map((a) => (
          <div key={a.fieldId}><dt className="text-xs text-slate-500">{a.label}</dt><dd className="whitespace-pre-line break-words font-medium"><AnswerValue answer={a} /></dd></div>
        ))}
      </dl>
    </Modal>
  );
}

const NO_FILTERS = { q: '', category: '', from: '', to: '' };

export default function Participants({ eventId, categories }) {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  // Debounce: query 300 ms after typing stops, not on every key press.
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((f) => (f.q === search ? f : { ...f, q: search }));
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
  const { data, error, loading, reload } = useFetch(`/events/${eventId}/registrations?${query}&page=${page}`);

  const setFilter = (name, value) => {
    setFilters((f) => ({ ...f, [name]: value }));
    setPage(1);
  };
  const filtering = Object.values(filters).some(Boolean);

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Participants {data && <span className="text-sm font-normal text-slate-500">({data.total})</span>}</h2>
        <a className="btn btn-secondary" href={`/api/events/${eventId}/registrations/export?${query}`} download>
          <Download className="size-4" />Export CSV
        </a>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_12rem_10rem_10rem_auto]">
        <label className="relative">
          <Search className="absolute left-3 top-2.5 size-4 text-slate-400" />
          <input className="input pl-9" placeholder="Search name, email or phone" aria-label="Search participants" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <select className="input" aria-label="Ticket category" value={filters.category} onChange={(e) => setFilter('category', e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
        <label className="flex items-center gap-1 text-xs text-slate-500">From
          <input type="date" className="input" value={filters.from} onChange={(e) => setFilter('from', e.target.value)} />
        </label>
        <label className="flex items-center gap-1 text-xs text-slate-500">To
          <input type="date" className="input" value={filters.to} onChange={(e) => setFilter('to', e.target.value)} />
        </label>
        <Button variant="secondary" disabled={!filtering && !search} onClick={() => { setSearch(''); setFilters(NO_FILTERS); setPage(1); }}>Clear</Button>
      </div>

      {error && <ErrorState message={error.message} onRetry={reload} />}
      {!data && !error && <Spinner />}
      {data && data.participants.length === 0 && (
        <EmptyState title={filtering ? 'No participants match these filters' : 'No registrations yet'} />
      )}
      {data && data.participants.length > 0 && (
        <div className={`overflow-x-auto rounded-xl border border-slate-200 bg-white ${loading ? 'opacity-60' : ''}`}>
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>{['Name', 'Email', 'Phone', 'Ticket', 'Registered', ''].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.participants.map((p) => (
                <tr key={p._id} className="hover:bg-slate-50">
                  <td className="px-3 py-2 font-medium">{p.name}</td>
                  <td className="px-3 py-2">{p.email}</td>
                  <td className="px-3 py-2">{p.phone || '—'}</td>
                  <td className="px-3 py-2">{p.ticketCategoryName}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{formatDateTime(p.createdAt)}</td>
                  <td className="px-3 py-2 text-right"><button type="button" className="cursor-pointer font-medium text-indigo-600" onClick={() => setSelected(p)}>View</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.pages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <span>Page {data.page} of {data.pages}</span>
          <Button variant="secondary" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
      {selected && <ParticipantDetails person={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}
