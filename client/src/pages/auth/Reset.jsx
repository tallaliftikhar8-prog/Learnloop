import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AuthLayout } from '../../components/Layouts';
import { useToast } from '../../components/ui';
import { api } from '../../lib/api';

export default function Reset() {
  const { token } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api('/auth/reset', { method: 'POST', body: { token, password } });
      toast('Password updated. Please log in.');
      nav('/auth/login', { replace: true });
    } catch (err) { toast(err.message, 'error'); setBusy(false); }
  }

  return (
    <AuthLayout eyebrow="A FRESH START" title={<>Choose a new<br />password.</>} sub="Pick something strong you will remember.">
      <h1>Set a new password</h1>
      <p className="sub">Use 8+ characters with a number and a symbol.</p>
      <form onSubmit={submit} className="stack">
        <label className="field">New password
          <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        </label>
        <button className="btn primary block" disabled={busy}>{busy ? 'Saving…' : 'Update password →'}</button>
      </form>
      <Link to="/auth/login" className="btn block mt">← Back to log in</Link>
    </AuthLayout>
  );
}
