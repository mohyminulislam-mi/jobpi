import type { NextRequest } from 'next/server';
import { proxyToApi } from '@/lib/apiProxy';

/**
 * Career Blog → jobfy-server `/api/blog/<slug>/…`: comments (read / write /
 * delete) and like. The session token goes along when there is one; the
 * server decides which calls need a login.
 */
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ path: string[] }> };
const proxy = async (request: NextRequest, { params }: Ctx) => proxyToApi(request, 'blog', (await params).path, { optionalAuth: true });

export const GET = proxy;
export const POST = proxy;
export const DELETE = proxy;
