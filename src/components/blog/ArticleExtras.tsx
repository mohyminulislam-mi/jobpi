import { Bell, Briefcase, ExternalLink, GraduationCap, Landmark, type LucideIcon } from 'lucide-react';
import { JobCard } from '@/components/jobs/JobCard';
import { jobToCard } from '@/components/jobs/jobCardData';
import { Button } from '@/components/ui';
import { TECHNOLOGIES } from '@/lib/constants';
import { formatDhakaDate } from '@/lib/format';
import { jobFiltersToSearch } from '@/lib/jobQuery';
import type { BlogArticle, BlogCta } from '@/lib/types';

/* Optional blocks after an article. Each one renders nothing when it has no data. */

export function ArticleSources({ sources, factCheckedAt }: { sources: BlogArticle['post']['sources']; factCheckedAt: string | null }) {
  if (!sources.length && !factCheckedAt) return null;
  return (
    <section aria-label="তথ্যসূত্র" className="mt-10 rounded-2xl border border-line bg-white p-6">
      {sources.length > 0 && (
        <>
          <h2 className="text-lg font-bold text-forest">তথ্যসূত্র</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-ink-muted">
            {sources.map((s, i) => (
              <li key={i} className="break-words">
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 hover:underline">
                  {s.title} <ExternalLink className="inline h-3.5 w-3.5" aria-hidden />
                </a>
              </li>
            ))}
          </ol>
        </>
      )}
      {factCheckedAt && (
        <p className={sources.length ? 'mt-4 text-sm text-ink-muted' : 'text-sm text-ink-muted'}>
          সর্বশেষ যাচাই: <time dateTime={factCheckedAt.slice(0, 10)}>{formatDhakaDate(factCheckedAt)}</time>
        </p>
      )}
    </section>
  );
}

const CTA: Record<Exclude<BlogCta, 'none'>, { icon: LucideIcon; title: string; text: string; button: string; href: string }> = {
  jobs: { icon: Briefcase, title: 'তোমার জন্য job খুঁজছো?', text: 'Diploma engineer-দের জন্য নতুন সব private job এক জায়গায়।', button: 'Find Jobs', href: '/jobs' },
  circular: { icon: Landmark, title: 'সরকারি চাকরির circular', text: 'চলমান সব govt circular, deadline আর apply guide দেখো।', button: 'View Circulars', href: '/govt-circular' },
  internship: { icon: GraduationCap, title: 'Industrial attachment দরকার?', text: 'Polytechnic student-দের জন্য internship খুঁজে apply করো।', button: 'Find Internships', href: '/internship' },
  job_alert: { icon: Bell, title: 'Job Alert চালু করো', text: 'নতুন job আসলেই notification পাবে।', button: 'Create Alert', href: '/notifications#settings' },
};

export function ArticleCta({ type, technologies, loggedIn }: { type: BlogCta; technologies: BlogArticle['post']['technologies']; loggedIn: boolean }) {
  if (type === 'none') return null;
  const { icon: Icon, title, text, button, href } = CTA[type];
  let target = href;
  if (type === 'jobs') {
    target += jobFiltersToSearch({ technology: TECHNOLOGIES.map((t) => t.key).filter((k) => technologies.includes(k)) });
  }
  if (type === 'job_alert' && !loggedIn) target = `/login?next=${encodeURIComponent(href)}`;
  return (
    <aside aria-label={title} className="mt-10 flex flex-col gap-4 rounded-3xl bg-lime p-6 text-forest sm:flex-row sm:items-center">
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-forest text-lime">
        <Icon className="h-6 w-6" aria-hidden />
      </span>
      <div className="flex-1">
        <p className="text-lg font-bold">{title}</p>
        <p className="text-sm text-forest/80">{text}</p>
      </div>
      <Button href={target} variant="dark" size="lg">
        {button}
      </Button>
    </aside>
  );
}

export function ArticleJobs({ jobs }: { jobs: BlogArticle['jobs'] }) {
  if (!jobs.length) return null;
  return (
    <section aria-labelledby="article-jobs" className="mt-12">
      <h2 id="article-jobs" className="text-2xl font-extrabold text-forest">
        এই বিষয়ের job
      </h2>
      <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {jobs.map((j) => (
          <JobCard key={j.id} job={jobToCard(j)} className="p-5" />
        ))}
      </div>
    </section>
  );
}
