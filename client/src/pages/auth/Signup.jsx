import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../components/Layouts';
import { useToast } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { homeFor } from '../../lib/util';

export default function Signup() {
  const { register } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'student' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    if (f.password.length < 8 || !/\d/.test(f.password) || !/[^A-Za-z0-9]/.test(f.password))
      return toast('Use 8+ characters with a number and a symbol', 'error');
    setBusy(true);
    try {
      const u = await register(f);
      toast('Welcome to LearnLoop!');
      nav(homeFor(u), { replace: true });
    } catch (err) { toast(err.message, 'error'); setBusy(false); }
  }

  return (
    <AuthLayout eyebrow="START SOMETHING GREAT" title={<>Small steps.<br />Lasting progress.</>}
      sub="One place to teach, learn, and see how far you've come.">
      <h1>Get started for free</h1>
      <p className="sub">Create your account and make room to grow.</p>
      <form onSubmit={submit} className="stack">
        <div className="two" role="radiogroup" aria-label="I am a">
          {['student', 'instructor'].map((r) => (
            <button type="button" key={r} role="radio" aria-checked={f.role === r}
              className={'btn role' + (f.role === r ? ' soft on' : '')} onClick={() => setF({ ...f, role: r })}>
              <i className="dot" /> {r === 'student' ? 'Student' : 'Instructor'}
            </button>
          ))}
        </div>
        <label className="field">Full name
          <input required placeholder="Alex Morgan" value={f.name} onChange={set('name')} autoComplete="name" />
        </label>
        <label className="field">Email address
          <input type="email" required placeholder="alex@example.com" value={f.email} onChange={set('email')} autoComplete="email" />
        </label>
        <label className="field">Password
          <input type="password" required placeholder="At least 8 characters" value={f.password} onChange={set('password')} autoComplete="new-password" />
        </label>
        <p className="hint">Use 8+ characters with a number and a symbol.</p>
        <button className="btn primary block" disabled={busy}>{busy ? 'Creating…' : 'Create account →'}</button>
      </form>
      <p className="hint">By continuing, you agree to our Terms and Privacy Policy.</p>
      <Link to="/auth/login" className="btn block">Already have an account? Log in</Link>
    </AuthLayout>
  );
}
