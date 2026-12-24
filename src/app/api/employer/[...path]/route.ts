import type { NextRequest } from 'next/server';
import { proxyToApi } from '@/lib/apiProxy';

/** Logged-in employer → jobfy-server `/api/employer/*` (own company: jobs, applicants, internships). */
export const dynamic = 'force-dynamic';

async function forward(request: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const params = await ctx.params;
  return proxyToApi(request, 'employer', params.path);
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
