import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { getSessionToken, setSessionCookie } from '@/lib/auth';
import { API_BASE, clientHeaders } from '@/lib/server';

/**
 * Browser → jobfy-server proxy for logged-in calls. `/api/<route>/<path>` is
 * sent on to `<API_URL>/<prefix>/<path>` with the httpOnly session cookie as
 * `Authorization: Bearer`, so client code calls the API without ever holding
 * the token. The server still checks the role (and RBAC) on every route.
 * Used by /api/dash (dashboard, prefix ''), /api/me (own data) and /api/employer.
 */

// Headers worth passing on in each direction. Cookies never go upstream.
const REQUEST_HEADERS = ['content-type', 'accept'];

function badRequest(message: string, status = 400) {
  return NextResponse.json({ success: false, message }, { status });
}

// Writes must come from this site: the cookie is SameSite=Lax, and this check
// also stops another site's form from posting here.
function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).host === request.headers.get('host');
  } catch {
    return false;
  }
}

/** `optionalAuth`: public reads (feed) go through without a session too, just without the token. */
export async function proxyToApi(
  request: NextRequest,
  prefix: string,
  segments: string[] = [],
  { optionalAuth = false }: { optionalAuth?: boolean } = {},
) {
  if (!API_BASE) return badRequest('API_URL / NEXT_PUBLIC_API_URL is not configured', 500);

  if (segments.some((s) => !s || s === '.' || s === '..' || /[\\/]/.test(s))) {
    return badRequest('Invalid path');
  }

  const method = request.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  if (hasBody && !sameOrigin(request)) return badRequest('Cross-site request blocked', 403);

  const token = getSessionToken();
  if (!token && !optionalAuth) return badRequest('Session expired. Please sign in again.', 401);

  // The visitor's IP / user agent: per-network limits (contact form) and the session list.
  const headers = new Headers({ ...clientHeaders(request), ...(token ? { Authorization: `Bearer ${token}` } : {}) });
  for (const name of REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  const path = [prefix, ...segments.map(encodeURIComponent)].filter(Boolean).join('/');
  const url = `${API_BASE}/${path}${request.nextUrl.search}`;

  let upstream: Response;
  try {
    upstream = await fetch(url, {
      method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      cache: 'no-store',
    });
  } catch {
    return badRequest('API server is unavailable. Please try again.', 502);
  }

  const contentType = upstream.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    // CSV exports etc.: keep the download filename
    const out: Record<string, string> = {};
    if (contentType) out['content-type'] = contentType;
    const disposition = upstream.headers.get('content-disposition');
    if (disposition) out['content-disposition'] = disposition;
    return new NextResponse(upstream.body, { status: upstream.status, headers: out });
  }

  const data = await upstream.json().catch(() => ({}));

  // A new token (password change) goes into the cookie, not to the browser.
  if (data && typeof data.token === 'string' && Number.isFinite(data.expiresAt)) {
    const { token: fresh, ...rest } = data;
    const res = NextResponse.json(rest, { status: upstream.status });
    setSessionCookie(res, fresh, data.expiresAt);
    return res;
  }

  return NextResponse.json(data, { status: upstream.status });
}

