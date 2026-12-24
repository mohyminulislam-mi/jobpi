import type { NextRequest } from 'next/server';
import { proxyToApi } from '@/lib/apiProxy';

/** Dashboard → jobfy-server: `/api/dash/<path>` → `<API_URL>/<path>` (see lib/apiProxy). */
export const dynamic = 'force-dynamic';

async function forward(request: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const params = await ctx.params;
  return proxyToApi(request, '', params.path);
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
