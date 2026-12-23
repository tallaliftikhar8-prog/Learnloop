import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../components/Layouts';
import { useToast } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { homeFor } from '../../lib/util';

const DEMO = {
  student: { email: 'alex@example.com', password: 'Demo@1234' },
  instructor: { email: 'jordan@example.com', password: 'Demo@1234' }
};

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const toast = useToast();
  const [f, setF] = useState({ email: '', password: '', remember: true });
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function go(email, password, remember) {
    setBusy(true);
    try {
      const u = await login(email, password, remember);
      nav(loc.state?.from || homeFor(u), { replace: true });
    } catch (e) { toast(e.message, 'error'); setBusy(false); }
  }
  const submit = (e) => { e.preventDefault(); go(f.email, f.password, f.remember); };

  return (
    <AuthLayout className="login-page" eyebrow="YOUR NEXT CHAPTER" title={<>Pick up where<br />you left off.</>}
      sub="A little learning today. A whole new possibility tomorrow.">
      <div className="login-heading">
        <div className="login-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" />
            <path d="M4 5.5v16M8 7h8M8 11h7" />
          </svg>
        </div>
        <div className="eyebrow">YOUR LEARNING SPACE</div>
        <h1>Welcome back</h1>
        <p className="sub">Sign in to pick up right where you left off.</p>
      </div>
      <form onSubmit={submit} className="stack login-form">
        <label className="field login-field">Email address
          <span className="login-input">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" />
            </svg>
            <input type="email" required placeholder="you@example.com" value={f.email}
              onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" />
          </span>
        </label>
        <label className="field login-field">Password
          <span className="login-input">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
            </svg>
            <input type={showPassword ? 'text' : 'password'} required placeholder="Enter your password" value={f.password}
              aria-label="Password"
              onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="current-password" />
            <button type="button" className="login-password-toggle" onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}>
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </span>
        </label>
        <div className="row-between login-options">
          <label className="check"><input type="checkbox" checked={f.remember}
            onChange={(e) => setF({ ...f, remember: e.target.checked })} /> Remember me</label>
          <Link to="/auth/forgot-password" className="link">Forgot password?</Link>
        </div>
        <button className="btn primary block login-submit" disabled={busy}>
          <span>{busy ? 'Logging in…' : 'Log in to your account'}</span>
          {!busy && <span aria-hidden="true">→</span>}
        </button>
      </form>
      <div className="login-divider"><span>or explore a demo workspace</span></div>
      <div className="login-demos">
        <button type="button" className="login-demo-card" disabled={busy}
          onClick={() => go(DEMO.student.email, DEMO.student.password, true)}>
          <span className="login-demo-icon student" aria-hidden="true">S</span>
          <span className="login-demo-copy"><b>Student</b><small>Explore courses and track progress</small></span>
          <span className="login-demo-arrow" aria-hidden="true">↗</span>
        </button>
        <button type="button" className="login-demo-card" disabled={busy}
          onClick={() => go(DEMO.instructor.email, DEMO.instructor.password, true)}>
          <span className="login-demo-icon instructor" aria-hidden="true">I</span>
          <span className="login-demo-copy"><b>Instructor</b><small>Create courses and view reports</small></span>
          <span className="login-demo-arrow" aria-hidden="true">↗</span>
        </button>
      </div>
      <p className="login-signup">New to LearnLoop? <Link to="/auth/signup" className="link">Create an account</Link></p>
    </AuthLayout>
  );
}
