import { ToastContainer } from '@/components/ui';
import { cn } from '@/lib/cn';
import { WifiOff } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { RoleQuickSwitcher } from './RoleQuickSwitcher';

export interface MobileShellProps {
  children: ReactNode;
  className?: string;
}

export function MobileShell({ children, className }: MobileShellProps) {
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );

  useEffect(() => {
    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  return (
    <div className="flex min-h-[100dvh] w-full items-center justify-center bg-[#EEF2F6] md:px-6 md:py-7">
      <RoleQuickSwitcher />

      <div
        className={cn(
          'relative flex min-h-[100dvh] w-full flex-col overflow-hidden bg-canvas',
          'md:h-[844px] md:min-h-[844px] md:w-[404px] md:rounded-[48px] md:bg-[#1E293B] md:p-[7px] md:shadow-[0_28px_72px_rgba(15,23,42,0.18)]',
          className,
        )}
      >
        <div className="relative flex flex-1 flex-col overflow-hidden bg-canvas md:rounded-[41px] md:[transform:translateZ(0)]">
          <div
            aria-hidden="true"
            className="hidden h-10 shrink-0 items-center justify-between bg-transparent px-7 pt-2 md:flex"
          >
            <span className="text-[12px] font-semibold tracking-tight text-ink">09:41</span>
            <div className="h-[22px] w-[86px] rounded-pill bg-[#0F172A]" />
            <div className="flex items-center gap-1.5">
              <div className="flex items-end gap-[2px]">
                <span className="h-1.5 w-[2.5px] rounded-full bg-ink" />
                <span className="h-2 w-[2.5px] rounded-full bg-ink" />
                <span className="h-2.5 w-[2.5px] rounded-full bg-ink" />
                <span className="h-3 w-[2.5px] rounded-full bg-ink/30" />
              </div>
              <div className="flex h-[11px] w-[20px] items-center rounded-[3.5px] border border-ink/40 p-[1.5px]">
                <div className="h-full w-[13px] rounded-[1.5px] bg-ink" />
              </div>
            </div>
          </div>

          {isOffline && (
            <div
              role="status"
              className="flex items-center justify-center gap-2 bg-status-warningBg px-3 py-1.5 text-caption font-semibold text-status-warningText"
            >
              <WifiOff className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
              <span>Mode Offline — E-Ticket & paket tersimpan tetap tersedia</span>
            </div>
          )}

          <div className="relative flex flex-1 flex-col overflow-hidden">
            <ToastContainer />
            {children}
          </div>

          <div
            aria-hidden="true"
            className="hidden h-5 shrink-0 items-center justify-center bg-surface/95 pb-1 md:flex"
          >
            <div className="h-[4px] w-[118px] rounded-pill bg-ink/20" />
          </div>
        </div>
      </div>
    </div>
  );
}
