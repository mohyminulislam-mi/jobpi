import { CompanyAvatar } from './Avatar';
import { cn } from '@/lib/cn';

export interface Ad {
  advertiser: string;
  initials?: string;
  title: string;
  subtitle?: string;
  cta?: string;
  href: string;
}

interface AdSlotProps {
  /** Slot ID from design/40 Ad Slot Map.png, e.g. "J-02". */
  slotId: string;
  /** Shown in the chip, e.g. "300×250", "In-feed", "Sponsored post". */
  sizeLabel: string;
  layout: 'banner' | 'sidebar' | 'tall';
  /** Nothing renders when there is no active ad for this slot. */
  ad: Ad | null | undefined;
  className?: string;
}

/**
 * Presentational only. Step 7 (Ad system) adds the fetch by slot + targeting
 * and view/click tracking; pages pass the result in as `ad`.
 */
export function AdSlot({ slotId, sizeLabel, layout, ad, className }: AdSlotProps) {
  if (!ad) return null;
  const chip = (
    <span className="absolute right-3 top-3 rounded-md bg-forest px-2 py-0.5 text-[10px] font-bold tracking-wide text-lime">
      AD · {slotId} · {sizeLabel}
    </span>
  );
  const sponsored = <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ad-text">Sponsored</p>;
  const cta = (
    <a
      href={ad.href}
      target="_blank"
      rel="sponsored noopener noreferrer"
      className={cn(
        'inline-flex h-10 items-center justify-center rounded-xl bg-forest px-4 text-sm font-semibold text-white hover:bg-forest-700',
        layout !== 'banner' && 'w-full',
      )}
    >
      {ad.cta ?? 'Learn more'}
    </a>
  );
  const logo = <CompanyAvatar name={ad.advertiser} initials={ad.initials} color="brown" size={layout === 'banner' ? 'lg' : 'md'} />;

  return (
    <aside aria-label={`Sponsored: ${ad.advertiser}`} className={cn('relative rounded-2xl border border-dashed border-ad-border bg-ad-card', className)}>
      {chip}
      {layout === 'banner' ? (
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          {logo}
          <div className="min-w-0 flex-1">
            {sponsored}
            <p className="mt-0.5 text-lg font-bold leading-snug text-ink">{ad.title}</p>
            {ad.subtitle && <p className="text-sm text-ink-muted">{ad.subtitle}</p>}
          </div>
          <div className="sm:pt-4">{cta}</div>
        </div>
      ) : (
        <div className={cn('flex flex-col p-6', layout === 'tall' ? 'min-h-[480px]' : 'min-h-[300px]')}>
          {sponsored}
          <div className="mt-3">{logo}</div>
          <p className="mt-4 text-lg font-bold leading-snug text-ink">{ad.title}</p>
          {ad.subtitle && <p className="mt-1 text-sm text-ink-muted">{ad.subtitle}</p>}
          <div className="mt-auto pt-6">{cta}</div>
        </div>
      )}
    </aside>
  );
}
