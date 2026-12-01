import { cn } from '@/lib/cn';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  icon?: ReactNode;
}

export function Chip({
  selected = false,
  icon,
  children,
  className,
  type = 'button',
  ...props
}: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        'tap-feedback inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-pill px-4 text-label font-medium',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent focus-visible:ring-offset-2',
        'disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100',
        selected
          ? 'bg-ocean text-white shadow-soft hover:bg-ocean-pressed'
          : 'bg-surface text-muted shadow-soft hover:bg-iceblue hover:text-ocean',
        className,
      )}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </button>
  );
}
