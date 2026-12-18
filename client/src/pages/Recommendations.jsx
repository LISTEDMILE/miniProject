import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../api';
import JobCard from '../components/JobCard';
import { Empty, Notice, PageTitle } from '../components/ui';

export default function Recommendations() {
  const [data, setData] = useState(null);
  const [msg, setMsg] = useState({ kind: 'error', text: '' });
  const [applying, setApplying] = useState(null);

  const load = () => api.get('/internships/recommendations').then((r) => setData(r.data));
  useEffect(() => { load(); }, []);

  const apply = async (job) => {
    setApplying(job._id); setMsg({ kind: 'error', text: '' });
    try {
      await api.post('/applications', { internshipId: job._id });
      setMsg({ kind: 'success', text: `Applied to ${job.title}.` });
      await load();
    } catch (err) { setMsg({ kind: 'error', text: errMsg(err) }); }
    setApplying(null);
  };

  if (!data) return <p className="text-muted">Matching your skills…</p>;

  return (
    <>
      <PageTitle title="Recommended for you" sub="Ranked by how many of the required skills you already have." />
      <Notice kind={msg.kind}>{msg.text}</Notice>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-4">
          {data.items.length === 0 ? (
            <Empty>No open listings right now. Check back soon.</Empty>
          ) : (
            data.items.map((job) => <JobCard key={job._id} job={job} onApply={apply} applying={applying === job._id} />)
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card">
            <h2 className="font-bold">Skills to learn next</h2>
            {data.learnNext.length === 0 ? (
              <p className="mt-2 text-sm text-muted">
                No gaps in your top matches. Add more skills in your <Link className="font-bold text-violet-soft" to="/profile">profile</Link> to widen the search.
              </p>
            ) : (
              <>
                <p className="mt-1 text-sm text-muted">Missing most often across your 10 best matches.</p>
                <ul className="mt-3 space-y-2">
                  {data.learnNext.map((s) => (
                    <li key={s.skill} className="flex items-center justify-between rounded-lg bg-raised px-3 py-2 text-sm">
                      <span className="font-bold">{s.skill}</span>
                      <span className="text-muted">{s.count} listing{s.count > 1 ? 's' : ''}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
