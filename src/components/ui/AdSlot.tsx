'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { Megaphone } from 'lucide-react';
import { CompanyAvatar } from './Avatar';
import { cn } from '@/lib/cn';

export interface Ad {
  /** Campaign id from jobfy-server: views / clicks are counted only when set. */
  id?: string;
  advertiser: string;
  initials?: string;
  title: string;
  subtitle?: string;
  cta?: string;
  href: string;
  /** Uploaded slot-size creative; without it the ad is a text card. */
  image?: string | null;
}

interface AdSlotProps {
  /** Slot ID from design/40 Ad Slot Map.png, e.g. "J-02". */
  slotId: string;
  /** Shown in the chip, e.g. "300×250", "In-feed", "Sponsored post". */
  sizeLabel: string;
  layout: 'banner' | 'sidebar' | 'tall';
  /** Nothing renders when there is no active ad for this slot (unless `house`). */
  ad: Ad | null | undefined;
  /** Empty slot → jobpi's own "Advertise here" card (not tracked, not counted as an ad). */
  house?: boolean;
  className?: string;
}

const VIEW_MS = 1000;

/** Counts one view per campaign × slot × browser tab session once half the ad has been on screen for 1 s (IAB rule). */
function useViewTracking(ref: React.RefObject<HTMLElement | null>, adId: string | undefined, slotId: string) {
  useEffect(() => {
    const el = ref.current;
    if (!adId || !el || typeof IntersectionObserver === 'undefined') return;
    const key = `jobpi:ad-view:${adId}:${slotId}`;
    try {
      if (sessionStorage.getItem(key)) return;
    } catch {
      /* storage blocked: still count, the server dedupes too */
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const send = () => {
      observer.disconnect();
      try {
        sessionStorage.setItem(key, '1');
      } catch {
        /* ignore */
      }
      fetch(`/api/ads/${encodeURIComponent(adId)}/view`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slotId }),
        keepalive: true,
      }).catch(() => undefined);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && document.visibilityState === 'visible') timer ??= setTimeout(send, VIEW_MS);
        else if (timer) {
          clearTimeout(timer);
          timer = undefined;
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [ref, adId, slotId]);
}

/**
 * One ad slot (README §7). Pages fetch the ad server-side (getActiveAd →
 * pageAds/toAdView); this shows it with the "Sponsored" label, reports the
 * view, and sends clicks through /api/ads/:id/click, which counts the click
 * and redirects to the advertiser's URL from the database.
 */
export function AdSlot({ slotId, sizeLabel, layout, ad, house = false, className }: AdSlotProps) {
  const ref = useRef<HTMLElement>(null);
  useViewTracking(ref, ad?.id, slotId);

  if (!ad) return house && layout !== 'banner' ? <HouseAd layout={layout} className={className} /> : null;

  const href = ad.id ? `/api/ads/${encodeURIComponent(ad.id)}/click?slot=${encodeURIComponent(slotId)}` : ad.href;
  const linkProps = { href, target: '_blank', rel: 'sponsored noopener noreferrer nofollow' } as const;
  const chip = (
    <span className="absolute right-2 top-2 z-10 rounded-md bg-forest/90 px-2 py-0.5 text-[10px] font-bold leading-[15px] tracking-[0.06em] text-lime">
      AD · {slotId} · {sizeLabel}
    </span>
  );
  const sponsored = <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ad-text">Sponsored</p>;
  const frame = cn('relative rounded-2xl border border-dashed border-ad-border bg-ad-card', className);

  if (ad.image) {
    return (
      <aside ref={ref} aria-label={`Sponsored: ${ad.advertiser}`} className={cn(frame, 'p-3')}>
        {chip}
        <div className="mb-2 px-1">{sponsored}</div>
        <a {...linkProps} className="block overflow-hidden rounded-xl">
          <Image
            src={ad.image}
            alt={`${ad.advertiser}: ${ad.title}`}
            width={layout === 'banner' ? 970 : 300}
            height={layout === 'banner' ? 120 : layout === 'tall' ? 600 : 250}
            sizes={layout === 'banner' ? '(min-width: 1024px) 900px, 100vw' : '320px'}
            className="h-auto w-full"
          />
        </a>
      </aside>
    );
  }

  const cta = (
    <a
      {...linkProps}
      className={cn(
        'inline-flex items-center justify-center bg-forest text-white hover:bg-forest-700',
        layout === 'banner' ? 'h-9 rounded-[10px] px-3.5 text-[13px] font-bold' : 'h-11 w-full rounded-xl px-4 text-[15px] font-semibold',
      )}
    >
      {ad.cta || 'Learn more'}
    </a>
  );
  const logo = <CompanyAvatar name={ad.advertiser} initials={ad.initials} color="brown" size={layout === 'banner' ? 'lg' : 'md'} />;

  return (
    <aside ref={ref} aria-label={`Sponsored: ${ad.advertiser}`} className={frame}>
      {chip}
      {layout === 'banner' ? (
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-[22px] sm:px-7 sm:py-4">
          {logo}
          <div className="min-w-0 flex-1">
            {sponsored}
            <p className="mt-0.5 text-lg font-bold leading-7 text-ink sm:text-xl sm:leading-7">{ad.title}</p>
            {ad.subtitle && <p className="text-sm text-ink-muted">{ad.subtitle}</p>}
          </div>
          <div className="shrink-0 sm:pt-1.5">{cta}</div>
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

/** jobpi's own card in an empty sidebar slot. */
function HouseAd({ layout, className }: { layout: 'sidebar' | 'tall'; className?: string }) {
  return (
    <aside
      aria-label="Advertise on jobpi"
      className={cn(
        'flex flex-col rounded-2xl border border-dashed border-ad-border bg-ad-card p-6',
        layout === 'tall' ? 'min-h-[480px]' : 'min-h-[300px]',
        className,
      )}
    >
      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-forest text-lime">
        <Megaphone className="h-5 w-5" aria-hidden />
      </span>
      <p className="mt-4 text-lg font-bold leading-snug text-ink">এখানে তোমার ad</p>
      <p className="mt-1 text-sm text-ink-muted">
        Diploma engineer আর polytechnic student-দের কাছে পৌঁছাও — technology আর division দিয়ে target করো।
      </p>
      <Link
        href="/pricing#advertise"
        className="mt-auto inline-flex h-10 w-full items-center justify-center rounded-xl border border-forest px-4 text-sm font-semibold text-forest hover:bg-forest hover:text-white"
      >
        Advertise on jobpi
      </Link>
    </aside>
  );
}
