import { cn } from '@/lib/cn';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: 'surface' | 'ghost' | 'ice' | 'ocean';
  size?: 'md' | 'mitra';
  badgeCount?: number;
  children: ReactNode;
}

const VARIANT_STYLES: Record<NonNullable<IconButtonProps['variant']>, string> = {
  surface: 'bg-surface text-ink shadow-soft hover:bg-slate-50 active:bg-slate-100',
  ghost: 'bg-transparent text-ink hover:bg-slate-100 active:bg-slate-200',
  ice: 'bg-iceblue text-ocean hover:bg-skyaccent/25 active:bg-skyaccent/35',
  ocean: 'bg-ocean text-white hover:bg-ocean-pressed active:bg-ocean-pressed',
};

export function IconButton({
  label,
  variant = 'surface',
  size = 'md',
  badgeCount,
  className,
  children,
  type = 'button',
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn(
        'tap-feedback relative inline-flex items-center justify-center rounded-pill',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent focus-visible:ring-offset-2',
        'disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100',
        size === 'mitra' ? 'h-[52px] w-[52px]' : 'h-11 w-11',
        VARIANT_STYLES[variant],
        className,
      )}
      {...props}
    >
      {children}
      {typeof badgeCount === 'number' && badgeCount > 0 && (
        <span
          aria-hidden="true"
          className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-pill bg-status-dangerBorder px-1 text-[10px] font-bold leading-none text-white"
        >
          {badgeCount > 9 ? '9+' : badgeCount}
        </span>
      )}
    </button>
  );
}
