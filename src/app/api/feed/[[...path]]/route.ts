import type { NextRequest } from 'next/server';
import { proxyToApi } from '@/lib/apiProxy';

/**
 * Social Feed reads → jobfy-server `/api/feed/*` (load more, tab switch,
 * comments). Public: the session token goes along when there is one, so the
 * viewer's reacted / saved / voted state comes back. Writes are /api/me/posts.
 */
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, props: { params: Promise<{ path?: string[] }> }) {
 const params = await props.params;
 return proxyToApi(request, 'feed', params.path ?? [], { optionalAuth: true });
}
