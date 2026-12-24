'use client';

import { useId, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

/** Uncontrolled when `value` is undefined, controlled otherwise. */
function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (v: T) => void) {
  const [inner, setInner] = useState(defaultValue);
  const current = value !== undefined ? value : inner;
  const set = (v: T) => {
    if (value === undefined) setInner(v);
    onChange?.(v);
  };
  return [current, set] as const;
}

/* ---------- Checkbox (filter list row with optional count) ---------- */

interface CheckboxProps extends Omit<ComponentPropsWithoutRef<'input'>, 'type'> {
  label: ReactNode;
  count?: number;
}

export function Checkbox({ label, count, className, id, ...rest }: CheckboxProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <label htmlFor={inputId} className={cn('flex cursor-pointer items-center gap-2.5 py-[5px] text-[15px] leading-5 text-ink-soft', className)}>
      <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
        <input
          id={inputId}
          type="checkbox"
          className="peer h-5 w-5 cursor-pointer appearance-none rounded-md border border-[#C3D3CB] bg-white checked:border-brand-600 checked:bg-brand-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
          {...rest}
        />
        <Check className="pointer-events-none absolute h-3.5 w-3.5 text-white opacity-0 peer-checked:opacity-100" strokeWidth={3} aria-hidden />
      </span>
      <span className="flex-1">{label}</span>
      {count !== undefined && (
        <span className="rounded-md bg-chip px-1.5 py-0.5 text-xs text-ink-muted">{count.toLocaleString('en-US')}</span>
      )}
    </label>
  );
}

/* ---------- Toggle switch ---------- */

interface ToggleProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  label?: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  name?: string;
  /** Switch before the label (Setup Profile's B.Sc row) instead of at the far right. */
  switchFirst?: boolean;
  className?: string;
}

export function Toggle({ checked, defaultChecked = false, onChange, label, description, disabled, name, switchFirst, className }: ToggleProps) {
  const [on, setOn] = useControllable(checked, defaultChecked, onChange);
  const labelId = useId();
  const sw = (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-labelledby={label ? labelId : undefined}
      disabled={disabled}
      onClick={() => setOn(!on)}
      className={cn(
        'relative inline-flex h-[26px] w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors',
        'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100 disabled:opacity-50',
        on ? 'bg-brand-600' : 'bg-[#C9D8D0]',
      )}
    >
      <span className={cn('inline-block h-5 w-5 rounded-full bg-white shadow transition-transform', on ? 'translate-x-[21px]' : 'translate-x-[3px]')} />
      {name && <input type="hidden" name={name} value={on ? 'on' : 'off'} />}
    </button>
  );
  if (!label) return sw;
  return (
    <div className={cn('flex items-center', switchFirst ? 'flex-row-reverse justify-end gap-3' : 'justify-between gap-4', className)}>
      <div>
        <p id={labelId} className={cn('text-sm text-ink', !switchFirst && 'font-semibold')}>{label}</p>
        {description && <p className="text-xs text-ink-muted">{description}</p>}
      </div>
      {sw}
    </div>
  );
}

/* ---------- Single-select option groups ---------- */

export interface Option<T extends string = string> {
  value: T;
  label: ReactNode;
}

interface SelectGroupProps<T extends string> {
  options: Option<T>[];
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  name?: string;
  className?: string;
  'aria-label'?: string;
}

/** Fresher | 1–2 yr | 3–5 yr | 5+ — pill switch inside a grey track. */
export function SegmentedControl<T extends string>({ options, value, defaultValue, onChange, name, className, ...aria }: SelectGroupProps<T>) {
  const [current, set] = useControllable<T | undefined>(value, defaultValue, (v) => v && onChange?.(v));
  return (
    <div role="radiogroup" aria-label={aria['aria-label']} className={cn('inline-flex rounded-xl bg-page p-1', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={current === o.value}
          onClick={() => set(o.value)}
          className={cn(
            'flex-1 cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition-colors min-[360px]:whitespace-nowrap',
            current === o.value ? 'bg-white text-ink shadow-card' : 'text-ink-muted hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
      {name && <input type="hidden" name={name} value={current ?? ''} />}
    </div>
  );
}

/** All | Private | Govt … — rounded chips; dark when active. Also used as page tabs. */
export function FilterChips<T extends string>({
  options,
  value,
  defaultValue,
  onChange,
  name,
  className,
  tone = 'dark',
  size = 'md',
  ...aria
}: SelectGroupProps<T> & { tone?: 'dark' | 'brand'; size?: 'sm' | 'md' }) {
  const [current, set] = useControllable<T | undefined>(value, defaultValue, (v) => v && onChange?.(v));
  const active = tone === 'dark' ? 'bg-forest text-white border-forest' : 'bg-brand-50 text-brand-700 border-brand-500';
  return (
    <div role="radiogroup" aria-label={aria['aria-label']} className={cn('flex flex-wrap', size === 'sm' ? 'gap-1.5' : 'gap-2', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={current === o.value}
          onClick={() => set(o.value)}
          className={cn(
            'cursor-pointer rounded-full border font-semibold transition-colors',
            size === 'sm' ? 'px-3 py-[5px] text-[13px] leading-[18px]' : 'px-4 py-1.5 text-sm',
            current === o.value ? active : cn('border-line text-ink-muted hover:text-ink', size === 'sm' ? 'bg-chip' : 'bg-white'),
          )}
        >
          {o.label}
        </button>
      ))}
      {name && <input type="hidden" name={name} value={current ?? ''} />}
    </div>
  );
}

/** Big selectable box: Yes/No, technology grid (Civil, Electrical …). */
export function RadioCards<T extends string>({
  options,
  value,
  defaultValue,
  onChange,
  name,
  className,
  columns = 2,
  indicator = false,
  ...aria
}: SelectGroupProps<T> & { columns?: 2 | 3 | 4 | 5; indicator?: boolean }) {
  const [current, set] = useControllable<T | undefined>(value, defaultValue, (v) => v && onChange?.(v));
  const cols = { 2: 'grid-cols-2', 3: 'grid-cols-2 sm:grid-cols-3', 4: 'grid-cols-2 sm:grid-cols-4', 5: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5' };
  return (
    <div role="radiogroup" aria-label={aria['aria-label']} className={cn('grid gap-2.5', cols[columns], className)}>
      {options.map((o) => {
        const selected = current === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => set(o.value)}
            className={cn(
              'flex h-[46px] cursor-pointer items-center gap-3 rounded-xl border px-3 text-sm font-semibold transition-colors',
              indicator ? 'justify-start' : 'justify-center',
              selected ? 'border-brand-600 bg-brand-50/70 text-brand-600' : 'border-line bg-white text-ink hover:border-brand-300',
            )}
          >
            {indicator && (
              <span
                className={cn(
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2',
                  selected ? 'border-brand-600' : 'border-line',
                )}
              >
                {selected && <span className="h-2.5 w-2.5 rounded-full bg-brand-600" />}
              </span>
            )}
            {o.label}
          </button>
        );
      })}
      {name && <input type="hidden" name={name} value={current ?? ''} />}
    </div>
  );
}

/* ---------- Dual-thumb range slider (salary) ---------- */

interface RangeSliderProps {
  min: number;
  max: number;
  step?: number;
  value?: [number, number];
  defaultValue?: [number, number];
  onChange?: (value: [number, number]) => void;
  format?: (n: number) => string;
  /** Adds hidden inputs `${name}Min` and `${name}Max` for GET forms. */
  name?: string;
  className?: string;
}

export function RangeSlider({ min, max, step = 1000, value, defaultValue, onChange, format = (n) => n.toLocaleString('en-US'), name, className }: RangeSliderProps) {
  const [[lo, hi], set] = useControllable<[number, number]>(value, defaultValue ?? [min, max], onChange);
  const pct = (n: number) => ((n - min) / (max - min)) * 100;
  const thumb = 'range-thumb pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent';
  return (
    <div className={className}>
      <div className="relative h-6">
        <div className="absolute top-1/2 h-1.5 w-full -translate-y-1/2 rounded-full bg-line" />
        <div
          className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-brand-600"
          style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }}
        />
        <input
          type="range"
          aria-label="Minimum"
          min={min}
          max={max}
          step={step}
          value={lo}
          onChange={(e) => set([Math.min(Number(e.target.value), hi - step), hi])}
          className={thumb}
        />
        <input
          type="range"
          aria-label="Maximum"
          min={min}
          max={max}
          step={step}
          value={hi}
          onChange={(e) => set([lo, Math.max(Number(e.target.value), lo + step)])}
          className={thumb}
        />
      </div>
      <div className="mt-2 flex justify-between text-sm text-ink-muted">
        <span>{format(lo)}</span>
        <span>{format(hi)}</span>
      </div>
      {name && (
        <>
          <input type="hidden" name={`${name}Min`} value={lo} />
          <input type="hidden" name={`${name}Max`} value={hi} />
        </>
      )}
    </div>
  );
}
