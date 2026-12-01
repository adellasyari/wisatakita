import { cn } from '@/lib/cn';
import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
  mitraSize?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    hint,
    error,
    leftIcon,
    rightSlot,
    type = 'text',
    mitraSize = false,
    id,
    className,
    disabled,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-label font-semibold text-ink">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3.5 text-muted">{leftIcon}</span>
        )}
        <input
          ref={ref}
          id={inputId}
          type={resolvedType}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          className={cn(
            'w-full rounded-button border bg-surface text-body text-ink placeholder:text-placeholder',
            'transition-colors duration-150',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent focus-visible:border-ocean',
            'hover:border-slate-300 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-muted',
            mitraSize ? 'min-h-[52px] text-[17px]' : 'min-h-[44px]',
            leftIcon ? 'pl-10' : 'pl-3.5',
            isPassword || rightSlot ? 'pr-11' : 'pr-3.5',
            error ? 'border-status-dangerBorder bg-status-dangerBg/30' : 'border-line',
            className,
          )}
          {...props}
        />
        {isPassword ? (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            className="absolute right-1.5 inline-flex h-10 w-10 items-center justify-center rounded-button text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Eye className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        ) : (
          rightSlot && <div className="absolute right-2.5 flex items-center">{rightSlot}</div>
        )}
      </div>
      {error ? (
        <p id={`${inputId}-error`} className="text-caption font-medium text-status-dangerText">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${inputId}-hint`} className="text-caption text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
});
