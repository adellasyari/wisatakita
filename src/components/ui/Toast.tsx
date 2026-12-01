import { cn } from '@/lib/cn';
import { useToastStore, type ToastVariant } from '@/store/useToastStore';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import type { ReactNode } from 'react';

const VARIANT_CONFIG: Record<ToastVariant, { container: string; icon: ReactNode }> = {
  info: {
    container: 'bg-surface border-line text-ink',
    icon: <Info className="h-5 w-5 text-ocean" strokeWidth={1.5} />,
  },
  success: {
    container: 'bg-status-successBg border-status-successText/25 text-status-successText',
    icon: <CheckCircle2 className="h-5 w-5 text-status-successText" strokeWidth={1.5} />,
  },
  warning: {
    container: 'bg-status-warningBg border-status-warningText/25 text-status-warningText',
    icon: <AlertTriangle className="h-5 w-5 text-status-warningText" strokeWidth={1.5} />,
  },
  danger: {
    container: 'bg-status-dangerBg border-status-dangerBorder text-status-dangerText',
    icon: <AlertCircle className="h-5 w-5 text-status-dangerText" strokeWidth={1.5} />,
  },
};

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const dismissToast = useToastStore((s) => s.dismissToast);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none absolute inset-x-0 top-3 z-[60] mx-auto flex w-full max-w-[366px] flex-col gap-2 px-3 pt-safe md:pt-0"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const cfg = VARIANT_CONFIG[toast.variant];
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className={cn(
                'pointer-events-auto flex items-start gap-3 rounded-card border p-3.5 shadow-card',
                cfg.container,
              )}
            >
              <div className="mt-0.5 shrink-0">{cfg.icon}</div>
              <div className="min-w-0 flex-1">
                <p className="text-label font-semibold">{toast.title}</p>
                {toast.description && (
                  <p className="mt-0.5 text-caption opacity-90">{toast.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Tutup notifikasi"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-pill hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
