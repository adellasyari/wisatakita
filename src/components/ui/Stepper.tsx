import { cn } from '@/lib/cn';
import { Minus, Plus } from 'lucide-react';

export interface StepperProps {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  label?: string;
  disabled?: boolean;
  mitraSize?: boolean;
}

export function Stepper({
  value,
  onChange,
  min = 1,
  max = 20,
  label,
  disabled = false,
  mitraSize = false,
}: StepperProps) {
  const canDecrease = !disabled && value > min;
  const canIncrease = !disabled && value < max;

  return (
    <div className="flex items-center justify-between gap-3">
      {label && <span className="text-label font-semibold text-ink">{label}</span>}
      <div className="inline-flex items-center gap-2 rounded-pill bg-slate-100 p-1">
        <button
          type="button"
          aria-label="Kurangi jumlah"
          disabled={!canDecrease}
          onClick={() => canDecrease && onChange(value - 1)}
          className={cn(
            'tap-feedback inline-flex items-center justify-center rounded-pill bg-surface text-ink shadow-soft',
            'hover:bg-iceblue hover:text-ocean focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent',
            'disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100',
            mitraSize ? 'h-[48px] w-[48px]' : 'h-10 w-10',
          )}
        >
          <Minus className="h-4 w-4" strokeWidth={1.5} />
        </button>

        <span
          aria-live="polite"
          className="min-w-[36px] text-center text-body font-bold tabular-nums text-ink"
        >
          {value}
        </span>

        <button
          type="button"
          aria-label="Tambah jumlah"
          disabled={!canIncrease}
          onClick={() => canIncrease && onChange(value + 1)}
          className={cn(
            'tap-feedback inline-flex items-center justify-center rounded-pill bg-surface text-ink shadow-soft',
            'hover:bg-iceblue hover:text-ocean focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent',
            'disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100',
            mitraSize ? 'h-[48px] w-[48px]' : 'h-10 w-10',
          )}
        >
          <Plus className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
