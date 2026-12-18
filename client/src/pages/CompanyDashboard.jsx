import { useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { useAuth } from '../AuthContext';
import { Empty, MatchBar, Notice, PageTitle, SkillChips, SkillInput, StatusChip, fmtDate } from '../components/ui';

const STATUSES = ['Applied', 'Shortlisted', 'Selected', 'Rejected'];
const blank = { title: '', type: 'Internship', description: '', requiredSkills: [], location: '', stipend: '', deadline: '' };

export default function CompanyDashboard() {
  const { user } = useAuth();
  const [company, setCompany] = useState(user.company);
  const [jobs, setJobs] = useState(null);
  const [apps, setApps] = useState(null);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState({ kind: 'error', text: '' });
  const [filter, setFilter] = useState('');

  const load = async () => {
    const [j, a, me] = await Promise.all([
      api.get('/internships/mine'), api.get('/applications/company'), api.get('/auth/me'),
    ]);
    setJobs(j.data.items); setApps(a.data.items); setCompany(me.data.user.company);
  };
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault(); setMsg({ kind: 'error', text: '' });
    try {
      const body = { ...form, stipend: Number(form.stipend) || 0 };
      if (editing) await api.put(`/internships/${editing}`, body);
      else await api.post('/internships', body);
      setMsg({ kind: 'success', text: editing ? 'Listing updated.' : 'Listing published.' });
      setForm(blank); setEditing(null); await load();
    } catch (err) { setMsg({ kind: 'error', text: errMsg(err) }); }
  };

  const edit = (j) => {
    setEditing(j._id);
    setForm({ ...j, stipend: j.stipend || '', deadline: j.deadline.slice(0, 10) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async (j) => {
    if (!window.confirm(`Remove "${j.title}" and its ${j.applicants} application(s)?`)) return;
    await api.delete(`/internships/${j._id}`); load();
  };

  const setStatus = async (id, status) => {
    try { await api.patch(`/applications/${id}/status`, { status }); await load(); }
    catch (err) { setMsg({ kind: 'error', text: errMsg(err) }); }
  };

  if (!jobs) return <p className="text-muted">Loading…</p>;
  const shown = apps.filter((a) => !filter || a.internship._id === filter);

  return (
    <>
      <PageTitle title={company?.name || 'Company dashboard'} sub="Post openings and review applicants ranked by skill match.">
        <span className={`chip ${company?.verified ? 'border-good/40 text-good' : 'border-warn/40 text-warn'}`}>
          {company?.verified ? 'Verified company' : 'Awaiting verification'}
        </span>
      </PageTitle>

      {!company?.verified && (
        <Notice>The placement office has not verified your company yet. You can post listings once it does.</Notice>
      )}
      <Notice kind={msg.kind}>{msg.text}</Notice>

      <form onSubmit={save} className="card mb-8 space-y-4">
        <h2 className="text-lg font-bold">{editing ? 'Edit listing' : 'Post a new listing'}</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2"><label className="label" htmlFor="t">Title</label><input id="t" required className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div><label className="label" htmlFor="ty">Type</label><select id="ty" className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option>Internship</option><option>Job</option></select></div>
        </div>
        <div><label className="label" htmlFor="d">Description</label><textarea id="d" rows={2} className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        <div><span className="label">Required skills</span><SkillInput value={form.requiredSkills} onChange={(requiredSkills) => setForm({ ...form, requiredSkills })} /></div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className="label" htmlFor="l">Location</label><input id="l" className="input" placeholder="Remote" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
          <div><label className="label" htmlFor="s">Stipend (₹ per month)</label><input id="s" type="number" min="0" className="input" value={form.stipend} onChange={(e) => setForm({ ...form, stipend: e.target.value })} /></div>
          <div><label className="label" htmlFor="dl">Application deadline</label><input id="dl" type="date" required className="input" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></div>
        </div>
        <div className="flex gap-2">
          <button className="btn-primary" disabled={!company?.verified}>{editing ? 'Save changes' : 'Publish listing'}</button>
          {editing && <button type="button" className="btn-ghost" onClick={() => { setEditing(null); setForm(blank); }}>Cancel</button>}
        </div>
      </form>

      <h2 className="mb-3 text-lg font-bold">Your listings</h2>
      {jobs.length === 0 ? <Empty>No listings yet. Post your first one above.</Empty> : (
        <div className="mb-8 grid gap-4 md:grid-cols-2">
          {jobs.map((j) => (
            <div key={j._id} className="card space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div><h3 className="font-bold">{j.title}</h3><p className="text-sm text-muted">{j.type} · {j.location} · closes {fmtDate(j.deadline)}</p></div>
                <span className="chip">{j.applicants} applicant{j.applicants !== 1 && 's'}</span>
              </div>
              <SkillChips plain={j.requiredSkills} />
              <div className="flex gap-2">
                <button className="btn-ghost !py-1.5" onClick={() => edit(j)}>Edit</button>
                <button className="btn-danger !py-1.5" onClick={() => remove(j)}>Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Applicants</h2>
        <select aria-label="Filter by listing" className="input !w-64" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All listings</option>
          {jobs.map((j) => <option key={j._id} value={j._id}>{j.title}</option>)}
        </select>
      </div>
      {shown.length === 0 ? <Empty>No applications yet.</Empty> : (
        <div className="card overflow-x-auto !p-0">
          <table className="w-full min-w-[820px]">
            <thead className="border-b border-line"><tr><th className="th">Student</th><th className="th">Role</th><th className="th w-44">Match</th><th className="th">Missing skills</th><th className="th">Resume</th><th className="th">Status</th></tr></thead>
            <tbody>
              {shown.map((a) => (
                <tr key={a._id} className="border-b border-line align-top last:border-0">
                  <td className="td"><div className="font-bold">{a.student.name}</div><div className="text-xs text-muted">{a.student.degree || a.student.email}</div></td>
                  <td className="td text-muted">{a.internship.title}</td>
                  <td className="td"><MatchBar percent={a.matchPercent} /></td>
                  <td className="td text-muted">{a.missing.length ? a.missing.join(', ') : 'None'}</td>
                  <td className="td">{a.student.resumeUrl ? <a className="font-bold text-azure underline" href={a.student.resumeUrl} target="_blank" rel="noreferrer">Open</a> : '—'}</td>
                  <td className="td">
                    <div className="mb-1"><StatusChip status={a.status} /></div>
                    <select aria-label={`Change status for ${a.student.name}`} className="input !py-1.5" value={a.status} onChange={(e) => setStatus(a._id, e.target.value)}>
                      {STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
