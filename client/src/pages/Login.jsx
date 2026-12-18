import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, homeFor } from '../AuthContext';
import { errMsg } from '../api';
import { Notice } from '../components/ui';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const u = await login(form.email, form.password);
      navigate(homeFor(u.role));
    } catch (err) { setError(errMsg(err)); }
    setBusy(false);
  };

  return (
    <div className="mx-auto mt-10 grid max-w-4xl gap-8 md:grid-cols-2">
      <div className="self-center">
        <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">Find the internship that fits the skills you already have.</h1>
        <p className="mt-4 text-muted">Students see a match percentage and exactly which skills to learn next. Companies review ranked applicants. Placement officers see everything in one dashboard.</p>
      </div>
      <form onSubmit={submit} className="card space-y-4">
        <h2 className="text-xl font-bold">Log in</h2>
        <Notice>{error}</Notice>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" required className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" type="password" required className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        <p className="text-center text-sm text-muted">New here? <Link className="font-bold text-violet-soft" to="/register">Create an account</Link></p>
      </form>
    </div>
  );
}
