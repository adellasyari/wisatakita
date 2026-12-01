import { cn } from '@/lib/cn';

export interface SkeletonProps {
  className?: string;
  rounded?: 'sm' | 'md' | 'card' | 'pill';
}

const ROUNDED_MAP: Record<NonNullable<SkeletonProps['rounded']>, string> = {
  sm: 'rounded-md',
  md: 'rounded-button',
  card: 'rounded-card',
  pill: 'rounded-pill',
};

export function Skeleton({ className, rounded = 'md' }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse bg-slate-200/80', ROUNDED_MAP[rounded], className)}
    />
  );
}
