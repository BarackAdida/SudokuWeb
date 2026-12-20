const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api').replace(/\/$/, '');

export interface AuthResponse {
  message: string;
  token: string;
  user_id: number;
  player_id: string;
  username: string;
  guest_claim?: unknown;
  has_pro?: boolean;
  has_killer_access?: boolean;
}

export interface LoginStep1Response {
  requires_2fa: true;
  email: string;
  message: string;
}

export interface RegisterResponse {
  message: string;
  user_id: number;
  player_id: string;
  username: string;
  requires_verification?: boolean;
  token?: string;
  email_verification?: string;
}

export class ApiError extends Error {
  status: number;
  data: unknown;
  constructor(message: string, status: number, data: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

function flattenErrors(data: Record<string, unknown>): string | null {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(data)) {
    if (Array.isArray(value)) {
      parts.push(`${prettyKey(key)}: ${value.join(' ')}`);
    } else if (typeof value === 'string') {
      parts.push(key === 'error' || key === 'detail' ? value : `${prettyKey(key)}: ${value}`);
    }
  }
  return parts.length ? parts.join('. ') : null;
}

function prettyKey(key: string): string {
  return key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

async function postJson<T>(path: string, body: unknown, token?: string): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Token ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Network error. Check your connection and try again.', 0, null);
  }

  const data: Record<string, unknown> = await res.json().catch(() => ({}));

  if (!res.ok) {
    const message =
      (typeof data.error === 'string' && data.error) ||
      (typeof data.detail === 'string' && data.detail) ||
      flattenErrors(data) ||
      `Request failed (${res.status})`;
    throw new ApiError(message, res.status, data);
  }

  return data as T;
}

export const authApi = {
  register: (payload: {
    username: string;
    email: string;
    password1: string;
    password2: string;
  }) => postJson<RegisterResponse>('/authentication/register/', payload),

  verifyEmail: (payload: { email: string; code: string }) =>
    postJson<AuthResponse>('/authentication/verify-email/', payload),

  login: (payload: { identifier: string; password: string }) =>
    postJson<LoginStep1Response>('/authentication/login/', payload),

  loginVerify: (payload: { email: string; code: string }) =>
    postJson<AuthResponse>('/authentication/login-verify/', payload),

  google: (payload: { id_token: string }) =>
    postJson<AuthResponse>('/authentication/google/', payload),

  forgotPassword: (payload: { email: string }) =>
    postJson<{ message: string; email_delivery?: string }>(
      '/authentication/forgot-password/',
      payload,
    ),

  resetPassword: (payload: { email: string; code: string; new_password: string }) =>
    postJson<{ message: string }>('/authentication/reset-password/', payload),
};