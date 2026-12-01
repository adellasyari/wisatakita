import { cn } from '@/lib/cn';
import type { HTMLAttributes, ReactNode } from 'react';

export type BadgeVariant = 'ice' | 'success' | 'warning' | 'danger' | 'neutral';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  icon?: ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  ice: 'bg-iceblue text-ocean',
  success: 'bg-status-successBg text-status-successText',
  warning: 'bg-status-warningBg text-status-warningText',
  danger: 'bg-status-dangerBg text-status-dangerText border border-status-dangerBorder/40',
  neutral: 'bg-slate-100 text-muted',
};

export function Badge({ variant = 'ice', icon, children, className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-caption font-semibold leading-none',
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
