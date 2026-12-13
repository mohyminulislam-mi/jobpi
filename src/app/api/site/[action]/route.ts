import { NextResponse, type NextRequest } from 'next/server';
import { proxyToApi } from '@/lib/apiProxy';

/**
 * Public site forms → jobfy-server `/api/site/<action>`: the Contact form and
 * the blog Newsletter. Login is optional (a logged-in sender is linked).
 */
export const dynamic = 'force-dynamic';

const ACTIONS = new Set(['contact', 'newsletter']);

export async function POST(request: NextRequest, props: { params: Promise<{ action: string }> }) {
 const params = await props.params;
 if (!ACTIONS.has(params.action)) return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 });
 return proxyToApi(request, 'site', [params.action], { optionalAuth: true });
}
