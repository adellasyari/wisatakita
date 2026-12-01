import { cn } from '@/lib/cn';
import { motion } from 'framer-motion';

export interface LogoProps {
  variant?: 'mark' | 'lockup';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  subtitle?: string;
  tone?: 'default' | 'inverted';
  animateNeedle?: boolean;
  className?: string;
}

const BOX_SIZE_CLASSES = {
  sm: 'h-7 w-7 rounded-[9px]',
  md: 'h-9 w-9 rounded-[11px]',
  lg: 'h-12 w-12 rounded-[14px]',
  xl: 'h-20 w-20 rounded-[22px]',
};

const SVG_SIZE_CLASSES = {
  sm: 'h-5 w-5',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
  xl: 'h-12 w-12',
};

export function LogoMark({
  size = 'md',
  animateNeedle = false,
  className,
}: {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animateNeedle?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center border border-line/70 bg-surface shadow-soft',
        BOX_SIZE_CLASSES[size],
        className,
      )}
    >
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={SVG_SIZE_CLASSES[size]}
      >
        {/* Mountain & Location Pin silhouette */}
        <path
          d="M20 4.5C12.82 4.5 7 10.32 7 17.5c0 8.2 9.45 14.95 12.1 16.65a1.65 1.65 0 0 0 1.8 0C23.55 32.45 33 25.7 33 17.5 33 10.32 27.18 4.5 20 4.5Z"
          fill="#E0F2FE"
          stroke="#0284C7"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Subtle mountain ridge inside pin base */}
        <path
          d="M12.5 22.5 16.8 17.5 20.2 21 23.4 18.2 27.5 22.5"
          stroke="#38BDF8"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Thin compass ring */}
        <circle cx="20" cy="17.5" r="7.2" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.2" />

        {/* Compass needle (thin-line dual-tone, optionally oscillating) */}
        <motion.g
          style={{ originX: '20px', originY: '17.5px' }}
          initial={animateNeedle ? { rotate: -12 } : false}
          animate={animateNeedle ? { rotate: [-12, 8, -4, 0] } : undefined}
          transition={
            animateNeedle ? { duration: 1.35, delay: 0.2, ease: [0.22, 1, 0.36, 1] } : undefined
          }
        >
          <path d="M23.5 14 18.2 16.3 20 17.5 23.5 14Z" fill="#38BDF8" />
          <path d="M23.5 14 21.2 19.3 20 17.5 23.5 14Z" fill="#0284C7" />
          <path
            d="M16.5 21 18.2 16.3 20 17.5 21.2 19.3 16.5 21Z"
            stroke="#0284C7"
            strokeWidth="1.2"
            strokeLinejoin="round"
            fill="#FFFFFF"
          />
          <circle cx="20" cy="17.5" r="1.15" fill="#0284C7" />
        </motion.g>
      </svg>
    </div>
  );
}

export function Logo({
  variant = 'lockup',
  size = 'md',
  subtitle,
  tone = 'default',
  animateNeedle = false,
  className,
}: LogoProps) {
  if (variant === 'mark') {
    return <LogoMark size={size} animateNeedle={animateNeedle} className={className} />;
  }

  return (
    <div className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark size={size} animateNeedle={animateNeedle} />
      <div className="leading-none">
        <span
          className={cn(
            'block font-bold tracking-[-0.02em]',
            size === 'sm'
              ? 'text-[14px]'
              : size === 'lg'
                ? 'text-[20px]'
                : size === 'xl'
                  ? 'text-[24px]'
                  : 'text-[16px]',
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
