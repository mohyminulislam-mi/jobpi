import type { Metadata } from 'next';
import { MapPin, MessageSquare, Phone, Plus } from 'lucide-react';
import { ContactForm } from '@/components/marketing/ContactForm';
import { SUBJECTS, type ContactType } from '@/components/marketing/contact';
import { Container } from '@/components/site/Container';
import { PageHero } from '@/components/site/PageHero';
import { getSessionUser } from '@/lib/session';
import { SUPPORT_EMAIL, SUPPORT_PHONE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Job seeker, employer বা advertiser — যেকোনো প্রশ্নে jobpi team-এর সাথে যোগাযোগ করো।',
  alternates: { canonical: '/contact' },
};
export const dynamic = 'force-dynamic';

// Support details. The phone shows only when NEXT_PUBLIC_SUPPORT_PHONE is set.
const SUPPORT = {
  phone: SUPPORT_PHONE,
  email: SUPPORT_EMAIL,
  office: 'Rajshahi, Bangladesh',
  map: 'https://www.google.com/maps/search/?api=1&query=Rajshahi%2C+Bangladesh',
};

const FAQ = [
  {
    q: 'jobpi কি job seeker-দের জন্য free?',
    a: 'হ্যাঁ। Profile, apply, govt circular alert, social feed আর Ask AI (দিনে ২৫টা প্রশ্ন) — students-দের জন্য সব free।',
  },
  {
    q: 'Company হিসেবে কিভাবে job post করবো?',
    a: 'Employer হিসেবে sign up করে company details দাও। Free plan-এ ১টা active job দেয়া যায়; admin approve করলে job live হয়। বেশি job-এর জন্য Pricing দেখো।',
  },
  {
    q: 'BTEB verification কিভাবে কাজ করে?',
    a: 'Setup Profile-এ BTEB roll আর registration no. দিলে আমাদের team result-এর সাথে মিলিয়ে দেখে। মিললে profile-এ "BTEB Verified" badge বসে — recruiter-রা বেশি বিশ্বাস করে।',
  },
  {
    q: 'Ad বা sponsor করতে চাইলে কী করবো?',
    a: 'উপরের form-এ "Advertise / Sponsor" select করে message পাঠাও, অথবা Pricing page-এর ad rate দেখো। Technology, division আর polytechnic অনুযায়ী target করা যায়।',
  },
];

const TYPES: ContactType[] = ['jobseeker', 'employer', 'advertise', 'report'];
type Props = { searchParams: Promise<{ type?: string; subject?: string; plan?: string; link?: string }> };

/** Contact (README 3.10, design 20). `?type=employer&subject=plan&plan=premium` comes from Pricing. */
export default async function ContactPage(props: Props) {
  const searchParams = await props.searchParams;
  const user = await getSessionUser();
  const type: ContactType = TYPES.includes(searchParams.type as ContactType)
    ? (searchParams.type as ContactType)
    : user?.role === 'employer'
      ? 'employer'
      : 'jobseeker';
  const subject = SUBJECTS.some((s) => s.value === searchParams.subject) ? searchParams.subject! : '';
  const cards = [
    SUPPORT.phone && { icon: Phone, label: 'Call us (10am–8pm)', value: SUPPORT.phone, href: `tel:${SUPPORT.phone.replace(/[^\d+]/g, '')}` },
    { icon: MessageSquare, label: 'Email', value: SUPPORT.email, href: `mailto:${SUPPORT.email}` },
    { icon: MapPin, label: 'Office', value: SUPPORT.office, href: SUPPORT.map },
  ].filter(Boolean) as { icon: typeof Phone; label: string; value: string; href: string }[];

  return (
    <div className="flex-1 bg-page">
      <PageHero
        title="Get in touch"
        subtitle="Job seeker, employer বা advertiser — যেকোনো প্রশ্নে আমরা আছি।"
        breadcrumb={[{ label: 'Home', href: '/' }, { label: 'Contact' }]}
        overlap
      />
      <Container className="relative -mt-14 pb-24">
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.15fr]">
          <div className="flex flex-col gap-5">
            {cards.map((c) => (
              <a
                key={c.label}
                href={c.href}
                target={c.href.startsWith('http') ? '_blank' : undefined}
                rel={c.href.startsWith('http') ? 'noreferrer' : undefined}
                className="flex items-center gap-5 rounded-3xl border border-line bg-white p-6 shadow-card transition-colors hover:border-brand-300"
              >
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-600">
                  <c.icon className="h-6 w-6" aria-hidden />
                </span>
                <span>
                  <span className="block text-sm text-ink-muted">{c.label}</span>
                  <span className="block text-xl font-bold text-forest">{c.value}</span>
                </span>
              </a>
            ))}
            <a
              href={SUPPORT.map}
              target="_blank"
              rel="noreferrer"
              className="relative flex h-64 items-center justify-center overflow-hidden rounded-3xl border border-line bg-white bg-[linear-gradient(#e8f0ec_1px,transparent_1px),linear-gradient(90deg,#e8f0ec_1px,transparent_1px)] bg-[size:48px_48px] shadow-card"
              aria-label="Office location on Google Maps"
            >
              <MapPin className="h-12 w-12 text-brand-600" aria-hidden />
              <span className="absolute bottom-4 left-4 rounded-lg bg-brand-100 px-2.5 py-1 text-xs font-bold text-brand-700">Open in Google Maps</span>
            </a>
          </div>

          <section aria-labelledby="contact-title" className="rounded-3xl border border-line bg-white p-6 shadow-card sm:p-10">
            <h2 id="contact-title" className="text-2xl font-extrabold text-forest">Send us a message</h2>
            <p className="mb-6 mt-1 text-ink-muted">২৪ ঘণ্টার মধ্যে উত্তর দেওয়া হবে।</p>
            <ContactForm
              initial={{
                type,
                subject,
                plan: searchParams.plan ?? '',
                link: searchParams.link ?? '',
                name: user?.name ?? '',
                phone: user?.phone ?? '',
                email: user?.email ?? '',
              }}
            />
          </section>
        </div>

        <section aria-labelledby="faq" className="mt-24">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand-600">FAQ</p>
          <h2 id="faq" className="mt-3 text-3xl font-extrabold tracking-tight text-forest sm:text-5xl">Frequently asked</h2>
          <div className="mt-10 flex flex-col gap-4">
            {FAQ.map((f) => (
              <details key={f.q} className="group rounded-3xl border border-line bg-white px-7 shadow-card open:pb-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-6 text-lg font-bold text-forest [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <Plus className="h-5 w-5 shrink-0 text-brand-600 transition-transform group-open:rotate-45" aria-hidden />
                </summary>
                <p className="text-ink-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </Container>
    </div>
  );
}
