import { useAuth } from './useAuth';

const TOKEN_KEY = 'auth_token';

export function useAuthedUser(): {
  isAuthenticated: boolean;
  user: unknown;
  logout: () => void;
} {
  const auth = useAuth() as unknown as {
    isAuthenticated?: boolean;
    user?: unknown;
    token?: string | null;
    logout?: () => void;
  };

  const storedToken =
    typeof window !== 'undefined' ? window.localStorage.getItem(TOKEN_KEY) : null;

  const isAuthenticated =
    auth.isAuthenticated ?? Boolean(auth.user ?? auth.token ?? storedToken);

  const logout =
    auth.logout ??
    (() => {
      window.localStorage.removeItem(TOKEN_KEY);
      window.localStorage.removeItem('user_id');
      window.localStorage.removeItem('username');
      window.location.href = '/';
    });

  return { isAuthenticated, user: auth.user ?? null, logout };
}