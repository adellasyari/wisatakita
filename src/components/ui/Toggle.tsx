import { cn } from '@/lib/cn';
import { useId } from 'react';

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  size?: 'md' | 'mitra';
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  size = 'md',
}: ToggleProps) {
  const id = useId();
  const isMitra = size === 'mitra';

  return (
    <div className="flex items-center justify-between gap-3">
      {(label || description) && (
        <label
          htmlFor={id}
          className={cn(
            'flex-1 cursor-pointer select-none',
            disabled && 'cursor-not-allowed opacity-50',
          )}
        >
          {label && (
            <span
              className={cn(
                'block font-semibold text-ink',
                isMitra ? 'text-subtitle' : 'text-label',
              )}
            >
              {label}
            </span>
          )}
          {description && (
            <span className="mt-0.5 block text-caption text-muted">{description}</span>
          )}
        </label>
      )}
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'tap-feedback relative inline-flex shrink-0 items-center rounded-pill transition-colors duration-200',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent focus-visible:ring-offset-2',
          'disabled:cursor-not-allowed disabled:opacity-45',
          isMitra ? 'h-[40px] w-[72px] p-1' : 'h-[30px] w-[52px] p-0.5',
          checked ? 'bg-ocean' : 'bg-slate-300',
        )}
      >
        <span
          className={cn(
            'inline-block rounded-pill bg-surface shadow-soft transition-transform duration-200',
            isMitra ? 'h-8 w-8' : 'h-[26px] w-[26px]',
            checked ? (isMitra ? 'translate-x-8' : 'translate-x-[22px]') : 'translate-x-0',
          )}
        />
      </button>
    </div>
  );
}
