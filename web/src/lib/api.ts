export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export function mediaUrl(gifUrl?: string | null): string | null {
  if (!gifUrl) return null;
  if (/^https?:\/\//i.test(gifUrl)) return gifUrl;
  return `${API_URL}${gifUrl.startsWith('/') ? gifUrl : `/${gifUrl}`}`;
}

export function isVideoMedia(gifUrl?: string | null): boolean {
  if (!gifUrl) return false;
  return /\.(mp4|webm)(\?|$)/i.test(gifUrl);
}

export type AuthSession = {
  accessToken: string;
  user: {
    id: string;
    email: string;
    role: 'root' | 'instructor' | 'student';
    tenantId: string | null;
    name: string;
  };
};

const TOKEN_KEY = 'titanbody_session';

export function getSession(): AuthSession | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(TOKEN_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export function setSession(session: AuthSession | null) {
  if (typeof window === 'undefined') return;
  if (!session) {
    localStorage.removeItem(TOKEN_KEY);
    return;
  }
  localStorage.setItem(TOKEN_KEY, JSON.stringify(session));
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const session = getSession();
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (session?.accessToken) {
    headers.set('Authorization', `Bearer ${session.accessToken}`);
  }
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(body || res.statusText);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export async function apiForm<T>(path: string, form: FormData): Promise<T> {
  const session = getSession();
  const headers = new Headers();
  if (session?.accessToken) {
    headers.set('Authorization', `Bearer ${session.accessToken}`);
  }
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers,
    body: form,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(body || res.statusText);
  }
  return res.json() as Promise<T>;
}

export async function login(email: string, password: string) {
  const session = await api<AuthSession>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setSession(session);
  return session;
}
