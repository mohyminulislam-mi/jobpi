import 'server-only';
import type { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

/**
 * "Continue with Google": /api/auth/google/start → Google → /callback →
 * logged in, or /register/google to finish. jobfy-server swaps the code for
 * the account (it holds the client secret).
 */

/** state, nonce, PKCE verifier and where to go after; only for the trip to Google. */
export const GOOGLE_STATE_COOKIE = 'jobpi_google_state';
/** The signed ticket of a Google account that still has to finish. */
export const GOOGLE_TICKET_COOKIE = 'jobpi_google_ticket';

export interface GoogleState {
  state: string;
  nonce: string;
  verifier: string;
  next: string | null;
  role: 'student' | 'employer' | null;
}

export interface GoogleTicket {
  ticket: string;
  needs: 'signup' | 'link';
  email: string;
  name: string;
  next: string | null;
  role: 'student' | 'employer' | null;
}

const options = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  // Lax: Google's redirect back is a top-level GET, so the cookie comes along
  sameSite: 'lax' as const,
  path: '/',
  maxAge,
});

export function putCookie(res: NextResponse, name: string, value: GoogleState | GoogleTicket, maxAge: number): void {
  res.cookies.set(name, JSON.stringify(value), options(maxAge));
}

export function dropCookie(res: NextResponse, name: string): void {
  res.cookies.set(name, '', options(0));
}

async function readCookie<T>(name: string): Promise<T | null> {
  try {
    const value = JSON.parse((await cookies()).get(name)?.value ?? 'null');
    return value && typeof value === 'object' ? (value as T) : null;
  } catch {
    return null;
  }
}

export const readGoogleState = () => readCookie<GoogleState>(GOOGLE_STATE_COOKIE);
export const readGoogleTicket = () => readCookie<GoogleTicket>(GOOGLE_TICKET_COOKIE);

/**
 * The origin the visitor is on (behind a proxy `request.url` may say
 * localhost). A forged Host only makes Google refuse the redirect URI.
 */
export function siteOrigin(request: NextRequest): string {
  const host = request.headers.get('host');
  const proto = request.headers.get('x-forwarded-proto')?.split(',')[0].trim() || request.nextUrl.protocol.replace(':', '');
  return host ? `${proto}://${host}` : request.nextUrl.origin;
}

export const googleRedirectUri = (request: NextRequest) => `${siteOrigin(request)}/api/auth/google/callback`;
