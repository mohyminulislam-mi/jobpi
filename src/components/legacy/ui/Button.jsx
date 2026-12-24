import React from 'react';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  icon: Icon,
  iconPosition = 'left',
  ...props
}) {
  const base = 'inline-flex items-center justify-center font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none select-none cursor-pointer whitespace-nowrap shrink-0';

  const sizes = {
    sm: 'text-xs px-2.5 py-1.5 gap-1.5 rounded-lg',
    md: 'text-sm px-3.5 py-2 gap-2 rounded-lg',
    lg: 'text-sm px-4.5 py-2.5 gap-2 rounded-lg',
    icon: 'p-2 rounded-lg'
  };

  const variants = {
    primary: 'bg-forest text-white hover:bg-forest-700 active:bg-forest shadow-xs border border-transparent',
    secondary: 'bg-white text-ink-soft hover:bg-page hover:text-ink border border-line active:bg-chip shadow-xs',
    danger: 'bg-rose-600 text-white hover:bg-rose-700 active:bg-rose-800 shadow-xs border border-transparent',
    dangerOutline: 'bg-white text-rose-600 border border-rose-200 hover:bg-rose-50 active:bg-rose-100 shadow-xs',
    subtle: 'text-ink-soft hover:text-ink hover:bg-chip active:bg-line border border-transparent',
    brand: 'bg-emerald-600 text-white hover:bg-emerald-700 active:bg-emerald-800 shadow-xs border border-transparent'
  };

  return (
    <button
      className={`${base} ${sizes[size] || sizes.md} ${variants[variant] || variants.primary} ${className}`}
      disabled={disabled}
      {...props}
    >
      {Icon && iconPosition === 'left' && <Icon className="w-4 h-4 shrink-0" />}
      {children}
      {Icon && iconPosition === 'right' && <Icon className="w-4 h-4 shrink-0" />}
    </button>
  );
}
