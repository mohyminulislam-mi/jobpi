import type { Metadata } from 'next';
import { DEFAULT_OG_IMAGE } from '@/lib/site';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { Building2, FileText, GraduationCap, Lock, MapPin, MessageCircle, Pencil, Settings, ShieldCheck, Star, Users } from 'lucide-react';
import { CopyProfileLink, ProfileActions } from '@/components/profile/ProfileActions';
import { Container } from '@/components/site/Container';
import { PiMark } from '@/components/site/PiMark';
import { Button, EmptyState, initialsOf } from '@/components/ui';
import { getSessionToken } from '@/lib/auth';
import { DIVISION_LABEL, TECHNOLOGY_BY_KEY } from '@/lib/constants';
import { cn } from '@/lib/cn';
import { getPersonPage } from '@/lib/db';
import { compactNumber, timeAgo } from '@/lib/format';
import type { CandidateProfile, EducationEntry, ExperienceEntry, PersonPage } from '@/lib/types';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ username: string }> };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ym = (s: string) => {
  const [y, m] = s.split('-').map(Number);
  return { y, m: m || 1 };
};
const months = (from: string, to: string | null) => {
  const a = ym(from);
  const b = to ? ym(to) : { y: new Date().getFullYear(), m: new Date().getMonth() + 1 };
  return Math.max(1, (b.y - a.y) * 12 + (b.m - a.m) + 1);
};

/** "Jan – Mar 2025 · 3 months", "Jun 2024 – Present · 1 yr 2 mos". */
function period(e: ExperienceEntry): string {
  const a = ym(e.from);
  const b = e.to ? ym(e.to) : null;
  const start = b && b.y === a.y ? MONTHS[a.m - 1] : `${MONTHS[a.m - 1]} ${a.y}`;
  const end = b ? `${MONTHS[b.m - 1]} ${b.y}` : 'Present';
  const n = months(e.from, e.to);
  const length = n < 12 ? `${n} month${n > 1 ? 's' : ''}` : `${Math.floor(n / 12)} yr${n >= 24 ? 's' : ''}${n % 12 ? ` ${n % 12} mos` : ''}`;
  return `${start} – ${end} · ${length}`;
}

/** Quick Info "Experience": paid job months only (attachment / internship don't count). */
function experienceText(p: CandidateProfile): string {
  const n = p.experience.filter((e) => e.kind === 'job').reduce((a, e) => a + months(e.from, e.to), 0);
  if (!n) return 'Fresher';
  if (n < 12) return `${n} months`;
  const yrs = Math.round((n / 12) * 10) / 10;
  return `${yrs} yr${yrs > 1 ? 's' : ''}`;
}

const LEVEL_LABEL: Record<EducationEntry['level'], string> = { diploma: 'Diploma', ssc: 'SSC', hsc: 'HSC', bsc: 'BSc' };
const KIND_LABEL: Record<ExperienceEntry['kind'], string> = { job: 'Job', attachment: 'Industrial Attachment', internship: 'Internship' };
const TILE = ['bg-sky-500', 'bg-brand-600', 'bg-violet-500', 'bg-amber-500', 'bg-pink-500'];

async function load(username: string): Promise<PersonPage | null> {
  return getPersonPage(username, await getSessionToken());
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const page = await load(params.username);
  if (!page) return { title: 'Profile not found' };
  const p = page.profile;
  const tech = p ? TECHNOLOGY_BY_KEY[p.technology]?.label : null;
  const description = page.locked
    ? `${page.person.name} on jobpi.com.bd`
    : p?.headline || (tech ? `Diploma in ${tech} · ${p?.institute}` : `${page.person.name} on jobpi.com.bd`);
  return {
    title: page.person.name,
    description,
    alternates: { canonical: `/u/${page.person.username ?? params.username}` },
    // Members-only and empty profiles stay out of search.
    robots: page.locked || (!p && page.person.role === 'student') ? { index: false } : undefined,
    openGraph: { title: `${page.person.name} | jobpi.com.bd`, description, type: 'profile', images: [DEFAULT_OG_IMAGE] },
  };
}

function Section({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-2xl border border-line bg-white p-6 shadow-card sm:p-[26px]', className)}>
      <h2 className="text-lg font-bold leading-6 text-ink">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Tile({ text, className }: { text: string; className: string }) {
  return (
    <span className={cn('flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-[14px] text-base font-bold text-white', className)} aria-hidden>
      {text}
    </span>
  );
}

/** Public profile (README 4.2, design 15). Own profile: Edit profile instead of Message / Follow. */
export default async function PublicProfilePage(props: Props) {
  const params = await props.params;
  const page = await load(params.username);
  if (!page) notFound();
  const { person } = page;
  const p = page.profile ?? null;
  const self = Boolean(page.self);
  const username = person.username ?? params.username;
  const tech = p ? TECHNOLOGY_BY_KEY[p.technology] : null;
  const location = person.division ? `${DIVISION_LABEL[person.division]}` : null;
  const subtitle = p?.headline || (tech ? `Diploma in ${tech.label} Engineering` : page.company ? `${person.designation || 'HR'} · ${page.company.name}` : '');
  const otherEducation = (p?.education ?? []).filter((e) => e.level !== 'diploma').sort((a, b) => b.year - a.year);
  const quick: [string, string][] = p
    ? [
        ['Technology', tech?.label ?? '—'],
        p.status === 'studying' ? ['Semester', p.semester ? `${p.semester}th · ${p.passingYear} passing` : `${p.passingYear} passing`] : ['Passing year', String(p.passingYear)],
        ['Experience', experienceText(p)],
        ['Expected salary', p.preferences.salaryMax ? `${compactNumber(p.preferences.salaryMin)} – ${compactNumber(p.preferences.salaryMax)}` : '—'],
        ['Preferred area', p.preferences.divisions.length ? p.preferences.divisions.map((d) => DIVISION_LABEL[d]).join(', ') : '—'],
        ['Languages', p.languages?.length ? p.languages.join(', ') : '—'],
      ]
    : [];

  return (
    <div className="flex-1 bg-page pb-16">
      <Container className="pt-0">
        {/* Cover + avatar (design 15) */}
        <div className="relative h-40 overflow-hidden rounded-b-3xl bg-[linear-gradient(120deg,#052E22,#00A86B)] sm:h-[230px]">
          <PiMark bold className="pointer-events-none absolute bottom-1 right-6 h-24 text-lime opacity-[0.17] sm:right-[84px] sm:h-[146px]" />
        </div>

        <div className="relative px-2 sm:px-[30px]">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:gap-7">
            <div className="-mt-14 h-28 w-28 shrink-0 overflow-hidden rounded-full border-[6px] border-white bg-gradient-to-br from-brand-500 to-teal-600 sm:-mt-[70px] sm:h-[158px] sm:w-[158px]">
              {person.avatar ? (
                <Image src={person.avatar} alt={person.name} width={192} height={192} className="h-full w-full object-cover" priority />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-4xl font-bold text-white sm:text-[52px]" aria-hidden>
                  {initialsOf(person.name)}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <h1 className="text-[28px] font-bold leading-10 tracking-[-0.02em] text-ink sm:text-[32px]">{person.name}</h1>
                {p?.btebVerified && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-brand-100 px-2.5 py-1 text-xs font-semibold text-brand-700">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> BTEB Verified
                  </span>
                )}
                {p?.openToWork && <span className="rounded-lg bg-lime px-2.5 py-1 text-xs font-semibold text-forest">Open to work</span>}
              </div>
              {subtitle && <p className="text-base text-ink-muted">{subtitle}</p>}
              <ul className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-muted">
                {location && (
                  <li className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-brand-600" aria-hidden /> {location}
                  </li>
                )}
                {p?.institute && (
                  <li className="inline-flex items-center gap-1.5">
                    <GraduationCap className="h-4 w-4 text-brand-600" aria-hidden /> {p.institute}
                  </li>
                )}
                {page.company && (
                  <li className="inline-flex items-center gap-1.5">
                    <Building2 className="h-4 w-4 text-brand-600" aria-hidden /> {page.company.name}
                  </li>
                )}
                {page.stats && (
                  <li className="inline-flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-brand-600" aria-hidden /> {page.stats.followers} follower{page.stats.followers === 1 ? '' : 's'}
                  </li>
                )}
              </ul>
            </div>

            {!page.locked && (
              <div className="flex flex-wrap items-center gap-2.5 lg:justify-end lg:pb-1.5">
                {self ? (
                  <>
                    <Button href="/settings" variant="outline" icon={Settings}>
                      Settings
                    </Button>
                    {person.role === 'student' && (
                      <Button href="/profile/edit" icon={Pencil}>
                        Edit profile
                      </Button>
                    )}
                  </>
                ) : (
                  <ProfileActions
                    userId={person.id}
                    username={username}
                    loggedIn={Boolean(page.viewer?.loggedIn)}
                    canMessage={page.viewer?.loggedIn ? page.viewer.canMessage : person.role === 'student'}
                    canFollow={page.viewer?.loggedIn ? page.viewer.canFollow : true}
                    following={Boolean(page.viewer?.following)}
                  />
                )}
                {p?.cvUrl && (
                  <Button href={p.cvUrl} target="_blank" rel="noreferrer" variant="dark" icon={FileText}>
                    Download CV
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>

        {page.locked ? (
          <div className="mx-auto mt-12 max-w-lg rounded-2xl border border-line bg-white p-8 text-center shadow-card">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
              <Lock className="h-6 w-6" aria-hidden />
            </span>
            <h2 className="mt-4 text-xl font-bold text-forest">এই profile শুধু jobpi member-রা দেখতে পারে</h2>
            <p className="mt-2 text-sm text-ink-muted">Login করলে {person.name}-এর diploma, skill আর experience দেখতে পারবে।</p>
            <Button href={`/login?next=${encodeURIComponent(`/u/${username}`)}`} size="lg" className="mt-6">
              Login
            </Button>
          </div>
        ) : (
          <div className="mt-9 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="flex min-w-0 flex-col gap-5">
              {person.role === 'student' && !p && (
                <EmptyState
                  title={self ? 'Profile এখনো setup করা হয়নি' : 'এই user এখনো profile setup করেনি'}
                  description={self ? 'Diploma details দিলে recruiter-রা তোমাকে খুঁজে পাবে।' : 'Diploma details দিলে এখানে দেখাবে।'}
                  action={self ? <Button href="/onboarding">Set up profile</Button> : undefined}
                />
              )}

              {p?.about && (
                <Section title="About">
                  <p className="whitespace-pre-line text-[15px] leading-[27px] text-ink-soft">{p.about}</p>
                </Section>
              )}

              {p && (
                <Section title="Education">
                  <ul className="divide-y divide-line">
                    <li className="flex gap-4 pb-4 last:pb-0">
                      <Tile text={initialsOf(p.institute, 3)} className="bg-brand-600" />
                      <div className="min-w-0">
                        <p className="font-semibold leading-6 text-ink">Diploma in {tech?.label} Engineering</p>
                        <p className="text-sm text-ink-muted">
                          {p.institute}
                          {p.session ? ` · ${p.session.slice(0, 4)} – ${p.passingYear}` : ` · ${p.passingYear}`}
                          {p.status === 'studying' && ' (studying)'}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {p.cgpa > 0 && (
                            <span className="rounded-lg bg-brand-100 px-[9px] py-1 text-xs font-semibold text-brand-700">CGPA {p.cgpa.toFixed(2)} / 4.00</span>
                          )}
                          {p.btebVerified && <span className="rounded-lg bg-sky-100 px-[9px] py-1 text-xs font-semibold text-sky-700">BTEB Roll verified</span>}
                          {p.bscOngoing && <span className="rounded-lg bg-violet-100 px-[9px] py-1 text-xs font-semibold text-violet-700">BSc ongoing</span>}
                        </div>
                      </div>
                    </li>
                    {otherEducation.map((e, i) => (
                      <li key={`${e.level}-${i}`} className="flex gap-4 py-4 last:pb-0">
                        <Tile text={LEVEL_LABEL[e.level]} className="bg-slate-500 text-sm" />
                        <div className="min-w-0">
                          <p className="font-semibold leading-6 text-ink">
                            {LEVEL_LABEL[e.level]}
                            {e.subject ? ` — ${e.subject}` : ''}
                          </p>
                          <p className="text-sm text-ink-muted">{[e.institute, e.result, e.year].filter(Boolean).join(' · ')}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </Section>
              )}

              {p && p.experience.length > 0 && (
                <Section title="Experience & Attachment">
                  <ul className="divide-y divide-line">
                    {p.experience.map((e, i) => (
                      <li key={`${e.company}-${i}`} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                        <Tile text={initialsOf(e.company)} className={TILE[i % TILE.length]} />
                        <div className="min-w-0">
                          <p className="font-semibold leading-6 text-ink">{e.title}</p>
                          <p className="text-sm text-ink-muted">
                            {e.company} · {KIND_LABEL[e.kind]} · {period(e)}
                          </p>
                          {e.description && <p className="mt-1.5 text-sm text-ink">{e.description}</p>}
                        </div>
                      </li>
                    ))}
                  </ul>
                </Section>
              )}

              {p && p.skills.length > 0 && (
                <Section title="Skills">
                  <ul className="flex flex-wrap gap-2.5">
                    {p.skills.map((s) => (
                      <li key={s} className="rounded-[10px] bg-chip px-3.5 py-2 text-sm font-medium text-ink">
                        {s}
                      </li>
                    ))}
                  </ul>
                </Section>
              )}

              {p && p.certificates.length > 0 && (
                <Section title="Certificates">
                  <ul className="divide-y divide-line">
                    {p.certificates.map((c, i) => (
                      <li key={`${c.name}-${i}`} className="flex gap-3 py-4 first:pt-0 last:pb-0">
                        <Star className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden />
                        <div>
                          {c.url ? (
                            <a href={c.url} target="_blank" rel="noreferrer nofollow" className="font-bold text-forest hover:text-brand-700 hover:underline">
                              {c.name}
                            </a>
                          ) : (
                            <p className="font-bold text-forest">{c.name}</p>
                          )}
                          <p className="text-sm text-ink-muted">{[c.issuer, c.year].filter(Boolean).join(' · ')}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </Section>
              )}

              {page.company && (
                <Section title="Company">
                  <p className="font-bold text-forest">{page.company.name}</p>
                  <p className="text-sm text-ink-muted">{[page.company.industry, page.company.location].filter(Boolean).join(' · ')}</p>
                  <Button href={`/jobs?q=${encodeURIComponent(page.company.name)}`} variant="outline" className="mt-4">
                    Open jobs দেখো
                  </Button>
                </Section>
              )}
            </div>

            <aside className="flex flex-col gap-6">
              {quick.length > 0 && (
                <Section title="Quick Info">
                  <dl className="divide-y divide-dashed divide-line">
                    {quick.map(([k, v]) => (
                      <div key={k} className="flex items-baseline justify-between gap-4 py-[9px] first:pt-0 last:pb-0">
                        <dt className="text-sm text-ink-muted">{k}</dt>
                        <dd className="text-right text-sm font-semibold text-ink">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </Section>
              )}

              <Section title="Recent Posts">
                {page.recentPosts?.length ? (
                  <ul className="flex flex-col gap-4">
                    {page.recentPosts.map((post) => (
                      <li key={post.id}>
                        <Link href={`/feed?post=${encodeURIComponent(post.id)}`} className="group block text-sm">
                          <span className="text-ink group-hover:text-brand-700">“{post.text || 'Photo post'}”</span>
                          <span className="text-ink-muted">
                            {' '}
                            · {timeAgo(post.createdAt)} · {post.comments} comment{post.comments === 1 ? '' : 's'}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="flex items-center gap-2 text-sm text-ink-muted">
                    <MessageCircle className="h-4 w-4" aria-hidden /> এখনো কোনো post নেই।
                  </p>
                )}
              </Section>

              {person.username && (
                <section className="rounded-2xl border border-brand-200 bg-brand-100 p-6 sm:p-[26px]">
                  <h2 className="text-lg font-bold leading-6 text-ink">Profile link</h2>
                  <CopyProfileLink path={`/u/${person.username}`} label={`jobpi.com.bd/u/${person.username}`} />
                </section>
              )}
            </aside>
          </div>
        )}
      </Container>
    </div>
  );
}
