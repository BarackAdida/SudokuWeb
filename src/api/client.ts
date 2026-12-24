const API_BASE_URL = (
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ||
  'https://sudokustalk.fly.dev/api'
).replace(/\/+$/, '');

const TOKEN_STORAGE_KEY = 'auth_token';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/* ---------- GET cache + in-flight dedupe ---------- */
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const getCache = new Map<string, { data: unknown; ts: number }>();
const inFlight = new Map<string, Promise<unknown>>();

/** Clear cached GET responses. Call on login/logout. */
export function clearApiCache(): void {
  getCache.clear();
  inFlight.clear();
}

function handleUnauthorized(): void {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    /* ignore */
  }
  window.location.href = '/';
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();

  const headers = new Headers(options.headers);
  if (options.body) headers.set('Content-Type', 'application/json');

  const token =
    typeof window !== 'undefined'
      ? window.localStorage.getItem(TOKEN_STORAGE_KEY)
      : null;
  if (token) headers.set('Authorization', `Token ${token}`);

  const normalized = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalized}`;

  if (method === 'GET') {
    const cached = getCache.get(url);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return cached.data as T;
    }
    const pending = inFlight.get(url);
    if (pending) return pending as Promise<T>;
  } else {
    getCache.clear();
  }

  const run = async (): Promise<T> => {
    const res = await fetch(url, { ...options, headers });

    if (!res.ok) {
      let detail = res.statusText;
      try {
        const body = await res.json();
        detail =
          body.message || body.error || body.detail || JSON.stringify(body);
      } catch {
        /* ignore */
      }
      if (res.status === 401) handleUnauthorized();
      throw new ApiError(res.status, detail);
    }

    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  };

  if (method === 'GET') {
    const promise = run();
    inFlight.set(url, promise);
    try {
      const data = await promise;
      getCache.set(url, { data, ts: Date.now() });
      return data;
    } finally {
      inFlight.delete(url);
    }
  }

  return run();
}

export { API_BASE_URL };