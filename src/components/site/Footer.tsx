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
      { href: `/ai?q=${encodeURIComponent('আমার profile থেকে একটা ATS-friendly CV-র content বানিয়ে দাও')}`, label: 'CV Builder' },
    ],
  },
  {
    title: 'For Employers',
    links: [
      { href: '/employer/jobs/new', label: 'Post a Job' },
      { href: '/pricing', label: 'Pricing' },
      { href: '/pricing#advertise', label: 'Advertise' },
      { href: '/employer', label: 'Employer Dashboard' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { href: '/blog', label: 'Blog' },
      { href: 'https://www.polytechnicinfo.com', label: 'Polytechnic Info' },
      { href: '/blog?category=exam-prep', label: 'Exam Preparation' },
      { href: '/blog?category=salary', label: 'Salary Guide' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '/about', label: 'About' },
      { href: '/contact', label: 'Contact' },
      { href: '/safety', label: 'নিরাপদ থাকো' },
      { href: '/privacy', label: 'Privacy Policy' },
      { href: '/terms', label: 'Terms' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="bg-forest text-white">
      <Container className="grid gap-10 pb-12 pt-[60px] sm:grid-cols-2 lg:grid-cols-[320px_repeat(4,1fr)]">
        <div className="max-w-xs">
          <Logo tone="dark" />
          <p className="mt-4 text-sm leading-[1.65] text-white/60">
            Bangladesh-এর diploma ও polytechnic engineer-দের জন্য dedicated job platform. A Polytechnic Info initiative.
          </p>
        </div>
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="mb-3 text-[15px] font-bold leading-[22px]">{col.title}</h2>
            <ul className="space-y-1.5 text-sm leading-5">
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
      <Container>
        <div className="flex flex-col gap-2 border-t border-white/10 py-6 text-[13px] text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} jobpi.com.bd — All rights reserved.</p>
          <p>ডিপ্লোমা ইঞ্জিনিয়ার, দেশ গড়ার হাতিয়ার</p>
        </div>
      </Container>
    </footer>
  );
}
