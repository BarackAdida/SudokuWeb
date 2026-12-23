import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AuthResponse, AuthUser } from '../types/auth';

export type { AuthUser };

export interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (data: AuthResponse) => void;
  logout: () => void;
}

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext<AuthContextValue | null>(null);

const USER_STORAGE_KEY = 'sudoku.auth.user';
const AUTH_TOKEN_KEY = 'auth_token';
const USER_ID_KEY = 'user_id';
const USERNAME_KEY = 'username';

function persistUser(user: AuthUser | null) {
  try {
    if (user) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      localStorage.setItem(AUTH_TOKEN_KEY, user.token);
      localStorage.setItem(USER_ID_KEY, String(user.user_id));
      localStorage.setItem(USERNAME_KEY, user.username);
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem(USER_ID_KEY);
      localStorage.removeItem(USERNAME_KEY);
    }
  } catch {
    // Ignore storage errors (private mode / quota).
  }
}

function readStored(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AuthUser;
      if (parsed && typeof parsed.token === 'string' && parsed.token) {
        return parsed;
      }
    }

    // Fallback: legacy sessions that only wrote auth_token + user_id + username.
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    const username = localStorage.getItem(USERNAME_KEY);
    const userIdRaw = localStorage.getItem(USER_ID_KEY);
    if (token && username && userIdRaw) {
      const user_id = Number(userIdRaw);
      if (Number.isFinite(user_id)) {
        return {
          token,
          user_id,
          player_id: '',
          username,
          has_pro: false,
          has_killer_access: false,
        } as AuthUser;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(readStored);

  useEffect(() => {
    persistUser(user);
  }, [user]);

  const login = useCallback((data: AuthResponse) => {
    const nextUser: AuthUser = {
      token: data.token,
      user_id: data.user_id,
      player_id: data.player_id,
      username: data.username,
      has_pro: data.has_pro,
      has_killer_access: data.has_killer_access,
    };
    // Write synchronously so apiFetch has the token immediately after redirect.
    persistUser(nextUser);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    persistUser(null);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token: user?.token ?? null,
      isAuthenticated: !!user,
      login,
      logout,
    }),
    [user, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}