import type { Ad as AdView } from '@/components/ui/AdSlot';
import type { Ad } from '@/lib/types';

/** README §7: at most this many sponsored slots on one page. */
export const MAX_ADS_PER_PAGE = 3;

/** Server ad (getActiveAd) → what AdSlot renders; the slot tracks views / clicks by `id`. */
export function toAdView(ad: Ad | null | undefined): AdView | null {
  if (!ad) return null;
  return {
    id: ad.id,
    advertiser: ad.advertiser,
    initials: ad.advertiserInitials,
    title: ad.title,
    subtitle: ad.subtitle,
    cta: ad.cta,
    href: ad.url,
    image: ad.image ?? null,
  };
}

/**
 * The page's ads in slot order, ready for AdSlot: a campaign shows once per
 * page and anything past MAX_ADS_PER_PAGE becomes null (slot renders nothing).
 */
export function pageAds<T extends unknown[]>(...ads: { [K in keyof T]: Ad | null }): { [K in keyof T]: AdView | null } {
  const seen = new Set<string>();
  let shown = 0;
  return ads.map((ad) => {
    if (!ad || seen.has(ad.id) || shown >= MAX_ADS_PER_PAGE) return null;
    seen.add(ad.id);
    shown += 1;
    return toAdView(ad);
  }) as { [K in keyof T]: AdView | null };
}
