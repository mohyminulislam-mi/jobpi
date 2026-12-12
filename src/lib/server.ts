import 'server-only';

/**
 * Server-side client for jobfy-server (README 2.2). Only db.ts, session.ts
 * and the auth routes call it; pages and routes use their helpers.
 * Pass `token` (the httpOnly cookie) for calls that need the logged-in user.
 */

const API_URL = (process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/+$/, '');

/** jobfy-server base URL (…/api), '' when not configured. */
export const API_BASE = API_URL;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type Query = Record<string, string | number | boolean | null | undefined>;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  query?: Query;
  body?: unknown;
  /** Session token → Authorization: Bearer. */
  token?: string | null;
  /** Extra request headers (login: the visitor's user agent / IP for the session list). */
  headers?: Record<string, string>;
}

function url(path: string, query?: Query): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  }
  const s = qs.toString();
  return `${API_URL}${path}${s ? `?${s}` : ''}`;
}

/**
 * Calls the API and returns the whole JSON body (auth routes answer with
 * `{ success, token, user }` instead of `data`). Throws ApiError on any failure.
 */
export async function apiJson<T>(path: string, { method = 'GET', query, body, token, headers: extra }: RequestOptions = {}): Promise<T> {
  if (!API_URL) throw new ApiError('API_URL / NEXT_PUBLIC_API_URL is not configured', 500);

  const headers: Record<string, string> = { ...extra };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(url(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
    });
  } catch (e) {
    throw new ApiError(`API unreachable (${API_URL}): ${(e as Error).message}`, 503);
  }

  const json = (await res.json().catch(() => null)) as ({ success?: boolean; message?: string } & T) | null;
  if (!res.ok || !json?.success) {
    throw new ApiError(json?.message ?? `API ${method} ${path} failed (${res.status})`, res.status);
  }
  return json;
}

/**
 * Writes must come from this site's own pages: the browser always sends
 * Origin on a cross-site POST, so another site's form or fetch is refused
 * (login CSRF, and writes through the proxy). No Origin → refused too.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).host === request.headers.get('host');
  } catch {
    return false;
  }
}

/**
 * The visitor's IP. The FIRST X-Forwarded-For entry is whatever the browser
 * sent (anyone can rotate it to dodge per-IP limits), so it is never used:
 * X-Real-IP (set by Vercel / nginx `proxy_set_header X-Real-IP $remote_addr`)
 * first, else the LAST X-Forwarded-For entry, the one our own proxy added.
 */
function visitorIp(request: Request): string | null {
  const real = request.headers.get('x-real-ip')?.trim();
  if (real) return real;
  const hops = request.headers.get('x-forwarded-for')?.split(',').map((s) => s.trim()).filter(Boolean);
  return hops?.length ? hops[hops.length - 1] : null;
}

/**
 * The browser behind a request, for jobfy-server's session list ("Chrome ·
 * Windows"): Next calls the API server-to-server, so it passes them on.
 */
export function clientHeaders(request: Request): Record<string, string> {
  const out: Record<string, string> = {};
  const ua = request.headers.get('user-agent');
  const ip = visitorIp(request);
  if (ua) out['X-Client-UA'] = ua.slice(0, 400);
  if (ip) out['X-Client-IP'] = ip.slice(0, 64);
  // Lets jobfy-server trust X-Client-IP for its per-IP limits (same value on both servers)
  if (process.env.PROXY_SECRET) out['X-Proxy-Secret'] = process.env.PROXY_SECRET;
  return out;
}

/** Calls the API and returns its `data`. Throws ApiError on any failure. */
export async function api<T>(path: string, options?: RequestOptions): Promise<T> {
  return (await apiJson<{ data: T }>(path, options)).data;
}

/** Like api(), but a 404 returns null (lookup by id / slug). */
export async function apiOrNull<T>(path: string, options?: RequestOptions): Promise<T | null> {
  try {
    return await api<T>(path, options);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}
