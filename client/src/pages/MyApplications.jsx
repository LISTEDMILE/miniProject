import { useEffect, useState } from 'react';
import api from '../api';
import { Empty, MatchBar, PageTitle, StatusChip, fmtDate } from '../components/ui';
import { Link } from 'react-router-dom';

export default function MyApplications() {
  const [items, setItems] = useState(null);
  useEffect(() => { api.get('/applications/mine').then((r) => setItems(r.data.items)); }, []);

  if (!items) return <p className="text-muted">Loading…</p>;

  return (
    <>
      <PageTitle title="My applications" sub="Track where each application stands." />
      {items.length === 0 ? (
        <Empty>You have not applied yet. <Link className="font-bold text-violet-soft" to="/recommendations">See your best matches</Link>.</Empty>
      ) : (
        <div className="card overflow-x-auto !p-0">
          <table className="w-full min-w-[640px]">
            <thead className="border-b border-line">
              <tr><th className="th">Role</th><th className="th">Company</th><th className="th w-48">Match</th><th className="th">Applied on</th><th className="th">Status</th></tr>
            </thead>
            <tbody>
              {items.map((a) => (
                <tr key={a._id} className="border-b border-line last:border-0">
                  <td className="td font-bold">{a.internship.title}</td>
                  <td className="td text-muted">{a.internship.company?.name}</td>
                  <td className="td"><MatchBar percent={a.matchPercent} /></td>
                  <td className="td text-muted">{fmtDate(a.appliedOn)}</td>
                  <td className="td"><StatusChip status={a.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
