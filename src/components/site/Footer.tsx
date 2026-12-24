import Link from 'next/link';
import { Container } from './Container';
import { Logo } from './Logo';

const columns = [
  {
    title: 'For Job Seekers',
    links: [
      { href: '/jobs', label: 'Find Jobs' },
      { href: '/govt-circular', label: 'Govt Circular' },
      { href: '/internship', label: 'Internship' },
      { href: '/ai', label: 'Ask AI' },
    ],
  },
  {
    title: 'For Employers',
    links: [
      { href: '/employer/jobs/new', label: 'Post a Job' },
      { href: '/pricing', label: 'Pricing' },
      { href: '/pricing#advertise', label: 'Advertise' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { href: '/blog', label: 'Blog' },
      { href: 'https://www.polytechnicinfo.com', label: 'Polytechnic Info' },
      { href: '/blog?category=salary', label: 'Salary Guide' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '/about', label: 'About' },
      { href: '/contact', label: 'Contact' },
      { href: '/safety', label: 'নিরাপদ থাকো' },
      { href: '/privacy', label: 'Privacy' },
      { href: '/terms', label: 'Terms' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="bg-forest text-white">
      <Container className="grid gap-10 py-16 md:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div className="max-w-xs">
          <Logo tone="dark" />
          <p className="mt-5 text-sm leading-relaxed text-white/60">
            Bangladesh-এর diploma ও polytechnic engineer-দের জন্য dedicated job platform. A Polytechnic Info initiative.
          </p>
        </div>
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="mb-4 text-base font-bold">{col.title}</h2>
            <ul className="space-y-2.5">
              {col.links.map((l) => (
                <li key={l.href}>
                  {l.href.startsWith('http') ? (
                    <a href={l.href} target="_blank" rel="noopener" className="text-sm text-white/60 transition-colors hover:text-white">
                      {l.label}
                    </a>
                  ) : (
                    <Link href={l.href} className="text-sm text-white/60 transition-colors hover:text-white">
                      {l.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </Container>
      <Container className="flex flex-col gap-2 border-t border-white/10 py-6 text-sm text-white/50 sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} jobpi.com.bd</p>
        <p>ডিপ্লোমা ইঞ্জিনিয়ার, দেশ গড়ার হাতিয়ার</p>
      </Container>
    </footer>
  );
}
