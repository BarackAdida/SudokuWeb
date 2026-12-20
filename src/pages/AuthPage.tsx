import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import LoginForm from '../components/auth/LoginForm';
import SignupForm from '../components/auth/SignupForm';
import VerifyForm from '../components/auth/VerifyForm';
import ForgotPasswordForm from '../components/auth/ForgotPasswordForm';
import ResetPasswordForm from '../components/auth/ResetPasswordForm';
import Dashboard from './DashboardPage';

type Screen = 'login' | 'signup' | 'verify' | 'forgot' | 'reset';

function initialScreenFromPath(): Screen {
  const path = window.location.pathname;
  if (path === '/signup') return 'signup';
  if (path === '/reset-password' || path === '/forgot-password') return 'forgot';
  return 'login';
}

export default function AuthPage({ googleEnabled }: { googleEnabled: boolean }) {
  const { user, isAuthenticated, logout } = useAuth();

  const [screen, setScreen] = useState<Screen>(initialScreenFromPath);
  const [verifyEmail, setVerifyEmail] = useState('');
  const [verifyMode, setVerifyMode] = useState<'login' | 'register'>('login');
  const [resetEmail, setResetEmail] = useState('');

  useEffect(() => {
    const onPop = () => setScreen(initialScreenFromPath());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Update URL to /dashboard once authenticated
  useEffect(() => {
    if (
      isAuthenticated &&
      window.location.pathname !== '/dashboard' &&
      window.location.pathname !== '/privacy-policy'
    ) {
      window.history.replaceState({}, '', '/dashboard');
    }
  }, [isAuthenticated]);

  function navigate(next: Screen, url: string) {
    setScreen(next);
    window.history.pushState({}, '', url);
  }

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
            <img src="/sudokustack-icon.png" alt="SudokuStack logo" />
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
              onSwitchToSignup={() => navigate('signup', '/signup')}
              onForgotPassword={() => navigate('forgot', '/reset-password')}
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
              onSwitchToLogin={() => navigate('login', '/login')}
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
              onBack={() => navigate('login', '/login')}
            />
          )}

          {screen === 'reset' && (
            <ResetPasswordForm
              email={resetEmail}
              onSuccess={() => navigate('login', '/login')}
              onBack={() => setScreen('forgot')}
            />
          )}
        </div>
      </div>
    </div>
  );
}