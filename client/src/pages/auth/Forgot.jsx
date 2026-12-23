import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../../components/Layouts';
import { useToast } from '../../components/ui';
import { api } from '../../lib/api';

export default function Forgot() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try { setDone(await api('/auth/forgot', { method: 'POST', body: { email } })); }
    catch (err) { toast(err.message, 'error'); }
    setBusy(false);
  }

  return (
    <AuthLayout eyebrow="A FRESH START" title={<>Back to learning,<br />in no time.</>}
      sub="A forgotten password shouldn't get in the way of your next idea.">
      <h1>Forgot your password?</h1>
      <p className="sub">No worries. We'll send you a secure link to reset it.</p>
      <form onSubmit={submit} className="stack">
        <label className="field">Email address
          <input type="email" required placeholder="alex@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <button className="btn primary block" disabled={busy}>{busy ? 'Sending…' : 'Send reset link →'}</button>
      </form>
      {done && (
        <div className="notice">
          {done.message}
          {done.devLink && <> <br /><small>Development mode (no email server):{' '}
            <Link className="link" to={done.devLink}>open the reset link</Link></small></>}
        </div>
      )}
      <p className="hint">The link expires in 60 minutes. You can request another if needed.</p>
      <Link to="/auth/login" className="btn block">← Back to log in</Link>
      <p className="hint">Need help? support@learnloop.app</p>
    </AuthLayout>
  );
}
