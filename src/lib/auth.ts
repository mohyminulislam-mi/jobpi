import 'server-only';
import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';

/**
 * Site session = the jobfy-server token in an httpOnly cookie. The browser
 * never sees the token; Next reads it and sends it as `Authorization: Bearer`.
 * Login, register, logout and token checks all happen on the server.
 */
export const COOKIE_NAME = 'jobpi_token';

/** Next 15: the request cookies are async. */
export async function getSessionToken(): Promise<string | null> {
  return (await cookies()).get(COOKIE_NAME)?.value ?? null;
}

/** `expiresAt` (ms) comes from the server, so the cookie dies with the token. */
export function setSessionCookie(res: NextResponse, token: string, expiresAt: number): void {
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: new Date(expiresAt),
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}
