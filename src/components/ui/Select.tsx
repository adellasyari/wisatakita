import { cn } from '@/lib/cn';
import { ChevronDown } from 'lucide-react';
import { forwardRef, useId, type SelectHTMLAttributes } from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, error, options, placeholder, id, className, disabled, ...props },
  ref,
) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={selectId} className="block text-label font-semibold text-ink">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          className={cn(
            'min-h-[44px] w-full appearance-none rounded-button border bg-surface pl-3.5 pr-10 text-body text-ink',
            'transition-colors duration-150 hover:border-slate-300',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent focus-visible:border-ocean',
            'disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-muted',
            error ? 'border-status-dangerBorder' : 'border-line',
            className,
          )}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          strokeWidth={1.5}
        />
      </div>
      {error && <p className="text-caption font-medium text-status-dangerText">{error}</p>}
    </div>
  );
});
