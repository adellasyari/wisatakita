import { cn } from '@/lib/cn';
import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'mitra';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-ocean text-white hover:bg-ocean-pressed active:bg-ocean-pressed shadow-soft disabled:bg-slate-200 disabled:text-slate-400',
  secondary:
    'bg-iceblue text-ocean hover:bg-skyaccent/25 active:bg-skyaccent/35 disabled:bg-slate-100 disabled:text-slate-400',
  outline:
    'bg-surface text-ink border border-line hover:bg-slate-50 active:bg-slate-100 disabled:bg-slate-50 disabled:text-slate-400',
  ghost: 'bg-transparent text-ocean hover:bg-iceblue/60 active:bg-iceblue disabled:text-slate-400',
  danger:
    'bg-status-dangerBg text-status-dangerText border border-status-dangerBorder hover:bg-red-100 active:bg-red-200 disabled:opacity-50',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] px-3.5 text-label',
  md: 'min-h-[44px] px-4 text-label font-semibold',
  lg: 'min-h-[48px] px-5 text-body font-semibold',
  mitra: 'min-h-[52px] px-6 text-body font-semibold',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={cn(
        'tap-feedback inline-flex items-center justify-center gap-2 rounded-button font-semibold select-none',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent focus-visible:ring-offset-2',
        'disabled:cursor-not-allowed disabled:active:scale-100',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : leftIcon}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  );
}
