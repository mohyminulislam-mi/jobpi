import { createHash, randomBytes } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { getAuthProviders } from '@/lib/authProviders';
import { GOOGLE_STATE_COOKIE, googleRedirectUri, putCookie, siteOrigin } from '@/lib/googleAuth';
import { safeNext } from '@/lib/safeNext';

export const dynamic = 'force-dynamic';

const random = () => randomBytes(32).toString('base64url');

/** GET ?next=&role= → Google's account chooser. */
export async function GET(request: NextRequest) {
  const { googleClientId } = await getAuthProviders();
  if (!googleClientId) return NextResponse.redirect(`${siteOrigin(request)}/login?error=google_off`);

  const role = request.nextUrl.searchParams.get('role');
  const state = {
    state: random(),
    nonce: random(),
    verifier: random(),
    next: safeNext(request.nextUrl.searchParams.get('next')),
    role: role === 'employer' || role === 'student' ? role : null,
  } as const;

  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: googleClientId,
    redirect_uri: googleRedirectUri(request),
    response_type: 'code',
    scope: 'openid email profile',
    state: state.state,
    nonce: state.nonce,
    code_challenge: createHash('sha256').update(state.verifier).digest('base64url'),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString();

  const res = NextResponse.redirect(url);
  putCookie(res, GOOGLE_STATE_COOKIE, state, 10 * 60);
  return res;
}
