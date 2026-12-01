import { cn } from '@/lib/cn';
import type { ReactNode } from 'react';
import { Button } from './Button';

export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-card bg-surface px-6 py-10 text-center shadow-card',
        className,
      )}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-pill bg-iceblue text-ocean">
        {icon}
      </div>
      <h3 className="text-subtitle font-semibold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-[260px] text-label text-muted">{description}</p>
      {actionLabel && onAction && (
        <div className="mt-5">
          <Button variant="secondary" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
