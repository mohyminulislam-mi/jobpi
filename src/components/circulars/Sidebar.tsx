import Link from 'next/link';
import { BellRing } from 'lucide-react';
import { Badge, Button, Card, type BadgeVariant } from '@/components/ui';
import { TECHNOLOGY_BY_KEY } from '@/lib/constants';
import type { ExamTrackerItem } from '@/lib/db';
import type { Technology } from '@/lib/types';
import { circularDate } from './shared';

const stageChip: Record<ExamTrackerItem['stage'], { label: string; variant: BadgeVariant }> = {
  admit: { label: 'Admit', variant: 'warning' },
  exam: { label: 'Exam', variant: 'internship' },
  result: { label: 'Result', variant: 'success' },
};

/** Next admit-card exams / exams and the latest results (design 12). */
export function ExamTracker({ items }: { items: ExamTrackerItem[] }) {
  if (items.length === 0) return null;
  return (
    <Card>
      <h2 className="mb-4 text-lg font-bold text-ink">Exam Tracker</h2>
      <ul className="divide-y divide-line">
        {items.map((e) => (
          <li key={`${e.href}-${e.stage}`}>
            <Link href={e.href} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0 hover:opacity-80">
              <Badge variant={stageChip[e.stage].variant} className="mt-0.5 px-2.5 py-1">
                {stageChip[e.stage].label}
              </Badge>
              <span className="text-sm text-ink">
                {e.title} — {e.stage === 'result' ? 'Published' : e.date ? circularDate(e.date) : 'Soon'}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Lime "Circular Alert" card. The alerts arrive with Notifications (Step 17) and SMS (Step 24). */
export function CircularAlertCard({ technology, loggedIn, loginHref }: { technology?: Technology; loggedIn: boolean; loginHref: string }) {
  const what = technology ? `${TECHNOLOGY_BY_KEY[technology].label}-এর` : 'তোমার technology-র';
  return (
    <Card tone="lime">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest text-lime">
        <BellRing className="h-5 w-5" aria-hidden />
      </span>
      <p className="mt-4 text-xl font-extrabold">Circular Alert</p>
      <p className="mt-2 text-sm text-forest/80">{what} circular আসলেই SMS পাবে।</p>
      <Button href={loggedIn ? '/notifications#settings' : loginHref} variant="dark" fullWidth className="mt-5">
        Turn on SMS Alert
      </Button>
    </Card>
  );
}
