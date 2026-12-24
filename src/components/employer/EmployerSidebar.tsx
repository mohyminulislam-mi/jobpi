'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Briefcase,
  Building2,
  GraduationCap,
  MessageSquare,
  Plus,
  ReceiptText,
  Search,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { CompanyAvatar } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { AvatarColor } from '@/components/ui';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Page comes in a later step: shown, not linked. */
  soon?: boolean;
  /** Active for this path prefix too. */
  match?: (path: string) => boolean;
}

const NAV: NavItem[] = [
  { href: '/employer', label: 'Dashboard', icon: TrendingUp, match: (p) => p === '/employer' },
  {
    href: '/employer/jobs',
    label: 'My Jobs',
    icon: Briefcase,
    match: (p) => p.startsWith('/employer/jobs') && !p.endsWith('/applicants'),
  },
  {
    href: '/employer/applicants',
    label: 'Applicants',
    icon: Users,
    match: (p) => p.startsWith('/employer/applicants') || p.endsWith('/applicants'),
  },
  { href: '/employer/candidates', label: 'Search Candidates', icon: Search, soon: true },
  { href: '/employer/internships', label: 'Internships', icon: GraduationCap },
  { href: '/messages', label: 'Messages', icon: MessageSquare },
  { href: '/employer/company', label: 'Company Profile', icon: Building2 },
  { href: '/employer/billing', label: 'Billing & Plan', icon: ReceiptText },
];

export interface SidebarCompany {
  name: string;
  initials: string;
  color: AvatarColor;
  plan: string;
  status: 'pending' | 'verified' | 'suspended';
}

/** Employer left column (designs 22–24): company card, nav, Post a Job. On mobile: a scrolling row. */
export function EmployerSidebar({ company }: { company: SidebarCompany }) {
  const path = usePathname();
  const active = (n: NavItem) => (n.match ? n.match(path) : path.startsWith(n.href));

  return (
    <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-white px-6 py-[23px] shadow-card">
        <CompanyAvatar name={company.name} initials={company.initials} color={company.color} size="md" className="!h-11 !w-11" />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold leading-5 text-ink">{company.name}</p>
          <p className="text-[13px] font-semibold leading-[18px] text-brand-600">
            <span className="capitalize">{company.plan}</span> plan
            {company.status !== 'verified' && (
              <span className={cn('ml-2 text-xs', company.status === 'suspended' ? 'text-danger' : 'text-amber-700')}>
                · {company.status === 'suspended' ? 'Suspended' : 'Verification pending'}
              </span>
            )}
          </p>
        </div>
      </div>

      <nav aria-label="Employer" className="rounded-2xl border border-line bg-white p-3 shadow-card">
        <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 lg:mx-0 lg:flex-col lg:gap-0 lg:overflow-visible lg:px-0">
          {NAV.map((n) => {
            const on = active(n);
            const inner = (
              <>
                <n.icon className={cn('h-[18px] w-[18px] shrink-0', on ? 'text-lime' : 'text-ink-muted')} aria-hidden />
                <span>{n.label}</span>
                {n.soon && <span className="ml-auto rounded bg-page px-1.5 py-0.5 text-[10px] font-semibold text-ink-subtle">Soon</span>}
              </>
            );
            const cls = cn(
              'flex h-10 shrink-0 items-center gap-3 whitespace-nowrap rounded-xl px-3.5 text-sm font-semibold',
              on ? 'bg-forest text-lime' : 'text-ink-soft hover:bg-page',
              n.soon && 'cursor-default text-ink-subtle hover:bg-transparent',
            );
            return (
              <li key={n.href}>
                {n.soon ? (
                  <span className={cls} aria-disabled="true" title="পরের step-এ আসবে">
                    {inner}
                  </span>
                ) : (
                  <Link href={n.href} className={cls} aria-current={on ? 'page' : undefined}>
                    {inner}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <Link
        href="/employer/jobs/new"
        className="flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 text-[15px] font-semibold text-white transition-colors hover:bg-brand-700"
      >
        <Plus className="h-4 w-4" aria-hidden /> Post a Job
      </Link>
    </aside>
  );
}
