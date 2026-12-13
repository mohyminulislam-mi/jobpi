import { NextResponse, type NextRequest } from 'next/server';
import { API_BASE, clientHeaders } from '@/lib/server';

/**
 * Ad tracking (README §7) → jobfy-server `/api/ads/:id/<event>`.
 *  - POST /api/ads/:id/view  { slotId }   AdSlot reports an on-screen view.
 *  - GET  /api/ads/:id/click?slot=J-01   the ad's link: counts the click, then
 *    redirects to the campaign URL stored on the server (never one from the
 *    request, so this is not an open redirect).
 * The visitor's IP / user agent go along so the server can drop bots and repeats.
 */
export const dynamic = 'force-dynamic';

const ID_RE = /^[\w-]{1,40}$/;
const SLOT_RE = /^[A-Z]-\d{2}$/;

function sameSite(request: NextRequest): boolean {
  try {
    return new URL(request.headers.get('origin') ?? '').host === request.headers.get('host');
  } catch {
    return false;
  }
}

function upstream(request: NextRequest, id: string, event: 'view' | 'click', slotId: string) {
  return fetch(`${API_BASE}/ads/${encodeURIComponent(id)}/${event}`, {
    method: 'POST',
    headers: { ...clientHeaders(request), 'Content-Type': 'application/json' },
    body: JSON.stringify({ slotId }),
    cache: 'no-store',
  });
}

export async function POST(
  request: NextRequest,
  props: { params: Promise<{ id: string; event: string }> }
) {
  const params = await props.params;
  if (params.event !== 'view' || !ID_RE.test(params.id) || !API_BASE) return new NextResponse(null, { status: 404 });
  // Only this site's pages report views
  if (!sameSite(request)) return new NextResponse(null, { status: 403 });
  const body = (await request.json().catch(() => null)) as { slotId?: unknown } | null;
  const slotId = typeof body?.slotId === 'string' ? body.slotId.toUpperCase() : '';
  if (!SLOT_RE.test(slotId)) return new NextResponse(null, { status: 400 });
  try {
    const res = await upstream(request, params.id, 'view', slotId);
    return new NextResponse(null, { status: res.ok ? 204 : res.status });
  } catch {
    return new NextResponse(null, { status: 502 });
  }
}

export async function GET(
  request: NextRequest,
  props: { params: Promise<{ id: string; event: string }> }
) {
  const params = await props.params;
  const home = new URL('/', request.url);
  if (params.event !== 'click' || !ID_RE.test(params.id) || !API_BASE) return NextResponse.redirect(home, 302);
  const slot = (request.nextUrl.searchParams.get('slot') ?? '').toUpperCase();
  let target: string | null = null;
  try {
    const res = await upstream(request, params.id, 'click', SLOT_RE.test(slot) ? slot : '');
    const json = (await res.json().catch(() => null)) as { data?: { url?: unknown } } | null;
    if (res.ok && typeof json?.data?.url === 'string') target = json.data.url;
  } catch {
    /* API down: send the visitor home rather than an error page */
  }
  // Campaign URLs are https:// (admin form) or an internal path (house / seed ads)
  const ok = target && (/^https?:\/\/[^\s]+$/i.test(target) || /^\/(?![/\\])/.test(target));
  const res = NextResponse.redirect(ok ? new URL(target as string, request.url) : home, 302);
  res.headers.set('Cache-Control', 'no-store');
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
}
