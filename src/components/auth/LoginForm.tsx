import { useState, type FormEvent } from 'react';
import { authApi, ApiError } from '../../api/auth';             
import Alert from '../ui/Alert';                                
import FormField from '../ui/FormField';                       
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../../hooks/useAuth';           

interface Props {
  googleEnabled: boolean;
  onNeedsTwoFactor: (email: string) => void;
  onSwitchToSignup: () => void;
  onForgotPassword: () => void;
}

export default function LoginForm({
  googleEnabled,
  onNeedsTwoFactor,
  onSwitchToSignup,
  onForgotPassword,
}: Props) {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await authApi.login({ identifier: identifier.trim(), password });
      onNeedsTwoFactor(res.email);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <h2>Welcome back</h2>
      <p className="subtitle">Sign in to continue your streak.</p>

      {error && <Alert kind="error">{error}</Alert>}

      <FormField
        label="Email or username"
        name="identifier"
        autoComplete="username"
        placeholder="you@example.com"
        value={identifier}
        onChange={setIdentifier}
        required
        disabled={busy}
      />

      <FormField
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        placeholder="••••••••"
        value={password}
        onChange={setPassword}
        required
        disabled={busy}
      />

      <div className="auth-row">
        <span />
        <button type="button" className="auth-link" onClick={onForgotPassword}>
          Forgot password?
        </button>
      </div>

      <button type="submit" className="btn btn-primary" disabled={busy || !identifier || !password}>
        {busy ? <span className="spinner" /> : null}
        {busy ? 'Signing in…' : 'Sign in'}
      </button>

      {googleEnabled && (
        <>
          <div className="divider">or continue with</div>
          <div className="google-btn-wrapper">
            <GoogleLogin
              onSuccess={async (cred) => {
                if (!cred.credential) return;
                setError(null);
                setBusy(true);
                try {
                  const res = await authApi.google({ id_token: cred.credential });
                  login(res);
                } catch (err) {
                  setError(err instanceof ApiError ? err.message : 'Google sign-in failed.');
                } finally {
                  setBusy(false);
                }
              }}
              onError={() => setError('Google sign-in was cancelled or failed.')}
              theme="filled_black"
              shape="pill"
              size="large"
              text="continue_with"
            />
          </div>
        </>
      )}

      <div className="auth-footer">
        New here?{' '}
        <button type="button" className="auth-link" onClick={onSwitchToSignup}>
          Create an account
        </button>
      </div>
    </form>
  );
}