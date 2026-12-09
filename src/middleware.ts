import { NextResponse, type NextRequest } from 'next/server';

/**
 * Logged-in areas: no session cookie → the login page, with ?next=<where you
 * were going> on the site. This only checks the cookie is there; the layouts
 * ask jobfy-server whether the token is still valid and check the role
 * ((app) layout, dashboard/layout.jsx → admin / manager only).
 */
const COOKIE_NAME = 'jobpi_token'; // same as lib/auth.ts (server-only, so not imported here)

export function middleware(request: NextRequest) {
  if (request.cookies.has(COOKIE_NAME)) return NextResponse.next();

  if (request.nextUrl.pathname.startsWith('/dashboard')) {
    return NextResponse.redirect(new URL('/dashboard-login', request.url));
  }

  const login = new URL('/login', request.url);
  login.searchParams.set('next', request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: [
    '/dashboard',
    '/dashboard/:path*',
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
