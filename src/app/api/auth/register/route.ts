import { NextResponse } from 'next/server';
import { authProxy, readJson } from '../_proxy';

/**
 * Body: { name, email, phone, password, role?: 'student' | 'employer' }.
 * jobfy-server validates and never creates staff accounts here.
 */
export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return NextResponse.json({ success: false, message: 'Invalid request.' }, { status: 400 });
  const { name, email, phone, password } = body;
  return authProxy('/auth/register', {
    name,
    email,
    phone,
    password,
    role: body.role === 'employer' ? 'employer' : 'student',
  }, request);
}
