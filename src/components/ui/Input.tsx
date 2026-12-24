import { forwardRef, useId, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { ChevronDown, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

const control =
  'w-full rounded-xl border border-line bg-white text-sm font-normal text-ink placeholder:text-ink-subtle ' +
  'transition-shadow focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100 ' +
  'disabled:bg-page disabled:text-ink-subtle';

/** Label + control + hint/error. Wrap any control with it. */
export function Field({
  label,
  required,
  hint,
  error,
  htmlFor,
  className,
  children,
}: {
  label?: ReactNode;
  required?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={htmlFor} className="text-sm font-semibold text-ink">
          {label}
          {required && <span className="ml-0.5 text-danger">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs text-danger">{error}</p>
      ) : (
        hint && <p className="text-xs text-ink-muted">{hint}</p>
      )}
    </div>
  );
}

interface InputProps extends ComponentPropsWithoutRef<'input'> {
  icon?: LucideIcon;
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  wrapperClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { icon: Icon, label, hint, error, required, id, className, wrapperClassName, ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <Field label={label} required={required} hint={hint} error={error} htmlFor={inputId} className={wrapperClassName}>
      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
        )}
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          className={cn(control, 'h-12 px-3.5', Icon && 'pl-10', Icon && rest.type?.startsWith('date') && 'date-with-icon', !!error && 'border-danger', className)}
          {...rest}
        />
      </div>
    </Field>
  );
});

interface SelectProps extends ComponentPropsWithoutRef<'select'> {
  icon?: LucideIcon;
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  options: { value: string; label: string }[];
  placeholder?: string;
  wrapperClassName?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { icon: Icon, label, hint, error, required, id, options, placeholder, className, wrapperClassName, ...rest },
  ref,
) {
  const autoId = useId();
  const selectId = id ?? autoId;
  return (
    <Field label={label} required={required} hint={hint} error={error} htmlFor={selectId} className={wrapperClassName}>
      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
        )}
        <select
          ref={ref}
          id={selectId}
          required={required}
          className={cn(control, "h-12 cursor-pointer appearance-none pr-10 has-[option[value='']:checked]:text-ink-subtle", Icon ? 'pl-10' : 'pl-3.5', className)}
          {...rest}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
      </div>
    </Field>
  );
});

interface TextareaProps extends ComponentPropsWithoutRef<'textarea'> {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  wrapperClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, error, required, id, className, wrapperClassName, rows = 4, ...rest },
  ref,
) {
  const autoId = useId();
  const textareaId = id ?? autoId;
  return (
    <Field label={label} required={required} hint={hint} error={error} htmlFor={textareaId} className={wrapperClassName}>
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        required={required}
        className={cn(control, 'px-3.5 py-3', className)}
        {...rest}
      />
    </Field>
  );
});
