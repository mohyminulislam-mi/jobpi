import Link from 'next/link';
import { ArrowRight, SearchX } from 'lucide-react';
import { JobListCard } from '@/components/jobs/JobListCard';
import { Container } from '@/components/site/Container';
import { Breadcrumb, Button, EmptyState } from '@/components/ui';
import { TECHNOLOGIES, TECHNOLOGY_BY_KEY } from '@/lib/constants';
import { listSavedIds } from '@/lib/db';
import { shortDate, toBanglaDigits } from '@/lib/format';
import { jobFiltersToSearch } from '@/lib/jobQuery';
import { PLACES } from '@/lib/places';
import { getViewer } from '@/lib/session';
import { landingFilters, landingListings, landingPath, landingTitle, type Landing } from './shared';

const SHOWN = 20;
const taka = (n: number) => `৳${n.toLocaleString('en-US')}`;

/** Body of every job landing page: intro, salary range, live jobs, FAQ. All facts come from the live list. */
export async function JobLanding({ landing }: { landing: Landing }) {
  const now = new Date();
  const [{ items, total, nearby }, viewer, savedIds] = await Promise.all([landingListings(landing), getViewer(), listSavedIds()]);
  const saved = new Set(savedIds);
  const title = landingTitle(landing);
  const path = landingPath(landing);
  const loginHref = `/login?next=${encodeURIComponent(path)}`;
  const tech = landing.technology ? TECHNOLOGY_BY_KEY[landing.technology] : null;
  const place = landing.place?.label ?? 'সারা বাংলাদেশ';
  const who = landing.fresher ? 'Fresher diploma engineer' : tech ? `${tech.labelBn} (${tech.label}) diploma engineer` : 'Diploma engineer';

  const jobs = items.flatMap((l) => (l.type === 'job' ? [l.job] : []));
  const paid = jobs.filter((j) => j.salaryMin != null && j.kind !== 'internship');
  const low = paid.length ? Math.min(...paid.map((j) => j.salaryMin!)) : null;
  const high = paid.length ? Math.max(...paid.map((j) => j.salaryMax ?? j.salaryMin!)) : null;
  const freshers = jobs.filter((j) => j.experience === 'fresher').length;
  const circulars = items.length - jobs.length;
  const nextDeadline = items.map((l) => (l.type === 'job' ? l.job.deadline : l.circular.deadline)).sort()[0];
  const bn = (n: number) => toBanglaDigits(n);

  const faq = [
    {
      q: `${title}: এখন কয়টা চাকরি খোলা আছে?`,
      a: `এখন ${bn(total)}টি চাকরি খোলা আছে${circulars ? `, এর মধ্যে ${bn(circulars)}টি সরকারি circular` : ''}।${nextDeadline ? ` সবচেয়ে কাছের deadline ${shortDate(nextDeadline)}।` : ''}`,
    },
    ...(low != null && high != null
      ? [{ q: 'বেতন কত?', a: `এই পাতার ${bn(paid.length)}টি চাকরিতে বেতন লেখা আছে: মাসে ${taka(low)} থেকে ${taka(high)}। অভিজ্ঞতা আর company অনুযায়ী কম-বেশি হয়।` }]
      : []),
    {
      q: 'Fresher কি apply করতে পারবে?',
      a: freshers ? `হ্যাঁ। এখানকার ${bn(freshers)}টি চাকরিতে অভিজ্ঞতা লাগে না।` : 'এই মুহূর্তে এখানে fresher-দের জন্য আলাদা চাকরি নেই। Job alert চালু রাখলে নতুনটা আসলেই জানাবো।',
    },
    { q: 'Apply করতে টাকা লাগে?', a: 'না। jobpi-তে apply করা free। চাকরির জন্য কেউ জামানত বা fee চাইলে টাকা দেবেন না, report করুন।' },
  ];
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })),
  };

  // Other landing pages next to this one
  const related = landing.technology
    ? PLACES.filter((p) => p.division && p.slug !== landing.place?.slug).map((p) => ({ technology: landing.technology, place: p }))
    : TECHNOLOGIES.map((t) => ({ technology: t.key, place: landing.place }));

  return (
    <div className="bg-page pb-20 pt-6 sm:pt-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, '\\u003c') }} />
      <Container>
        <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Find Jobs', href: '/jobs' }, { label: title }]} />
        <header className="mt-5 rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8">
          <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{title}</h1>
          <p className="mt-3 max-w-3xl text-ink-muted">
            {who}-দের জন্য {place}-এর {total ? `${bn(total)}টি` : ''} চাকরি এক জায়গায়।{' '}
            {low != null && high != null && `লেখা বেতন মাসে ${taka(low)} – ${taka(high)}। `}
            Deadline পার হলে চাকরি নিজে থেকেই তালিকা থেকে সরে যায়।
          </p>
          <Button href={`/jobs${jobFiltersToSearch(landingFilters(landing))}`} variant="outline" iconRight={ArrowRight} className="mt-5">
            আরও filter দিয়ে খোঁজো
          </Button>
        </header>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section aria-label="Jobs" className="min-w-0">
            {items.length === 0 && (
              <EmptyState icon={SearchX} title="এখন কোনো চাকরি খোলা নেই" description={nearby.length ? 'কাছাকাছি এই চাকরিগুলো দেখো।' : 'কিছুদিন পর আবার দেখো।'} />
            )}
            <ol className="flex flex-col gap-5">
              {(items.length ? items.slice(0, SHOWN) : nearby).map((l) => (
                <li key={l.id} className="first:mt-0">
                  <JobListCard listing={l} saved={saved.has(l.id)} loggedIn={!!viewer} now={now} loginHref={loginHref} />
                </li>
              ))}
            </ol>
            {total > SHOWN && (
              <Button href={`/jobs${jobFiltersToSearch({ ...landingFilters(landing), sort: 'newest' })}`} variant="dark" iconRight={ArrowRight} className="mt-8">
                সব {bn(total)}টি চাকরি দেখো
              </Button>
            )}
          </section>

          <aside className="flex flex-col gap-5">
            <nav aria-labelledby="related" className="rounded-2xl border border-line bg-white p-6 shadow-card">
              <h2 id="related" className="font-bold text-ink">
                {landing.technology ? `${tech!.label} job, অন্য বিভাগে` : 'Technology অনুযায়ী'}
              </h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {related.map((l) => (
                  <li key={landingPath(l)}>
                    <Link href={landingPath(l)} className="inline-block rounded-lg bg-page px-3 py-1.5 text-sm font-medium text-ink hover:text-brand-700">
                      {landing.technology ? l.place!.label : TECHNOLOGY_BY_KEY[l.technology!].label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        </div>

        <section aria-labelledby="faq" className="mt-12 max-w-3xl">
          <h2 id="faq" className="text-2xl font-bold text-ink">
            সাধারণ প্রশ্ন
          </h2>
          <dl className="mt-5 divide-y divide-line rounded-2xl border border-line bg-white px-6">
            {faq.map((x) => (
              <div key={x.q} className="py-5">
                <dt className="font-bold text-ink">{x.q}</dt>
                <dd className="mt-1.5 text-ink-muted">{x.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </Container>
    </div>
  );
}
