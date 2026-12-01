import { cn } from '@/lib/cn';
import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'editorial' | 'interactive';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  children: ReactNode;
}

const PADDING_MAP: Record<NonNullable<CardProps['padding']>, string> = {
  none: 'p-0',
  sm: 'p-3.5',
  md: 'p-4',
  lg: 'p-5',
};

export function Card({
  variant = 'default',
  padding = 'md',
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-card',
        variant === 'editorial'
          ? 'bg-editorial border border-iceblue'
          : 'bg-surface border border-line/60 shadow-card',
        variant === 'interactive' &&
          'tap-feedback cursor-pointer transition-shadow hover:shadow-[0_8px_28px_rgba(15,23,42,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent',
        PADDING_MAP[padding],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
