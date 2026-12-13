import { NextResponse, type NextRequest } from 'next/server';
import { proxyToApi } from '@/lib/apiProxy';

/** Forgot password (Step 24) → jobfy-server `/api/auth/password/<forgot|reset>`. No session needed. */
export const dynamic = 'force-dynamic';

const ACTIONS = new Set(['forgot', 'reset']);

export async function POST(request: NextRequest, props: { params: Promise<{ action: string }> }) {
  const params = await props.params;
  if (!ACTIONS.has(params.action)) return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 });
  return proxyToApi(request, 'auth/password', [params.action], { optionalAuth: true });
}
