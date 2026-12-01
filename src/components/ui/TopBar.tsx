import { cn } from '@/lib/cn';
import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { IconButton } from './IconButton';

export interface TopBarProps {
  title: string;
  subtitle?: string;
  collapsed?: boolean;
  onBack?: () => void;
  leftSlot?: ReactNode;
  rightSlot?: ReactNode;
  largeTitle?: boolean;
  className?: string;
}

export function TopBar({
  title,
  subtitle,
  collapsed = false,
  onBack,
  leftSlot,
  rightSlot,
  largeTitle = true,
  className,
}: TopBarProps) {
  return (
    <header
      className={cn(
        'sticky top-0 z-20 border-b border-line/60 bg-canvas pt-safe transition-shadow duration-150',
        collapsed && 'border-line shadow-soft',
        className,
      )}
    >
      <div className="flex min-h-[52px] items-center justify-between gap-2 px-4">
        <div className="flex min-w-[44px] items-center">
          {onBack ? (
            <IconButton label="Kembali" variant="ghost" onClick={onBack}>
              <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
            </IconButton>
          ) : (
            leftSlot
          )}
        </div>

        <div
          className={cn(
            'flex-1 text-center transition-all duration-200',
            largeTitle
              ? collapsed
                ? 'translate-y-0 opacity-100'
                : 'pointer-events-none translate-y-1 opacity-0'
              : 'opacity-100',
          )}
        >
          <span className="line-clamp-1 text-body font-bold text-ink">{title}</span>
        </div>

        <div className="flex min-w-[44px] items-center justify-end gap-1">{rightSlot}</div>
      </div>

      {largeTitle && (
        <div
          className={cn(
            'overflow-hidden px-4 transition-all duration-200',
            collapsed ? 'max-h-0 pb-0 opacity-0' : 'max-h-24 pb-3 opacity-100',
          )}
        >
          <h1 className="text-display font-bold text-ink">{title}</h1>
          {subtitle && <p className="mt-0.5 text-label text-muted">{subtitle}</p>}
        </div>
      )}
    </header>
  );
}
