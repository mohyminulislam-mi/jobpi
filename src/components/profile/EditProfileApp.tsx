'use client';

import { useEffect, useState } from 'react';
import { Briefcase, CheckCircle2, Eye, FileText, GraduationCap, MapPin, Star, Users, type LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui';
import { BasicStep } from '@/components/onboarding/BasicStep';
import { CvUpload } from '@/components/onboarding/CvUpload';
import { DiplomaStep } from '@/components/onboarding/DiplomaStep';
import { ExperienceStep } from '@/components/onboarding/ExperienceStep';
import { PreferencesStep } from '@/components/onboarding/PreferencesStep';
import { EditModeProvider, type StepProps } from '@/components/onboarding/shared';
import { SkillsStep } from '@/components/onboarding/SkillsStep';
import { PrivacyForm } from '@/components/settings/PrivacyForm';
import { cn } from '@/lib/cn';
import { toBanglaDigits } from '@/lib/format';
import type { AccountPrivacy, MyProfileState, ProfileStep } from '@/lib/types';
import { CertificatesForm, EducationListForm } from './ListForms';
import type { EditSection } from './sections';

const EDIT_SECTIONS: { key: EditSection; label: string; icon: LucideIcon }[] = [
  { key: 'basic', label: 'Basic Info', icon: Users },
  { key: 'education', label: 'Education', icon: GraduationCap },
  { key: 'experience', label: 'Experience', icon: Briefcase },
  { key: 'skills', label: 'Skills', icon: Star },
  { key: 'documents', label: 'CV & Documents', icon: FileText },
  { key: 'preferences', label: 'Job Preferences', icon: MapPin },
  { key: 'privacy', label: 'Privacy', icon: Eye },
];

/** Wizard step → the Edit Profile section that holds it ("Diploma Details-e jao" etc.). */
const STEP_SECTION: Record<ProfileStep, EditSection> = {
  basic: 'basic',
  diploma: 'education',
  experience: 'experience',
  skills: 'skills',
  preferences: 'preferences',
};

/** What's still missing, biggest win first: the dark card's "X ও Y যোগ করলে 90% হবে". */
function nextGains(s: MyProfileState): { label: string; points: number; section: EditSection }[] {
  const p = s.profile;
  const out: { label: string; points: number; section: EditSection }[] = [];
  if (!s.steps.basic) out.push({ label: 'Date of birth', points: 10, section: 'basic' });
  if (!s.account.avatar) out.push({ label: 'Photo', points: 10, section: 'basic' });
  if (!s.steps.skills) out.push({ label: 'Skills', points: 10, section: 'skills' });
  if (!p?.cvUrl) out.push({ label: 'CV', points: 10, section: 'documents' });
  if (!s.steps.experience) out.push({ label: 'Experience', points: 10, section: 'experience' });
  if (!s.steps.preferences) out.push({ label: 'Job preferences', points: 10, section: 'preferences' });
  if (p && p.status === 'passed' && !p.cgpa) out.push({ label: 'CGPA', points: 5, section: 'education' });
  return out;
}

/**
 * Edit Profile (README 4.3, design 17): left section nav + completeness card,
 * the section's form on the right. The forms are Setup Profile's, in edit
 * mode (EditModeProvider). `?section=` keeps the open section in the URL.
 */
export function EditProfileApp({
  initial,
  initialSection,
  privacy,
  profileHref,
}: {
  initial: MyProfileState;
  initialSection: EditSection;
  privacy: AccountPrivacy;
  profileHref: string;
}) {
  const [state, setState] = useState(initial);
  const [section, setSection] = useState(initialSection);
  const [saved, setSaved] = useState(false);
  const [privacyNow, setPrivacyNow] = useState(privacy);

  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 3000);
    return () => clearTimeout(t);
  }, [saved]);

  function open(key: EditSection) {
    setSection(key);
    setSaved(false);
    const url = new URL(window.location.href);
    url.searchParams.set('section', key);
    window.history.replaceState(null, '', url);
    if (window.innerWidth < 1024) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const props: StepProps = {
    state,
    onSaved: (s) => {
      setState(s);
      setSaved(true);
    },
    onChange: setState,
    onSkip: () => {},
    goTo: (step) => open(STEP_SECTION[step]),
    last: false,
  };

  const gains = nextGains(state);
  const after = Math.min(100, state.completeness + gains.slice(0, 2).reduce((a, g) => a + g.points, 0));

  return (
    <EditModeProvider value={{ cancelHref: profileHref }}>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[270px_minmax(0,1fr)] lg:gap-7">
        <aside className="flex flex-col gap-5 lg:sticky lg:top-24">
          <nav aria-label="Profile sections" className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-0 lg:overflow-visible lg:rounded-2xl lg:border lg:border-line lg:bg-white lg:p-2.5 lg:shadow-card">
            {EDIT_SECTIONS.map((s) => {
              const on = s.key === section;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => open(s.key)}
                  aria-current={on ? 'page' : undefined}
                  className={cn(
                    'flex shrink-0 cursor-pointer items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold leading-[22px] transition-colors lg:px-3.5',
                    on ? 'bg-brand-100 text-brand-700' : 'border border-line bg-white text-ink-soft hover:bg-page lg:border-0',
                  )}
                >
                  <s.icon className="h-[18px] w-[18px]" aria-hidden />
                  {s.label}
                </button>
              );
            })}
          </nav>

          <div className="hidden rounded-2xl bg-forest px-6 py-[22px] text-white lg:block">
            <p className="text-2xl font-bold leading-8 text-lime">{state.completeness}%</p>
            {gains.length ? (
              <p className="text-[13px] leading-5 text-white/65">
                {gains
                  .slice(0, 2)
                  .map((g) => g.label)
                  .join(' ও ')}{' '}
                যোগ করলে {toBanglaDigits(after)}% হবে
              </p>
            ) : (
              <p className="text-[13px] leading-5 text-white/65">Profile সম্পূর্ণ — recruiter search-এ দেখাবে।</p>
            )}
            {gains[0] && (
              <button
                type="button"
                onClick={() => open(gains[0].section)}
                className="mt-2 cursor-pointer text-[13px] font-semibold text-lime hover:underline"
              >
                {gains[0].label} add করো →
              </button>
            )}
          </div>
        </aside>

        <Card padding="lg">
          <p
            aria-live="polite"
            className={cn(
              'mb-4 flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-2.5 text-sm font-semibold text-brand-700',
              !saved && 'sr-only',
            )}
          >
            {saved && (
              <>
                <CheckCircle2 className="h-4 w-4" aria-hidden /> Saved — profile update হয়েছে।
              </>
            )}
          </p>

          {section === 'basic' && <BasicStep key="basic" {...props} />}
          {section === 'education' && (
            <>
              <DiplomaStep key="diploma" {...props} />
              <EducationListForm key="education" state={state} onSaved={props.onSaved} />
            </>
          )}
          {section === 'experience' && <ExperienceStep key="experience" {...props} />}
          {section === 'skills' && <SkillsStep key="skills" {...props} />}
          {section === 'documents' && state.profile && (
            <div>
              <h2 className="mb-5 text-[22px] font-bold leading-7 tracking-[-0.01em] text-ink">CV & Documents</h2>
              <CvUpload profile={state.profile} onChange={setState} />
              <p className="mt-2 text-xs text-ink-muted">CV শুধু তুমি আর recruiter-রা দেখবে, public profile-এ না।</p>
              <CertificatesForm key="certificates" state={state} onSaved={props.onSaved} />
            </div>
          )}
          {section === 'preferences' && <PreferencesStep key="preferences" {...props} />}
          {section === 'privacy' && (
            <div>
              <h2 className="mb-5 text-[22px] font-bold leading-7 tracking-[-0.01em] text-ink">Privacy</h2>
              <PrivacyForm
                initial={privacyNow}
                openToWork={state.profile?.openToWork ?? null}
                onSaved={(a, open) => {
                  setPrivacyNow(a.account.privacy);
                  // Keep Job Preferences in step: it saves Open to work too.
                  if (open !== null) setState((s) => (s.profile ? { ...s, profile: { ...s.profile, openToWork: open } } : s));
                }}
              />
            </div>
          )}
        </Card>
      </div>
    </EditModeProvider>
  );
}
