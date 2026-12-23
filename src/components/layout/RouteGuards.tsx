import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';

import AuthPage from '../../pages/AuthPage';
import PublicLayout from './PublicLayout';
import { useAuthedUser } from '../../hooks/useAuthedUser';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

export function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuthedUser();
  if (!isAuthenticated) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function AuthGate() {
  const { isAuthenticated } = useAuthedUser();
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return (
    <PublicLayout>
      <AuthPage googleEnabled={Boolean(GOOGLE_CLIENT_ID)} />
    </PublicLayout>
  );
}