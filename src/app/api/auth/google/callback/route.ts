import { timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { setSessionCookie } from '@/lib/auth';
import {
  dropCookie,
  GOOGLE_STATE_COOKIE,
  GOOGLE_TICKET_COOKIE,
  googleRedirectUri,
  putCookie,
  readGoogleState,
  siteOrigin,
} from '@/lib/googleAuth';
import { safeNext } from '@/lib/safeNext';
import { ApiError, apiJson, clientHeaders } from '@/lib/server';

export const dynamic = 'force-dynamic';

type Result =
  | { needs?: undefined; token: string; expiresAt: number }
  | { needs: 'signup' | 'link'; ticket: string; email: string; name: string };

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Google sends the browser back here with ?code&state (or ?error). */
export async function GET(request: NextRequest) {
  const origin = siteOrigin(request);
  const params = request.nextUrl.searchParams;
  const saved = await readGoogleState();
  const next = safeNext(saved?.next);

  const fail = (error: string) => {
    const url = new URL('/login', origin);
    url.searchParams.set('error', error);
    if (next) url.searchParams.set('next', next);
    const res = NextResponse.redirect(url);
    dropCookie(res, GOOGLE_STATE_COOKIE);
    return res;
  };

  if (params.get('error')) return fail('google_cancelled');
  const code = params.get('code');
  // The state must be the one this browser started with (login CSRF)
  if (!code || typeof saved?.state !== 'string' || !same(params.get('state') ?? '', saved.state)) return fail('google_expired');

  let result: Result;
  try {
    result = await apiJson<Result>('/auth/google', {
      method: 'POST',
      body: { code, codeVerifier: saved.verifier, redirectUri: googleRedirectUri(request), nonce: saved.nonce },
      headers: clientHeaders(request),
    });
  } catch (e) {
    if (!(e instanceof ApiError) || e.status >= 500) console.error('Google login failed:', e);
    return fail(e instanceof ApiError && e.status === 403 ? 'google_blocked' : 'google_failed');
  }

  if (result.needs) {
    const res = NextResponse.redirect(new URL('/register/google', origin));
    const { ticket, needs, email, name } = result;
    putCookie(res, GOOGLE_TICKET_COOKIE, { ticket, needs, email, name, next, role: saved.role }, 15 * 60);
    dropCookie(res, GOOGLE_STATE_COOKIE);
    return res;
  }

  const res = NextResponse.redirect(new URL(next ?? '/', origin));
  setSessionCookie(res, result.token, result.expiresAt);
  dropCookie(res, GOOGLE_STATE_COOKIE);
  return res;
}
