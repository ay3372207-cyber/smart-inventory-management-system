import { AlertCircle, X } from 'lucide-react';

interface ErrorBannerProps {
  message: string;
  title?: string;
  onDismiss?: () => void;
}

export function ErrorBanner({
  message,
  title = 'Database or Request Error',
  onDismiss,
}: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-4 p-4 rounded-xl border border-red-200 bg-red-50 text-red-900"
    >
      <div className="flex items-start gap-3 min-w-0">
        <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-red-900">{title}</p>
          <p className="text-sm text-red-800 mt-0.5 break-words">{message}</p>
        </div>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          className="p-1.5 rounded-lg text-red-700 hover:bg-red-100 transition-colors shrink-0"
          aria-label="Dismiss error"
        >
          <X className="w-4 h-4" />
        </button>
      ) : null}
    </div>
  );
}
