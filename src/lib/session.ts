import 'server-only';
import { cookies } from 'next/headers';
import { COOKIE_NAME, verifyToken } from '@/lib/auth';

export type Role = 'student' | 'employer' | 'admin';

/** What the Navbar needs to know about the logged-in user. */
export interface NavUser {
  id: string;
  name: string;
  role: Role;
  /** "Diploma · Civil" under the name. Filled from the profile in Step 2. */
  subtitle?: string;
}

/** Reads the auth cookie in a Server Component / layout. Null when logged out. */
export function getCurrentUser(): NavUser | null {
  const token = cookies().get(COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload) return null;
  // Role is not in the JWT yet; Step 2 (data model) adds it.
  return { id: payload.id, name: payload.name, role: 'student' };
}
