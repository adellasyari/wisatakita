import { cn } from '@/lib/cn';
import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';

export interface TabBarItem {
  to: string;
  label: string;
  icon: ReactNode;
  badgeCount?: number;
  end?: boolean;
}

export interface TabBarProps {
  items: TabBarItem[];
  className?: string;
  mitraSize?: boolean;
}

export function TabBar({ items, className, mitraSize = false }: TabBarProps) {
  return (
    <nav
      aria-label="Navigasi utama"
      className={cn(
        'sticky bottom-0 z-30 border-t border-line bg-surface pb-safe pt-1.5',
        className,
      )}
    >
      <ul className="grid auto-cols-fr grid-flow-col items-center px-2">
        {items.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'tap-feedback relative flex flex-col items-center justify-center gap-0.5 rounded-button px-1 py-1 font-semibold transition-colors',
                  mitraSize ? 'min-h-[58px] text-[13px]' : 'min-h-[48px] text-[11px]',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent',
                  isActive ? 'text-ocean' : mitraSize ? 'text-ink/70 hover:text-ink' : 'text-placeholder hover:text-ink',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className="relative flex h-6 w-6 items-center justify-center">
                    {item.icon}
                    {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                      <span className="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-pill bg-status-dangerBorder px-1 text-[10px] font-bold text-white">
                        {item.badgeCount > 9 ? '9+' : item.badgeCount}
                      </span>
                    )}
                  </span>
                  <span className={cn('leading-tight', isActive ? 'font-bold' : 'font-medium')}>
                    {item.label}
                  </span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
