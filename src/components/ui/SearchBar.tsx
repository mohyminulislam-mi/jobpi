import { ChevronDown, GraduationCap, MapPin, Search } from 'lucide-react';
import { cn } from '@/lib/cn';

interface SearchBarProps {
  /** Form submits as GET to this path, e.g. "/jobs". */
  action: string;
  keywordPlaceholder?: string;
  technologyOptions: { value: string; label: string }[];
  technologyPlaceholder?: string;
  locationPlaceholder?: string;
  /** Location as a select (`div` param, e.g. divisions on Internship) instead of free text. */
  locationOptions?: { value: string; label: string }[];
  /** Pre-filled values, e.g. from the current URL. */
  defaults?: { q?: string; tech?: string; location?: string; div?: string };
  /** Other URL params to keep on submit (e.g. Find Jobs sidebar filters). */
  hidden?: Record<string, string>;
  /** Lower bar for page heroes (Internship). */
  compact?: boolean;
  className?: string;
}

/**
 * Keyword + technology + location + Search. Used on Home, Find Jobs and Internship.
 * Plain GET form: works without JS and keeps filters in the URL.
 */
export function SearchBar({
  action,
  keywordPlaceholder = 'Job title or keyword',
  technologyOptions,
  technologyPlaceholder = 'Technology',
  locationPlaceholder = 'Location',
  locationOptions,
  defaults = {},
  hidden = {},
  compact = false,
  className,
}: SearchBarProps) {
  const cell = cn('flex items-center gap-3 rounded-xl bg-page px-[18px] text-[15px] text-ink', compact ? 'h-12' : 'h-14');
  return (
    <form
      action={action}
      role="search"
      className={cn(
        'flex flex-col gap-2 rounded-2xl border border-line bg-white p-2 shadow-soft md:flex-row md:items-center',
        className,
      )}
    >
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <label className={cn(cell, 'md:flex-[1.35]')}>
        <Search className="h-[18px] w-[18px] shrink-0 text-brand-600" aria-hidden />
        <span className="sr-only">Keyword</span>
        <input
          name="q"
          defaultValue={defaults.q}
          placeholder={keywordPlaceholder}
          className="w-full bg-transparent placeholder:text-ink-subtle focus:outline-none"
        />
      </label>
      <label className={cn(cell, 'relative md:min-w-[170px] md:flex-1')}>
        <GraduationCap className="h-[18px] w-[18px] shrink-0 text-brand-600" aria-hidden />
        <span className="sr-only">Technology</span>
        <select
          name="tech"
          defaultValue={defaults.tech ?? ''}
          className="w-full appearance-none bg-transparent pr-6 focus:outline-none"
        >
          <option value="">{technologyPlaceholder}</option>
          {technologyOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-4 h-4 w-4 text-brand-600" aria-hidden />
      </label>
      <label className={cn(cell, 'md:flex-1', locationOptions && 'relative md:min-w-[170px]')}>
        <MapPin className="h-[18px] w-[18px] shrink-0 text-brand-600" aria-hidden />
        <span className="sr-only">Location</span>
        {locationOptions ? (
          <>
            <select name="div" defaultValue={defaults.div ?? ''} className="w-full appearance-none bg-transparent pr-6 focus:outline-none">
              <option value="">{locationPlaceholder}</option>
              {locationOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-4 h-4 w-4 text-brand-600" aria-hidden />
          </>
        ) : (
          <input
            name="location"
            defaultValue={defaults.location}
            placeholder={locationPlaceholder}
            className="w-full bg-transparent placeholder:text-ink-subtle focus:outline-none"
          />
        )}
      </label>
      <button
        type="submit"
        className={cn('cursor-pointer rounded-xl bg-brand-600 text-[15px] font-semibold text-white transition-colors hover:bg-brand-700', compact ? 'h-12 px-5' : 'h-14 px-7')}
      >
        Search
      </button>
    </form>
  );
}
