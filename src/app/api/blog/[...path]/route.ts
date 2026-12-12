import type { NextRequest } from 'next/server';
import { proxyToApi } from '@/lib/apiProxy';

/**
 * Career Blog → jobfy-server `/api/blog/<slug>/…`: comments (read / write /
 * delete) and like. The session token goes along when there is one; the
 * server decides which calls need a login.
 */
export const dynamic = 'force-dynamic';

type Ctx = { params: { path: string[] } };
const proxy = (request: NextRequest, { params }: Ctx) => proxyToApi(request, 'blog', params.path, { optionalAuth: true });

export const GET = proxy;
export const POST = proxy;
export const DELETE = proxy;
