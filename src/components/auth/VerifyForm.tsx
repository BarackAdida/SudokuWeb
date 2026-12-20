import { useState, type FormEvent } from 'react';
import { authApi, ApiError } from '../../api/auth';
import Alert from '../ui/Alert';
import FormField from '../ui/FormField';
import { useAuth } from '../../hooks/useAuth';  

type Mode = 'login' | 'register';

interface Props {
  email: string;
  mode: Mode;
  onBack: () => void;
}

export default function VerifyForm({ email, mode, onBack }: Props) {
  const { login } = useAuth();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res =
        mode === 'register'
          ? await authApi.verifyEmail({ email, code: code.trim() })
          : await authApi.loginVerify({ email, code: code.trim() });
      login(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <h2>Check your inbox</h2>
      <p className="subtitle">
        We sent a 6-digit code to <strong>{email}</strong>. It expires in 15 minutes.
      </p>

      {error && <Alert kind="error">{error}</Alert>}

      <FormField
        label="Verification code"
        name="code"
        type="text"
        inputMode="numeric"
        pattern="\d{6}"
        maxLength={6}
        autoComplete="one-time-code"
        placeholder="123456"
        value={code}
        onChange={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
        required
        disabled={busy}
        hint="6 digits, no spaces."
      />

      <button type="submit" className="btn btn-primary" disabled={busy || code.length !== 6}>
        {busy ? <span className="spinner" /> : null}
        {busy ? 'Verifying…' : 'Verify and continue'}
      </button>

      <div className="auth-footer">
        <button type="button" className="auth-link" onClick={onBack}>
          ← Back to sign in
        </button>
      </div>
    </form>
  );
}