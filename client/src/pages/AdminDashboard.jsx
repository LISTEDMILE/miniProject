import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts';
import api from '../api';
import { Empty, PageTitle } from '../components/ui';

const STATUS_COLORS = { Applied: '#2f8bff', Shortlisted: '#f5b83d', Selected: '#35d49a', Rejected: '#ff2d95' };
const axis = { stroke: '#a3a3bb', fontSize: 12 };
const tip = { contentStyle: { background: '#12121c', border: '1px solid #2a2a40', borderRadius: 8 }, cursor: { fill: '#ffffff10' } };

const Stat = ({ label, value, hint }) => (
  <div className="card">
    <p className="text-sm font-semibold text-muted">{label}</p>
    <p className="mt-1 text-3xl font-extrabold tabular-nums">{value}</p>
    {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
  </div>
);

const ChartCard = ({ title, children, empty }) => (
  <div className="card">
    <h2 className="mb-3 font-bold">{title}</h2>
    {empty ? <p className="py-10 text-center text-sm text-muted">No data yet.</p> : <div className="h-64">{children}</div>}
  </div>
);

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [tab, setTab] = useState('students');
  const [q, setQ] = useState('');

  const load = async () => {
    const [s, st, c] = await Promise.all([api.get('/admin/stats'), api.get('/admin/students'), api.get('/admin/companies')]);
    setStats(s.data); setStudents(st.data.items); setCompanies(c.data.items);
  };
  useEffect(() => { load(); }, []);

  const verify = async (c) => { await api.patch(`/admin/companies/${c._id}/verify`, { verified: !c.verified }); load(); };

  if (!stats) return <p className="text-muted">Loading dashboard…</p>;
  const t = stats.totals;
  const filtered = students.filter((s) => !q || `${s.name} ${s.email} ${s.degree} ${s.skills.join(' ')}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageTitle title="Placement dashboard" sub="Applications, eligibility and outcomes across the college." />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Students" value={t.students} />
        <Stat label="Companies" value={t.companies} hint={t.pendingCompanies ? `${t.pendingCompanies} awaiting verification` : 'All verified'} />
        <Stat label="Listings" value={t.internships} />
        <Stat label="Applications" value={t.applications} />
      </div>
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Students placed" value={t.placedStudents} />
        <Stat label="Placement rate" value={`${t.placementRate}%`} />
        <Stat label="Eligible students" value={students.filter((s) => s.eligible).length} hint="Profile 100% complete" />
        <Stat label="Not yet ready" value={students.filter((s) => !s.eligible).length} />
      </div>

      <div className="mb-8 grid gap-6 lg:grid-cols-2">
        <ChartCard title="Applications by status" empty={!t.applications}>
          <ResponsiveContainer>
            <PieChart>
              <Pie data={stats.byStatus} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2} stroke="none">
                {stats.byStatus.map((s) => <Cell key={s.name} fill={STATUS_COLORS[s.name]} />)}
              </Pie>
              <Tooltip {...tip} /><Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Applications per month" empty={!stats.overTime.length}>
          <ResponsiveContainer>
            <LineChart data={stats.overTime}>
              <CartesianGrid stroke="#2a2a40" vertical={false} />
              <XAxis dataKey="month" {...axis} /><YAxis allowDecimals={false} {...axis} />
              <Tooltip {...tip} />
              <Line type="monotone" dataKey="applications" stroke="#a43cf0" strokeWidth={3} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Placements by company" empty={!stats.placementsByCompany.length}>
          <ResponsiveContainer>
            <BarChart data={stats.placementsByCompany}>
              <CartesianGrid stroke="#2a2a40" vertical={false} />
              <XAxis dataKey="name" {...axis} /><YAxis allowDecimals={false} {...axis} />
              <Tooltip {...tip} />
              <Bar dataKey="placements" fill="#35d49a" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Most requested skills" empty={!stats.topSkills.length}>
          <ResponsiveContainer>
            <BarChart data={stats.topSkills} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid stroke="#2a2a40" horizontal={false} />
              <XAxis type="number" allowDecimals={false} {...axis} /><YAxis type="category" dataKey="skill" width={110} {...axis} />
              <Tooltip {...tip} />
              <Bar dataKey="demand" fill="#2f8bff" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        {[['students', 'Students'], ['companies', 'Companies']].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-lg px-4 py-2 text-sm font-bold ${tab === k ? 'bg-violet/20 text-violet-soft' : 'text-muted hover:text-white'}`}>{l}</button>
        ))}
        {tab === 'students' && <input aria-label="Search students" className="input ml-auto !w-64" placeholder="Search name, degree or skill" value={q} onChange={(e) => setQ(e.target.value)} />}
      </div>

      {tab === 'students' ? (
        filtered.length === 0 ? <Empty>No students match.</Empty> : (
          <div className="card overflow-x-auto !p-0">
            <table className="w-full min-w-[760px]">
              <thead className="border-b border-line"><tr><th className="th">Student</th><th className="th">Degree</th><th className="th">Skills</th><th className="th">Readiness</th><th className="th">Eligible</th><th className="th">Applications</th><th className="th">Outcome</th></tr></thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s._id} className="border-b border-line last:border-0">
                    <td className="td"><div className="font-bold">{s.name}</div><div className="text-xs text-muted">{s.email}</div></td>
                    <td className="td text-muted">{s.degree || '—'}</td>
                    <td className="td text-muted">{s.skills.slice(0, 4).join(', ') || '—'}{s.skills.length > 4 && ` +${s.skills.length - 4}`}</td>
                    <td className="td tabular-nums">{s.readiness}%</td>
                    <td className="td">{s.eligible ? <span className="chip border-good/40 text-good">Eligible</span> : <span className="chip">Incomplete</span>}</td>
                    <td className="td tabular-nums">{s.applications}</td>
                    <td className="td">{s.placed ? <span className="chip border-good/40 text-good">Placed</span> : <span className="text-muted">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className="card overflow-x-auto !p-0">
          <table className="w-full min-w-[640px]">
            <thead className="border-b border-line"><tr><th className="th">Company</th><th className="th">Industry</th><th className="th">Contact</th><th className="th">Status</th><th className="th"></th></tr></thead>
            <tbody>
              {companies.map((c) => (
                <tr key={c._id} className="border-b border-line last:border-0">
                  <td className="td font-bold">{c.name}</td>
                  <td className="td text-muted">{c.industry || '—'}</td>
                  <td className="td text-muted">{c.contactEmail}</td>
                  <td className="td">{c.verified ? <span className="chip border-good/40 text-good">Verified</span> : <span className="chip border-warn/40 text-warn">Pending</span>}</td>
                  <td className="td text-right"><button className={c.verified ? 'btn-ghost !py-1.5' : 'btn-primary !py-1.5'} onClick={() => verify(c)}>{c.verified ? 'Revoke' : 'Verify company'}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
