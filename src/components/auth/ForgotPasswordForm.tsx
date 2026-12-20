import { useState, type FormEvent } from 'react';
import { authApi, ApiError } from '../../api/auth';
import Alert from '../ui/Alert';
import FormField from '../ui/FormField';

interface Props {
  onEmailSent: (email: string) => void;
  onBack: () => void;
}

export default function ForgotPasswordForm({ onEmailSent, onBack }: Props) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await authApi.forgotPassword({ email: email.trim() });
      onEmailSent(email.trim());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <h2>Forgot your password?</h2>
      <p className="subtitle">
        Enter your account email and we'll send you a 6-digit reset code.
      </p>

      {error && <Alert kind="error">{error}</Alert>}

      <FormField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={setEmail}
        required
        disabled={busy}
      />

      <button type="submit" className="btn btn-primary" disabled={busy || !email}>
        {busy ? <span className="spinner" /> : null}
        {busy ? 'Sending…' : 'Send reset code'}
      </button>

      <div className="auth-footer">
        <button type="button" className="auth-link" onClick={onBack}>
          ← Back to sign in
        </button>
      </div>
    </form>
  );
}