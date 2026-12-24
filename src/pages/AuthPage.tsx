import { useState } from 'react';
import LoginForm from '../components/auth/LoginForm';
import SignupForm from '../components/auth/SignupForm';
import VerifyForm from '../components/auth/VerifyForm';
import ForgotPasswordForm from '../components/auth/ForgotPasswordForm';
import ResetPasswordForm from '../components/auth/ResetPasswordForm';

type Screen = 'login' | 'signup' | 'verify' | 'forgot' | 'reset';

interface AuthPageProps {
  googleEnabled: boolean;
  initialScreen?: Screen;
}

export default function AuthPage({
  googleEnabled,
  initialScreen = 'login',
}: AuthPageProps) {
  const [screen, setScreen] = useState<Screen>(initialScreen);
  const [verifyEmail, setVerifyEmail] = useState('');
  const [verifyMode, setVerifyMode] = useState<'login' | 'register'>('login');
  const [resetEmail, setResetEmail] = useState('');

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