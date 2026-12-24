import React from 'react';

export function Input({
  label,
  error,
  helperText,
  id,
  className = '',
  icon: Icon,
  required = false,
  ...props
}) {
  const inputId = id || (label ? `input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-ink-soft mb-1.5">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      <div className="relative rounded-lg shadow-2xs">
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-subtle">
            <Icon className="w-4 h-4" />
          </div>
        )}
        <input
          id={inputId}
          required={required}
          className={`w-full text-sm bg-white border rounded-lg px-3 py-2 text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-600 transition-colors disabled:bg-page disabled:text-ink-muted ${
            Icon ? 'pl-9' : ''
          } ${error ? 'border-rose-400 focus:ring-rose-500 focus:border-rose-500' : 'border-line hover:border-brand-300'} ${className}`}
          {...props}
        />
      </div>
      {error && <p className="mt-1 text-xs text-rose-600 font-medium">{error}</p>}
      {helperText && !error && <p className="mt-1 text-xs text-ink-muted">{helperText}</p>}
    </div>
  );
}

export function Select({
  label,
  error,
  helperText,
  id,
  options = [],
  className = '',
  required = false,
  ...props
}) {
  const selectId = id || (label ? `select-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={selectId} className="block text-xs font-semibold text-ink-soft mb-1.5">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      <div className="relative rounded-lg shadow-2xs">
        <select
          id={selectId}
          required={required}
          className={`w-full text-sm bg-white border rounded-lg px-3 py-2 text-ink focus:outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-600 transition-colors disabled:bg-page disabled:text-ink-muted cursor-pointer ${
            error ? 'border-rose-400 focus:ring-rose-500 focus:border-rose-500' : 'border-line hover:border-brand-300'
          } ${className}`}
          {...props}
        >
          {options.map((opt) => {
            const val = typeof opt === 'string' ? opt : opt.value;
            const lbl = typeof opt === 'string' ? opt : opt.label;
            return (
              <option key={val} value={val}>
                {lbl}
              </option>
            );
          })}
        </select>
      </div>
      {error && <p className="mt-1 text-xs text-rose-600 font-medium">{error}</p>}
      {helperText && !error && <p className="mt-1 text-xs text-ink-muted">{helperText}</p>}
    </div>
  );
}

export function Textarea({
  label,
  error,
  helperText,
  id,
  rows = 3,
  className = '',
  required = false,
  ...props
}) {
  const textareaId = id || (label ? `textarea-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={textareaId} className="block text-xs font-semibold text-ink-soft mb-1.5">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      <div className="relative rounded-lg shadow-2xs">
        <textarea
          id={textareaId}
          rows={rows}
          required={required}
          className={`w-full text-sm bg-white border rounded-lg px-3 py-2 text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-600 transition-colors disabled:bg-page disabled:text-ink-muted resize-y ${
            error ? 'border-rose-400 focus:ring-rose-500 focus:border-rose-500' : 'border-line hover:border-brand-300'
          } ${className}`}
          {...props}
        />
      </div>
      {error && <p className="mt-1 text-xs text-rose-600 font-medium">{error}</p>}
      {helperText && !error && <p className="mt-1 text-xs text-ink-muted">{helperText}</p>}
    </div>
  );
}
