import { formatCount } from './format';

/** Below this a count says "nobody is here", so the site leaves it out. */
export const STAT_MIN = 50;

/** 2140 → "2,140"; under STAT_MIN (or unknown) → null, and the caller hides it. */
export const statText = (n: number | null | undefined): string | null => (n != null && n >= STAT_MIN ? formatCount(n) : null);
