import 'server-only';
import { NextResponse } from 'next/server';
import { setSessionCookie } from '@/lib/auth';
import { ApiError, apiJson, clientHeaders, isSameOrigin } from '@/lib/server';
import type { PublicUser } from '@/lib/types';

interface AuthResult {
  message?: string;
  token: string;
  expiresAt: number;
  user: PublicUser;
}

/**
 * Sends login / register to jobfy-server and keeps the returned token in the
 * httpOnly cookie. The token itself never goes to the browser.
 */
export async function authProxy(path: '/auth/login' | '/auth/register' | '/auth/otp/verify' | '/auth/google/finish', body: unknown, request: Request): Promise<NextResponse> {
  // Login CSRF: another site must not sign the visitor in to an account it chose.
  if (!isSameOrigin(request)) {
    return NextResponse.json({ success: false, message: 'Cross-site request blocked' }, { status: 403 });
  }
  try {
    const result = await apiJson<AuthResult>(path, { method: 'POST', body, headers: clientHeaders(request) });
    const res = NextResponse.json(
      { success: true, message: result.message, user: result.user },
      { status: path === '/auth/register' ? 201 : 200 },
    );
    setSessionCookie(res, result.token, result.expiresAt);
    return res;
  } catch (e) {
    if (e instanceof ApiError && e.status < 500) {
      return NextResponse.json({ success: false, message: e.message }, { status: e.status });
    }
    console.error(`${path} failed:`, e);
    return NextResponse.json(
      { success: false, message: 'Login service is unavailable. Please try again.' },
      { status: 502 },
    );
  }
}

/** Reads a JSON body; null when it isn't one. */
export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  const body = await request.json().catch(() => null);
  return body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
}
