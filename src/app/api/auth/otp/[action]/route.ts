import { NextResponse, type NextRequest } from 'next/server';
import { proxyToApi } from '@/lib/apiProxy';
import { authProxy, readJson } from '../../_proxy';

/** Login with a mobile code → jobfy-server `/api/auth/otp/<send|verify>`. verify puts the session in the cookie. */
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest, ctx: { params: Promise<{ action: string }> }) {
  const { action } = await ctx.params;
  if (action === 'send') return proxyToApi(request, 'auth/otp', ['send'], { optionalAuth: true });
  if (action !== 'verify') return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 });

  const body = await readJson(request);
  if (!body) return NextResponse.json({ success: false, message: 'Invalid request.' }, { status: 400 });
  return authProxy('/auth/otp/verify', { phone: body.phone, code: body.code, rememberMe: body.rememberMe === true }, request);
}
