import { useState, type FormEvent } from 'react';
import { authApi, ApiError } from '../../api/auth';             
import Alert from '../ui/Alert';                                
import FormField from '../ui/FormField';                       
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../../hooks/useAuth';    

interface Props {
  googleEnabled: boolean;
  onNeedsVerification: (email: string) => void;
  onSwitchToLogin: () => void;
}

export default function SignupForm({ googleEnabled, onNeedsVerification, onSwitchToLogin }: Props) {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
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
      const res = await authApi.register({
        username: username.trim(),
        email: email.trim(),
        password1: password,
        password2,
      });

      if (res.token) {
        login({
          message: res.message,
          token: res.token,
          user_id: res.user_id,
          player_id: res.player_id,
          username: res.username,
        });
        return;
      }

      onNeedsVerification(email.trim());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <h2>Create your account</h2>
      <p className="subtitle">Earn 35 Sudocoins just for joining.</p>

      {error && <Alert kind="error">{error}</Alert>}

      <FormField
        label="Username"
        name="username"
        autoComplete="username"
        placeholder="puzzle_master"
        value={username}
        onChange={setUsername}
        required
        disabled={busy}
        hint="3–24 characters. Letters, numbers, dots, underscores, hyphens."
      />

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

      <FormField
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        placeholder="••••••••"
        value={password}
        onChange={setPassword}
        required
        disabled={busy}
        hint="At least 8 characters."
      />

      <FormField
        label="Confirm password"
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
        disabled={busy || !username || !email || !password || !password2}
      >
        {busy ? <span className="spinner" /> : null}
        {busy ? 'Creating account…' : 'Create account'}
      </button>

      {googleEnabled && (
        <>
          <div className="divider">or sign up with</div>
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
                  setError(err instanceof ApiError ? err.message : 'Google sign-up failed.');
                } finally {
                  setBusy(false);
                }
              }}
              onError={() => setError('Google sign-up was cancelled or failed.')}
              theme="filled_black"
              shape="pill"
              size="large"
              text="signup_with"
            />
          </div>
        </>
      )}

      <div className="auth-footer">
        Already have an account?{' '}
        <button type="button" className="auth-link" onClick={onSwitchToLogin}>
          Sign in
        </button>
      </div>
    </form>
  );
}