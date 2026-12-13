import { NextResponse } from 'next/server';
import { clearSessionCookie, getSessionToken } from '@/lib/auth';
import { apiJson } from '@/lib/server';

/** Ends this device's session on the server, then clears the cookie (other devices stay logged in). */
export async function POST() {
  const token = (await getSessionToken());
  if (token) {
    // Already-invalid tokens fail here; the cookie is cleared either way.
    await apiJson('/auth/logout', { method: 'POST', token }).catch(() => undefined);
  }
  const res = NextResponse.json({ success: true, message: 'Logged out successfully.' });
  clearSessionCookie(res);
  return res;
}
