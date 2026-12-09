import { NextResponse } from 'next/server';
import { clearSessionCookie, getSessionToken } from '@/lib/auth';
import { apiJson } from '@/lib/server';

/** Revokes the token on the server (all devices of this account), then clears the cookie. */
export async function POST() {
  const token = getSessionToken();
  if (token) {
    // Already-invalid tokens fail here; the cookie is cleared either way.
    await apiJson('/auth/logout', { method: 'POST', token }).catch(() => undefined);
  }
  const res = NextResponse.json({ success: true, message: 'Logged out successfully.' });
  clearSessionCookie(res);
  return res;
}
