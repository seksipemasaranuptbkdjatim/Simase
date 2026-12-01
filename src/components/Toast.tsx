import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { ToastMessage } from '../types/portal';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 max-w-md w-[calc(100vw-3rem)] sm:w-auto pointer-events-none"
    >
      {toasts.map((toast) => {
        const isSuccess = toast.type === 'success';
        const isError = toast.type === 'error';
        const Icon = isSuccess ? CheckCircle2 : isError ? XCircle : Info;

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-center gap-3 rounded-[50px] px-5 py-3 shadow-lg border text-sm font-medium transition-all ${
              isSuccess
                ? 'bg-emerald-600 text-white border-emerald-500'
                : isError
                ? 'bg-red-600 text-white border-red-500'
                : 'bg-[#0F172A] dark:bg-slate-800 text-white border-slate-700'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Tutup notifikasi"
              className="ml-1 rounded-full p-1 hover:bg-white/20 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
