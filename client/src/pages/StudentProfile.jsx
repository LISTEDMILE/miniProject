import { useEffect, useRef, useState } from 'react';
import api, { errMsg } from '../api';
import { Notice, PageTitle, SkillInput } from '../components/ui';

const CHECK_LABELS = {
  degree: 'Add your degree',
  skills: 'List at least 3 skills',
  projects: 'Add a project',
  resume: 'Upload your resume',
};

export default function StudentProfile() {
  const [form, setForm] = useState(null);
  const [readiness, setReadiness] = useState(null);
  const [resumeUrl, setResumeUrl] = useState('');
  const [msg, setMsg] = useState({ kind: 'success', text: '' });
  const [busy, setBusy] = useState(false);
  const fileRef = useRef();

  useEffect(() => {
    api.get('/profile').then(({ data }) => {
      const u = data.user;
      setForm({ name: u.name, degree: u.degree, skills: u.skills, projects: u.projects });
      setResumeUrl(u.resumeUrl);
      setReadiness(data.readiness);
    });
  }, []);

  if (!form) return <p className="text-muted">Loading profile…</p>;

  const setProject = (i, k, v) =>
    setForm({ ...form, projects: form.projects.map((p, j) => (j === i ? { ...p, [k]: v } : p)) });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg({ kind: 'success', text: '' });
    try {
      const { data } = await api.put('/profile', form);
      setForm({ name: data.user.name, degree: data.user.degree, skills: data.user.skills, projects: data.user.projects });
      setReadiness(data.readiness);
      setMsg({ kind: 'success', text: 'Profile saved.' });
    } catch (err) { setMsg({ kind: 'error', text: errMsg(err) }); }
    setBusy(false);
  };

  const upload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('resume', file);
    try {
      const { data } = await api.post('/profile/resume', fd);
      setResumeUrl(data.user.resumeUrl);
      setReadiness(data.readiness);
      setMsg({ kind: 'success', text: 'Resume uploaded.' });
    } catch (err) { setMsg({ kind: 'error', text: errMsg(err) }); }
    fileRef.current.value = '';
  };

  return (
    <>
      <PageTitle title="Your profile" sub="Recommendations are built from your skills, so keep them current." />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <form onSubmit={save} className="card space-y-5">
          <Notice kind={msg.kind}>{msg.text}</Notice>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="name">Full name</label><input id="name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><label className="label" htmlFor="degree">Degree</label><input id="degree" className="input" placeholder="B.Tech Computer Science" value={form.degree} onChange={(e) => setForm({ ...form, degree: e.target.value })} /></div>
          </div>

          <div>
            <span className="label">Skills</span>
            <SkillInput value={form.skills} onChange={(skills) => setForm({ ...form, skills })} />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="label !mb-0">Projects</span>
              <button type="button" className="btn-ghost !py-1.5" onClick={() => setForm({ ...form, projects: [...form.projects, { title: '', description: '', link: '' }] })}>Add project</button>
            </div>
            <div className="space-y-3">
              {form.projects.length === 0 && <p className="text-sm text-muted">No projects yet. Add one to complete your profile.</p>}
              {form.projects.map((p, i) => (
                <div key={i} className="space-y-2 rounded-lg border border-line bg-raised p-3">
                  <input className="input" placeholder="Project title" value={p.title} onChange={(e) => setProject(i, 'title', e.target.value)} />
                  <textarea className="input" rows={2} placeholder="What did you build and which skills did you use?" value={p.description} onChange={(e) => setProject(i, 'description', e.target.value)} />
                  <div className="flex gap-2">
                    <input className="input" placeholder="Link (optional)" value={p.link} onChange={(e) => setProject(i, 'link', e.target.value)} />
                    <button type="button" className="btn-danger" onClick={() => setForm({ ...form, projects: form.projects.filter((_, j) => j !== i) })}>Remove</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
        </form>

        <aside className="space-y-6">
          <div className="card">
            <h2 className="font-bold">Placement readiness</h2>
            <p className="mt-2 text-4xl font-extrabold tabular-nums">{readiness.score}%</p>
            <ul className="mt-3 space-y-1.5 text-sm">
              {Object.entries(readiness.checks).map(([k, ok]) => (
                <li key={k} className={ok ? 'text-good' : 'text-muted'}>{ok ? '✓' : '○'} {CHECK_LABELS[k]}</li>
              ))}
            </ul>
            {readiness.eligible && <p className="mt-3 text-sm font-bold text-good">You are eligible to apply.</p>}
          </div>

          <div className="card">
            <h2 className="font-bold">Resume</h2>
            {resumeUrl ? (
              <a className="mt-2 block text-sm font-bold text-azure underline" href={resumeUrl} target="_blank" rel="noreferrer">View current resume</a>
            ) : (
              <p className="mt-2 text-sm text-muted">No resume uploaded yet.</p>
            )}
            <label className="label mt-4" htmlFor="resume">Upload PDF, DOC or DOCX (max 2 MB)</label>
            <input ref={fileRef} id="resume" type="file" accept=".pdf,.doc,.docx" onChange={upload} className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-violet file:px-3 file:py-2 file:text-sm file:font-bold file:text-white" />
          </div>
        </aside>
      </div>
    </>
  );
}
