import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, homeFor } from '../AuthContext';
import { errMsg } from '../api';
import { Notice } from '../components/ui';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState('student');
  const [form, setForm] = useState({ name: '', email: '', password: '', companyName: '', industry: '', website: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const u = await register({ ...form, role });
      navigate(homeFor(u.role));
    } catch (err) { setError(errMsg(err)); }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="card mx-auto mt-8 max-w-lg space-y-4">
      <h1 className="text-2xl font-extrabold">Create your account</h1>

      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Account type">
        {[['student', 'I am a student'], ['industry', 'I represent a company']].map(([v, l]) => (
          <button type="button" key={v} role="radio" aria-checked={role === v} onClick={() => setRole(v)}
            className={`rounded-lg border px-3 py-2.5 text-sm font-bold ${role === v ? 'border-violet bg-violet/15' : 'border-line text-muted'}`}>{l}</button>
        ))}
      </div>

      <Notice>{error}</Notice>
      <div><label className="label" htmlFor="name">Full name</label><input id="name" required className="input" value={form.name} onChange={set('name')} /></div>
      <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" required className="input" value={form.email} onChange={set('email')} /></div>
      <div><label className="label" htmlFor="password">Password (8+ characters)</label><input id="password" type="password" minLength={8} required className="input" value={form.password} onChange={set('password')} /></div>

      {role === 'industry' && (
        <>
          <div><label className="label" htmlFor="companyName">Company name</label><input id="companyName" required className="input" value={form.companyName} onChange={set('companyName')} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="industry">Industry</label><input id="industry" className="input" value={form.industry} onChange={set('industry')} /></div>
            <div><label className="label" htmlFor="website">Website</label><input id="website" className="input" value={form.website} onChange={set('website')} /></div>
          </div>
          <p className="text-sm text-muted">The placement office verifies new companies before listings go live.</p>
        </>
      )}

      <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
      <p className="text-center text-sm text-muted">Already registered? <Link className="font-bold text-violet-soft" to="/login">Log in</Link></p>
    </form>
  );
}
