import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Terjadi kesalahan pada aplikasi.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      let readableMessage = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage) as { error?: string; operationType?: string };
        if (parsed?.error) {
          readableMessage = `Operasi data (${parsed.operationType || 'sistem'}) gagal: ${parsed.error}`;
        }
      } catch {
        // Keep original message
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F7F8FC] dark:bg-[#0F172A] px-4 py-12">
          <div className="w-full max-w-lg rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 overflow-hidden shadow-sm">
            <div className="bg-[#2563EB] dark:bg-[#1D4ED8] px-6 py-4 text-white flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h1 className="text-lg font-bold tracking-tight">Terjadi Gangguan Sistem</h1>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                Aplikasi mengalami kendala saat memproses permintaan Anda. Silakan muat ulang tampilan untuk melanjutkan.
              </p>
              <div className="rounded-[18px] bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 px-4 py-3 text-xs text-red-700 dark:text-red-300 break-words">
                {readableMessage}
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={this.handleReset}
                  className="inline-flex items-center gap-2 rounded-[50px] bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold px-6 py-2.5 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Coba Lagi
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
