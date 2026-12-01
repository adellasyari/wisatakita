import { cn } from '@/lib/cn';

export interface BrandLogoProps {
  variant?: 'mark' | 'lockup';
  size?: 'sm' | 'md' | 'lg';
  subtitle?: string;
  tone?: 'default' | 'inverted';
  className?: string;
}

const MARK_SIZES = {
  sm: 'h-7 w-7',
  md: 'h-9 w-9',
  lg: 'h-12 w-12',
};

export function BrandMark({
  size = 'md',
  className,
}: {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn(MARK_SIZES[size], 'shrink-0', className)}
    >
      {/* White squircle tile with subtle border */}
      <rect
        x="2"
        y="2"
        width="44"
        height="44"
        rx="13"
        fill="#FFFFFF"
        stroke="#E2E8F0"
        strokeWidth="1.5"
      />

      {/* Outer pin silhouette */}
      <path
        d="M24 8.5C16.544 8.5 10.5 14.544 10.5 22c0 8.57 9.91 15.65 12.66 17.43a1.55 1.55 0 0 0 1.68 0C27.59 37.65 37.5 30.57 37.5 22c0-7.456-6.044-13.5-13.5-13.5Z"
        fill="#E0F2FE"
        stroke="#0284C7"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Inner compass ring */}
      <circle cx="24" cy="21.5" r="8.5" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.25" />

      {/* Cardinal ticks */}
      <path
        d="M24 14.2v1.3M24 27.5v1.3M16.7 21.5H18M30 21.5h1.3"
        stroke="#0284C7"
        strokeWidth="1.3"
        strokeLinecap="round"
      />

      {/* Dual-tone compass needle (North-East Ocean/Sky Blue, South-West Slate) */}
      <path d="M27.9 17.6 21.6 20.1 24 21.5l3.9-3.9Z" fill="#38BDF8" />
      <path d="M27.9 17.6 25.4 23.9 24 21.5l3.9-3.9Z" fill="#0284C7" />
      <path d="M20.1 25.4 21.6 20.1 24 21.5l-3.9 3.9Z" fill="#94A3B8" />
      <path d="M20.1 25.4 25.4 23.9 24 21.5l-3.9 3.9Z" fill="#0F172A" />

      {/* Center pivot */}
      <circle cx="24" cy="21.5" r="1.4" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1" />
    </svg>
  );
}

export function BrandLogo({
  variant = 'lockup',
  size = 'md',
  subtitle,
  tone = 'default',
  className,
}: BrandLogoProps) {
  if (variant === 'mark') {
    return <BrandMark size={size} className={className} />;
  }

  return (
    <div className={cn('inline-flex items-center gap-2.5', className)}>
      <BrandMark size={size} />
      <div className="leading-none">
        <span
          className={cn(
            'block font-bold tracking-[-0.02em]',
            size === 'sm' ? 'text-[14px]' : size === 'lg' ? 'text-[20px]' : 'text-[16px]',
            tone === 'inverted' ? 'text-white' : 'text-ink',
          )}
        >
          Wisata<span className={tone === 'inverted' ? 'text-skyaccent' : 'text-ocean'}>Kita</span>
        </span>
        {subtitle && (
          <span
            className={cn(
              'mt-0.5 block text-[11px] font-medium',
              tone === 'inverted' ? 'text-white/80' : 'text-muted',
            )}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
