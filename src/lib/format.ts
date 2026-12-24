/** Display helpers. Pure functions, safe on server and client. */

const DAY = 24 * 60 * 60 * 1000;

/** 22000 → "22k", 38640 → "38.6k", 5000 → "5k", 800 → "800". */
export function compactNumber(n: number): string {
  if (Math.abs(n) < 1000) return String(n);
  const k = n / 1000;
  return `${Number.isInteger(k) ? k : Number(k.toFixed(1))}k`;
}

/** formatBDT(22000) → "BDT 22k". `full` → "BDT 22,000". */
export function formatBDT(n: number, opts: { full?: boolean } = {}): string {
  return `BDT ${opts.full ? n.toLocaleString('en-US') : compactNumber(n)}`;
}

/**
 * Salary line for job cards.
 * (22000, 30000) → "BDT 22k – 30k"; full → "BDT 22,000 – 30,000/month";
 * negotiable with no range → "Negotiable".
 */
export function formatSalaryRange(
  min: number | null,
  max: number | null,
  opts: { full?: boolean; negotiable?: boolean } = {},
): string {
  if (min == null && max == null) return 'Negotiable';
  const f = (n: number) => (opts.full ? n.toLocaleString('en-US') : compactNumber(n));
  const range = min != null && max != null && min !== max ? `${f(min)} – ${f(max)}` : f((min ?? max)!);
  return `BDT ${range}${opts.full ? '/month' : ''}`;
}

/** "BDT 16,000 – 38,640" → [16000, 38640]; no number → null. */
export function parseSalary(s: string): [number, number] | null {
  const nums = s.match(/\d[\d,]*/g)?.map((n) => Number(n.replace(/,/g, '')));
  return nums?.length ? [nums[0], nums[nums.length - 1]] : null;
}

/** 2140 → "2,140". With `plus` → "2,140+". */
export function formatCount(n: number, plus = false): string {
  return `${n.toLocaleString('en-US')}${plus ? '+' : ''}`;
}

/** Number of the calendar day in Bangladesh (UTC+6), whatever timezone the server is in. */
const dhakaDay = (d: Date) => Math.floor((d.getTime() + 6 * 3_600_000) / DAY);

/**
 * Calendar days (Asia/Dhaka) until the deadline: 0 = closes today, 1 = tomorrow.
 * Negative once the deadline time has passed.
 */
export function daysLeft(deadline: string | Date, now: Date = new Date()): number {
  const end = new Date(deadline);
  const days = dhakaDay(end) - dhakaDay(now);
  return end < now ? Math.min(days, -1) : days;
}

/** "5 days left", "1 day left", "Last day", "Expired". */
export function deadlineLabel(deadline: string | Date, now: Date = new Date()): string {
  const d = daysLeft(deadline, now);
  if (d < 0) return 'Expired';
  if (d === 0) return 'Last day';
  return `${d} day${d === 1 ? '' : 's'} left`;
}

/** "24 Dec · ৩ দিন বাকি", "24 Dec · আজ শেষ দিন", "24 Dec · সময় শেষ". */
export function deadlineText(deadline: string | Date, now: Date = new Date()): string {
  const d = daysLeft(deadline, now);
  const left = d < 0 ? 'সময় শেষ' : d === 0 ? 'আজ শেষ দিন' : `${toBanglaDigits(d)} দিন বাকি`;
  return `${shortDate(deadline)} · ${left}`;
}

/** "24 Dec" (Dhaka). */
export function shortDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short' });
}

/** Deadline urgency for colour: ≤5 days red, ≤14 amber, else green. */
export function deadlineTone(deadline: string | Date, now: Date = new Date()): 'danger' | 'warn' | 'ok' {
  const d = daysLeft(deadline, now);
  if (d <= 5) return 'danger';
  if (d <= 14) return 'warn';
  return 'ok';
}

/** "Just now", "5 minutes ago", "2 hours ago", "Today", "Yesterday", "3 days ago", "12 Dec 2026". */
export function timeAgo(date: string | Date, now: Date = new Date()): string {
  const then = new Date(date);
  const diff = now.getTime() - then.getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'Just now';
  if (min < 60) return `${min} minute${min === 1 ? '' : 's'} ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} hour${hr === 1 ? '' : 's'} ago`;
  const days = Math.floor(diff / DAY);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return formatDate(then);
}

/** "12 Dec 2026", the Dhaka calendar day even when the server runs in UTC. */
export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', year: 'numeric' });
}

export const formatDhakaDate = formatDate;

/** Deadline tile parts: { day: "09", month: "DEC" }. */
export function dayMonth(date: string | Date): { day: string; month: string } {
  const [day, month] = shortDate(date).split(' ');
  return { day: day.padStart(2, '0'), month: month.toUpperCase() };
}

/** Countdown for the Home govt circular card: { days, hours, minutes } until `date`. */
export function countdown(date: string | Date, now: Date = new Date()) {
  const ms = Math.max(0, new Date(date).getTime() - now.getTime());
  return {
    days: Math.floor(ms / DAY),
    hours: Math.floor((ms % DAY) / 3_600_000),
    minutes: Math.floor((ms % 3_600_000) / 60_000),
  };
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

/** "48,000+" → "৪৮,০০০+". Only digits change. */
export function toBanglaDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}
