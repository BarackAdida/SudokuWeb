import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';

import AuthPage from '../../pages/AuthPage';
import LandingPage from '../../pages/LandingPage';
import PublicLayout from './PublicLayout';
import { useAuthedUser } from '../../hooks/useAuthedUser';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

type AuthScreen = 'login' | 'signup' | 'verify' | 'forgot' | 'reset';

export function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuthedUser();
  if (!isAuthenticated) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function AuthGate({
  initialScreen = 'login',
}: {
  initialScreen?: AuthScreen;
}) {
  const { isAuthenticated } = useAuthedUser();

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  return (
    <PublicLayout>
      <AuthPage
        key={initialScreen}
        initialScreen={initialScreen}
        googleEnabled={Boolean(GOOGLE_CLIENT_ID)}
      />
    </PublicLayout>
  );
}

export function LandingGate() {
  const { isAuthenticated } = useAuthedUser();

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  return (
    <PublicLayout>
      <LandingPage />
    </PublicLayout>
  );
}