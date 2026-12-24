import 'server-only';
import { cache } from 'react';
import { getSessionToken } from '@/lib/auth';
import { TECHNOLOGY_BY_KEY } from '@/lib/constants';
import { getCompany, getMyProfile } from '@/lib/db';
import { ApiError, apiJson } from '@/lib/server';
import type { CandidateProfile, Company, PublicUser, Role } from '@/lib/types';

export type { Role };

/** What the Navbar needs to know about the logged-in user. */
export interface NavUser {
  id: string;
  name: string;
  role: Role;
  /** Under the name: "Diploma · Civil" (student), company name (employer), "Admin". */
  subtitle?: string;
  /** Employers: the avatar shows the company (design 23). */
  company?: { name: string; initials: string; color: Company['color'] };
}

/** `/api/auth/me` user → PublicUser (server sends null where the type has optional). */
type MeUser = Omit<PublicUser, 'companyId' | 'username'> & { companyId: string | null; username: string | null };
const toPublicUser = (u: MeUser): PublicUser => ({
  ...u,
  username: u.username ?? '',
  companyId: u.companyId ?? undefined,
});

/**
 * The logged-in user, checked by jobfy-server on every request (so a banned
 * account or a logout on another device takes effect at once). Null when
 * logged out or the token is no longer valid. Cached per request.
 */
export const getSessionUser = cache(async (): Promise<PublicUser | null> => {
  const token = await getSessionToken();
  if (!token) return null;
  try {
    const { user } = await apiJson<{ user: MeUser }>('/auth/me', { token });
    return user.status === 'banned' ? null : toPublicUser(user);
  } catch (e) {
    if (e instanceof ApiError && [401, 403, 404].includes(e.status)) return null;
    throw e;
  }
});

export interface Viewer {
  user: PublicUser;
  /** Students only, null before onboarding. */
  profile: CandidateProfile | null;
}

/** For pages that personalise content (match %, saved jobs, profile card). */
export async function getViewer(): Promise<Viewer | null> {
  const user = await getSessionUser();
  if (!user) return null;
  return { user, profile: user.role === 'student' ? await getOwnProfile() : null };
}

/** The logged-in student's own full profile (roll, CV…); null before onboarding. */
async function getOwnProfile(): Promise<CandidateProfile | null> {
  const token = await getSessionToken();
  return token ? (await getMyProfile(token)).profile : null;
}

/** The viewer's profile with dob, as matchProfile() wants it. Null for non-students. */
export async function getMatchProfile(): Promise<(CandidateProfile & { dob: string | null }) | null> {
  const viewer = await getViewer();
  return viewer?.profile ? { ...viewer.profile, dob: viewer.user.dob } : null;
}

/** Reads the auth cookie in a Server Component / layout. Null when logged out. */
export async function getCurrentUser(): Promise<NavUser | null> {
  const user = await getSessionUser();
  if (!user) return null;

  let subtitle: string | undefined;
  let company: NavUser['company'];
  if (user.role === 'student') {
    // Only the subtitle depends on it: a profile hiccup must not break the Navbar.
    const profile = await getOwnProfile().catch(() => null);
    subtitle = profile ? `Diploma · ${TECHNOLOGY_BY_KEY[profile.technology].label}` : 'Diploma';
  } else if (user.role === 'employer') {
    const c = user.companyId ? await getCompany(user.companyId) : null;
    subtitle = c?.name;
    company = c ? { name: c.name, initials: c.initials, color: c.color } : undefined;
  } else {
    subtitle = user.role === 'admin' ? 'Admin' : 'Staff';
  }

  return { id: user.id, name: user.name, role: user.role, subtitle, company };
}
