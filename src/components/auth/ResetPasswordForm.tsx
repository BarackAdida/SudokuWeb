import { useState, type FormEvent } from 'react';
import { authApi, ApiError } from '../../api/auth';
import Alert from '../ui/Alert';
import FormField from '../ui/FormField';

interface Props {
  email: string;
  onSuccess: () => void;
  onBack: () => void;
}

export default function ResetPasswordForm({ email, onSuccess, onBack }: Props) {
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== password2) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setBusy(true);
    try {
      await authApi.resetPassword({
        email,
        code: code.trim(),
        new_password: password,
      });
      onSuccess();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <h2>Reset your password</h2>
      <p className="subtitle">
        Enter the 6-digit code we sent to <strong>{email}</strong> and choose a new password.
      </p>

      {error && <Alert kind="error">{error}</Alert>}

      <FormField
        label="Reset code"
        name="code"
        type="text"
        inputMode="numeric"
        maxLength={6}
        autoComplete="one-time-code"
        placeholder="123456"
        value={code}
        onChange={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
        required
        disabled={busy}
      />

      <FormField
        label="New password"
        name="new_password"
        type="password"
        autoComplete="new-password"
        placeholder="••••••••"
        value={password}
        onChange={setPassword}
        required
        disabled={busy}
      />

      <FormField
        label="Confirm new password"
        name="password2"
        type="password"
        autoComplete="new-password"
        placeholder="••••••••"
        value={password2}
        onChange={setPassword2}
        required
        disabled={busy}
      />

      <button
        type="submit"
        className="btn btn-primary"
        disabled={busy || code.length !== 6 || !password || !password2}
      >
        {busy ? <span className="spinner" /> : null}
        {busy ? 'Updating…' : 'Reset password'}
      </button>

      <div className="auth-footer">
        <button type="button" className="auth-link" onClick={onBack}>
          ← Use a different email
        </button>
      </div>
    </form>
  );
}