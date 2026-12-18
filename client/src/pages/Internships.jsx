import { useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { useAuth } from '../AuthContext';
import JobCard from '../components/JobCard';
import { Empty, Notice, PageTitle } from '../components/ui';

export default function Internships() {
  const { user } = useAuth();
  const [items, setItems] = useState(null);
  const [filters, setFilters] = useState({ q: '', type: '', location: '' });
  const [msg, setMsg] = useState({ kind: 'error', text: '' });
  const [applying, setApplying] = useState(null);

  const load = (f = filters) =>
    api.get('/internships', { params: f }).then((r) => setItems(r.data.items));

  useEffect(() => {
    const t = setTimeout(() => load(), 250); // debounce typing
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  const apply = async (job) => {
    setApplying(job._id); setMsg({ kind: 'error', text: '' });
    try {
      await api.post('/applications', { internshipId: job._id });
      setMsg({ kind: 'success', text: `Applied to ${job.title}.` });
      await load();
    } catch (err) { setMsg({ kind: 'error', text: errMsg(err) }); }
    setApplying(null);
  };

  return (
    <>
      <PageTitle title="Internships and jobs" sub="Open listings from verified companies." />
      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_160px_200px]">
        <input aria-label="Search" className="input" placeholder="Search by title or skill" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
        <select aria-label="Type" className="input" value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })}>
          <option value="">All types</option>
          <option>Internship</option>
          <option>Job</option>
        </select>
        <input aria-label="Location" className="input" placeholder="Location" value={filters.location} onChange={(e) => setFilters({ ...filters, location: e.target.value })} />
      </div>
      <Notice kind={msg.kind}>{msg.text}</Notice>

      {!items ? <p className="text-muted">Loading…</p> : items.length === 0 ? (
        <Empty>No listings match your search. Try fewer filters.</Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((job) => (
            <JobCard key={job._id} job={job} onApply={user.role === 'student' ? apply : undefined} applying={applying === job._id} />
          ))}
        </div>
      )}
    </>
  );
}
