'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { CalendarDays } from 'lucide-react';
import { Select } from '@/components/ui';

const OPTIONS = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
  { value: '365', label: 'Last 12 months' },
];

/** Dashboard date range → `?days=`. */
export function RangeSelect({ days }: { days: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Select
      icon={CalendarDays}
      aria-label="Date range"
      value={String(days)}
      disabled={pending}
      onChange={(e) => start(() => router.push(`/employer?days=${e.target.value}`, { scroll: false }))}
      options={OPTIONS}
      className="!h-[42px]"
      wrapperClassName="sm:w-[200px]"
    />
  );
}
