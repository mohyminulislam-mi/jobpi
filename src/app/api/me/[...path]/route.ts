import type { NextRequest } from 'next/server';
import { proxyToApi } from '@/lib/apiProxy';

/**
 * Logged-in user → jobfy-server `/api/me/*` (bookmarks; for students also own
 * profile, photo, CV and applications).
 * `/api/me/counts` is its own route and wins over this one.
 */
export const dynamic = 'force-dynamic';

async function forward(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return proxyToApi(request, 'me', (await params).path);
}

export { forward as GET, forward as POST, forward as PUT, forward as DELETE };
