import { NextResponse, type NextRequest } from 'next/server';

/**
 * Logged-in areas: no session cookie → /login?next=<where you were going>.
 * This only checks the cookie is there; the (app) layout asks jobfy-server
 * whether the token is still valid. Role checks (/employer, /dashboard) come
 * with their steps.
 */
const COOKIE_NAME = 'jobpi_token'; // same as lib/auth.ts (server-only, so not imported here)

export function middleware(request: NextRequest) {
  if (request.cookies.has(COOKIE_NAME)) return NextResponse.next();

  const login = new URL('/login', request.url);
  login.searchParams.set('next', request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: [
    '/messages/:path*',
    '/notifications/:path*',
    '/applications/:path*',
    '/profile/:path*',
    '/settings/:path*',
    '/onboarding/:path*',
    '/ai/:path*',
    '/jobs/:slug/apply',
    '/employer/:path*',
  ],
};
