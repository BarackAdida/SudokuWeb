import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';         
import LoginForm from '../components/auth/LoginForm';
import SignupForm from '../components/auth/SignupForm';
import VerifyForm from '../components/auth/VerifyForm';
import ForgotPasswordForm from '../components/auth/ForgotPasswordForm';
import ResetPasswordForm from '../components/auth/ResetPasswordForm';
import Dashboard from './DashboardPage';                      

type Screen = 'login' | 'signup' | 'verify' | 'forgot' | 'reset';

export default function AuthGate({ googleEnabled }: { googleEnabled: boolean }) {
  const { user, isAuthenticated, logout } = useAuth();

  const [screen, setScreen] = useState<Screen>('login');
  const [verifyEmail, setVerifyEmail] = useState('');
  const [verifyMode, setVerifyMode] = useState<'login' | 'register'>('login');
  const [resetEmail, setResetEmail] = useState('');

  if (isAuthenticated && user) {
    return <Dashboard user={user} onLogout={logout} />;
  }

  return (
    <div className="auth-page">
      <div className="auth-bg" aria-hidden="true">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
        <div className="auth-orb auth-orb-3" />
      </div>

      <div className="auth-container">
        <div className="auth-brand">
          <div className="auth-logo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <path d="M9 3v18M15 3v18M3 9h18M3 15h18" />
            </svg>
          </div>
          <h1>SudokuStack</h1>
          <p>Solve. Compete. Repeat.</p>
        </div>

        <div className="auth-card">
          {screen === 'login' && (
            <LoginForm
              googleEnabled={googleEnabled}
              onNeedsTwoFactor={(email) => {
                setVerifyEmail(email);
                setVerifyMode('login');
                setScreen('verify');
              }}
              onSwitchToSignup={() => setScreen('signup')}
              onForgotPassword={() => setScreen('forgot')}
            />
          )}

          {screen === 'signup' && (
            <SignupForm
              googleEnabled={googleEnabled}
              onNeedsVerification={(email) => {
                setVerifyEmail(email);
                setVerifyMode('register');
                setScreen('verify');
              }}
              onSwitchToLogin={() => setScreen('login')}
            />
          )}

          {screen === 'verify' && (
            <VerifyForm
              email={verifyEmail}
              mode={verifyMode}
              onBack={() => setScreen(verifyMode === 'register' ? 'signup' : 'login')}
            />
          )}

          {screen === 'forgot' && (
            <ForgotPasswordForm
              onEmailSent={(email) => {
                setResetEmail(email);
                setScreen('reset');
              }}
              onBack={() => setScreen('login')}
            />
          )}

          {screen === 'reset' && (
            <ResetPasswordForm
              email={resetEmail}
              onSuccess={() => setScreen('login')}
              onBack={() => setScreen('forgot')}
            />
          )}
        </div>
      </div>
    </div>
  );
}