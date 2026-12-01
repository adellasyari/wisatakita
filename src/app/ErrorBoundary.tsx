import { Button, ErrorState } from '@/components/ui';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Terjadi kesalahan saat menampilkan halaman.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('WisataKita UI Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-canvas p-6">
          <ErrorState
            title="Halaman Mengalami Kendala"
            message={this.state.message}
            retryLabel="Muat Ulang"
            onRetry={() => window.location.reload()}
          />
          <Button
            variant="outline"
            onClick={() => {
              window.localStorage.removeItem('wisatakita-auth-v1');
              window.location.href = '/masuk';
            }}
          >
            Reset Sesi & Kembali ke Masuk
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
