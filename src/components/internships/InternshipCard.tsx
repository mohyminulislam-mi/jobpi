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
    <Card className="flex h-full flex-col !p-[22px]">
      <div className="flex items-center gap-3.5">
        <CompanyAvatar name={i.company.name} initials={i.company.initials} color={i.company.color} size="lg" className="!h-[52px] !w-[52px] !rounded-[14px] !text-lg" />
        <div className="min-w-0 flex-1">
          <h3 className="text-[17px] font-bold leading-6 text-forest">{i.company.name}</h3>
          <p className="flex items-center gap-1 text-sm leading-[19px] text-ink-muted">
            <MapPin className="h-4 w-4 text-brand-600" aria-hidden /> {i.area || i.company.area}
          </p>
        </div>
        <BookmarkButton targetType="internship" targetId={i.id} initialSaved={saved} loggedIn={loggedIn} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Badge variant="internship">{i.title}</Badge>
        {i.technology.length > 0 && <Badge variant="success">{technologyLabel(i.technology)}</Badge>}
      </div>

      <dl className="mt-3.5 grid grid-cols-3 gap-2.5">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-xl bg-page px-3 py-2">
            <dt className="text-xs text-ink-muted">{t.label}</dt>
            <dd className="text-[15px] font-bold leading-[21px] text-ink">{t.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-auto flex items-center justify-between gap-3 pt-[18px]">
        <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-muted">
          {i.perks.map((p) => (
            <li key={p} className="flex items-center gap-1">
              <Check className="h-3.5 w-3.5" aria-hidden /> {INTERNSHIP_PERK_LABEL[p]}
            </li>
          ))}
          <li className="flex">
            <ReportButton targetType="internship" targetId={i.id} loggedIn={loggedIn} className="!text-[13px] !font-medium !text-ink-subtle hover:!text-danger" />
          </li>
        </ul>
        <InternshipApply internshipId={i.id} company={i.company.name} deadline={i.deadline} state={apply} />
      </div>
    </Card>
  );
}
