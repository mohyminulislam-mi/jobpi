import { NextResponse } from 'next/server';
import { authProxy, readJson } from '../_proxy';

/** Body: { login (email or mobile), password, rememberMe? }. `email` is accepted for `login`. */
export async function POST(request: Request) {
  const body = await readJson(request);
  const login = body?.login ?? body?.email;
  if (typeof login !== 'string' || !login.trim() || typeof body?.password !== 'string' || !body.password) {
    return NextResponse.json({ success: false, message: 'Mobile/email and password are required.' }, { status: 400 });
  }
  return authProxy('/auth/login', { login: login.trim(), password: body.password, rememberMe: body.rememberMe === true }, request);
}
