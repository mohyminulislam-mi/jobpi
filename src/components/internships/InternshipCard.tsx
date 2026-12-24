import { Check, MapPin } from 'lucide-react';
import { BookmarkButton } from '@/components/jobs/BookmarkButton';
import { ReportButton } from '@/components/site/ReportButton';
import { Badge, Card, CompanyAvatar } from '@/components/ui';
import { INTERNSHIP_PERK_LABEL, technologyLabel } from '@/lib/constants';
import type { InternshipWithCompany } from '@/lib/db';
import { InternshipApply, type ApplyState } from './InternshipApply';
import { stipendText } from './shared';

interface Props {
  internship: InternshipWithCompany;
  saved: boolean;
  loggedIn: boolean;
  apply: ApplyState;
}

/** One internship (design 11): company, chips, Duration / Stipend / Seats, perks, Apply. */
export function InternshipCard({ internship: i, saved, loggedIn, apply }: Props) {
  const tiles = [
    { label: 'Duration', value: `${i.durationMonths} month${i.durationMonths === 1 ? '' : 's'}` },
    { label: 'Stipend', value: stipendText(i.stipend) },
    { label: 'Seats', value: i.seatsLeft > 0 ? `${i.seatsLeft} left` : 'Full' },
  ];

  return (
    <Card className="flex h-full flex-col">
      <div className="flex items-start gap-4">
        <CompanyAvatar name={i.company.name} initials={i.company.initials} color={i.company.color} size="lg" />
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-bold leading-tight text-forest">{i.company.name}</h3>
          <p className="mt-1 flex items-center gap-1 text-sm text-ink-muted">
            <MapPin className="h-4 w-4 text-brand-600" aria-hidden /> {i.area || i.company.area}
          </p>
        </div>
        <BookmarkButton targetType="internship" targetId={i.id} initialSaved={saved} loggedIn={loggedIn} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Badge variant="internship">{i.title}</Badge>
        {i.technology.length > 0 && <Badge variant="success">{technologyLabel(i.technology)}</Badge>}
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-2">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-xl bg-page px-3 py-2.5">
            <dt className="text-xs text-ink-muted">{t.label}</dt>
            <dd className="font-bold text-ink">{t.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-auto flex items-end justify-between gap-3 pt-5">
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-ink-muted">
          {i.perks.map((p) => (
            <li key={p} className="flex items-center gap-1">
              <Check className="h-3.5 w-3.5" aria-hidden /> {INTERNSHIP_PERK_LABEL[p]}
            </li>
          ))}
        </ul>
        <InternshipApply internshipId={i.id} company={i.company.name} deadline={i.deadline} state={apply} />
      </div>
      <ReportButton targetType="internship" targetId={i.id} loggedIn={loggedIn} className="mt-4 self-start" />
    </Card>
  );
}
