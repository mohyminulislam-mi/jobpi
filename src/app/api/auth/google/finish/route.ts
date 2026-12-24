import { NextResponse } from 'next/server';
import { dropCookie, GOOGLE_TICKET_COOKIE, readGoogleTicket } from '@/lib/googleAuth';
import { authProxy, readJson } from '../../_proxy';

/** Body: { role, phone } (new account) or { password } (connect an existing one). The ticket is in the httpOnly cookie. */
export async function POST(request: Request) {
  const [body, saved] = await Promise.all([readJson(request), readGoogleTicket()]);
  if (!body || !saved) {
    return NextResponse.json({ success: false, message: 'সময় শেষ — Google দিয়ে আবার শুরু করো।' }, { status: 400 });
  }
  const { role, phone, password } = body;
  const res = await authProxy('/auth/google/finish', { ticket: saved.ticket, role, phone, password }, request);
  if (res.ok) dropCookie(res, GOOGLE_TICKET_COOKIE);
  return res;
}
