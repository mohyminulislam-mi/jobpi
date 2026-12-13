import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AlertTriangle, ChevronRight, Eye } from 'lucide-react';
import { Container } from '@/components/site/Container';
import { EditProfileApp } from '@/components/profile/EditProfileApp';
import { isEditSection } from '@/components/profile/sections';
import { getSessionToken } from '@/lib/auth';
import { getMyProfile } from '@/lib/db';
import { getSessionUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Edit Profile | jobpi', robots: { index: false } };
export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<{ section?: string }> };

/**
 * Edit Profile (README 4.3, design 17). Students only; without diploma
 * details yet, Setup Profile comes first (the forms here need the profile).
 */
export default async function EditProfilePage(props: Props) {
  const searchParams = await props.searchParams;
  const user = await getSessionUser();
  const token = (await getSessionToken());
  if (!user || !token) redirect('/login?next=/profile/edit');
  if (user.role === 'admin' || user.role === 'manager') redirect('/dashboard/profile');
  // Employers edit their company page (Step 21) and account in Settings.
  if (user.role !== 'student') redirect('/settings');

  const state = await getMyProfile(token);
  if (!state.profile) redirect('/onboarding?step=diploma&next=/profile/edit');

  const profileHref = state.account.username ? `/u/${state.account.username}` : '/profile';
  const section = isEditSection(searchParams.section) ? searchParams.section : 'basic';

  return (
    <div className="flex-1 bg-page py-8 sm:py-12">
      <Container>
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-ink-muted">
          <Link href={profileHref} className="hover:text-brand-700">
            Profile
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
          <span aria-current="page">Edit</span>
        </nav>
        <div className="mb-8 mt-2 flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-4xl font-extrabold tracking-tight text-forest sm:text-5xl">Edit Profile</h1>
          <Link
            href={profileHref}
            className="inline-flex h-12 items-center gap-2 rounded-xl border border-line bg-white px-5 font-semibold text-ink shadow-card hover:bg-page"
          >
            <Eye className="h-5 w-5" aria-hidden /> View public profile
          </Link>
        </div>
        {state.profile.btebRejected && (
          <div role="alert" className="mb-6 flex items-start gap-3 rounded-2xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            <p>
              <span className="font-bold">BTEB roll / registration verify hoy ni.</span> {state.profile.btebNote}{' '}
              <Link href="/profile/edit?section=education" className="font-semibold underline">
                Education-e thik koro
              </Link>{' '}
              — notun roll dile admin abar check korbe.
            </p>
          </div>
        )}
        <EditProfileApp
          initial={state}
          initialSection={section}
          privacy={user.privacy ?? { profile: 'public', searchable: true }}
          profileHref={profileHref}
        />
      </Container>
    </div>
  );
}
