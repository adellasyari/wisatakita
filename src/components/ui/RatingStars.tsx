import { cn } from '@/lib/cn';
import { Star } from 'lucide-react';

export interface RatingStarsProps {
  value: number;
  onChange?: (rating: number) => void;
  size?: 'sm' | 'md' | 'lg';
  showValue?: boolean;
  reviewCount?: number;
}

const SIZE_MAP = {
  sm: 'h-3.5 w-3.5',
  md: 'h-4 w-4',
  lg: 'h-6 w-6',
};

export function RatingStars({
  value,
  onChange,
  size = 'md',
  showValue = false,
  reviewCount,
}: RatingStarsProps) {
  const interactive = typeof onChange === 'function';

  return (
    <div className="inline-flex items-center gap-1.5">
      <div
        className="inline-flex items-center gap-0.5"
        role={interactive ? 'radiogroup' : undefined}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= Math.round(value);
          if (interactive) {
            return (
              <button
                key={star}
                type="button"
                role="radio"
                aria-checked={star === Math.round(value)}
                aria-label={`${star} bintang`}
                onClick={() => onChange(star)}
                className="tap-feedback inline-flex h-11 w-11 items-center justify-center rounded-button hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent"
              >
                <Star
                  className={cn(
                    SIZE_MAP[size],
                    filled ? 'fill-amber-400 text-amber-400' : 'text-slate-300',
                  )}
                  strokeWidth={1.5}
                />
              </button>
            );
          }
          return (
            <Star
              key={star}
              className={cn(
                SIZE_MAP[size],
                filled ? 'fill-amber-400 text-amber-400' : 'text-slate-300',
              )}
              strokeWidth={1.5}
            />
          );
        })}
      </div>
      {showValue && (
        <span className="text-label font-semibold tabular-nums text-ink">
          {value.toFixed(1).replace('.', ',')}
        </span>
      )}
      {typeof reviewCount === 'number' && (
        <span className="text-caption text-muted">({reviewCount} ulasan)</span>
      )}
    </div>
  );
}
