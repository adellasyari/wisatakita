import { cn } from '@/lib/cn';
import { AlertTriangle, RotateCw } from 'lucide-react';
import { Button } from './Button';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({
  title = 'Gagal Memuat Data',
  message = 'Terjadi gangguan sementara saat mengambil data. Silakan coba lagi.',
  onRetry,
  retryLabel = 'Coba Lagi',
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-card border border-status-dangerBorder/30 bg-status-dangerBg px-6 py-8 text-center',
        className,
      )}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-pill bg-surface text-status-dangerText shadow-soft">
        <AlertTriangle className="h-6 w-6" strokeWidth={1.5} />
      </div>
      <h3 className="text-subtitle font-semibold text-status-dangerText">{title}</h3>
      <p className="mt-1.5 max-w-[260px] text-label text-status-dangerText/90">{message}</p>
      {onRetry && (
        <div className="mt-4">
          <Button
            variant="danger"
            onClick={onRetry}
            leftIcon={<RotateCw className="h-4 w-4" strokeWidth={1.5} />}
          >
            {retryLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
