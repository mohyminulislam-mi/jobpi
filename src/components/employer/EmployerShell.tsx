'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { EmployerSidebar, type SidebarCompany } from './EmployerSidebar';

/** Post a Job and Edit job use the full width (design 22): no sidebar. */
const isWizard = (path: string) => path === '/employer/jobs/new' || /^\/employer\/jobs\/[^/]+\/edit$/.test(path);

/** Sidebar + content (designs 23, 24). */
export function EmployerShell({ company, children }: { company: SidebarCompany; children: ReactNode }) {
  const path = usePathname();
  if (isWizard(path)) return <>{children}</>;
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-[26px]">
      <EmployerSidebar company={company} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
