import { NextResponse, type NextRequest } from 'next/server';
import { getSessionToken, setSessionCookie } from '@/lib/auth';
import { API_BASE } from '@/lib/server';

/**
 * Dashboard → jobfy-server proxy. `/api/dash/<path>` is sent on to
 * `<API_URL>/<path>` with the httpOnly session cookie as `Authorization: Bearer`,
 * so dashboard pages call the API without ever holding the token.
 * The server still checks the role and RBAC permission on every route.
 */

export const dynamic = 'force-dynamic';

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

async function forward(request: NextRequest, { params }: { params: { path: string[] } }) {
  if (!API_BASE) return badRequest('API_URL / NEXT_PUBLIC_API_URL is not configured', 500);

  const segments = params.path ?? [];
  if (segments.some((s) => !s || s === '.' || s === '..' || /[\\/]/.test(s))) {
    return badRequest('Invalid path');
  }

  const method = request.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  if (hasBody && !sameOrigin(request)) return badRequest('Cross-site request blocked', 403);

  const token = getSessionToken();
  if (!token) return badRequest('Session expired. Please sign in again.', 401);

  const headers = new Headers({ Authorization: `Bearer ${token}` });
  for (const name of REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  const url = `${API_BASE}/${segments.map(encodeURIComponent).join('/')}${request.nextUrl.search}`;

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
    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers: contentType ? { 'content-type': contentType } : undefined,
    });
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

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
