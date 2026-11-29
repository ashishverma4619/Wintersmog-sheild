import { memo } from 'react';
import { AlertTriangle } from 'lucide-react';

interface GeminiErrorBannerProps {
  message: string;
  onFallback: () => void;
}

export const GeminiErrorBanner = memo(function GeminiErrorBanner({
  message,
  onFallback,
}: GeminiErrorBannerProps) {
  return (
    <div
      role="alert"
      className="rounded-2xl p-4 border border-rose-200 bg-rose-50 text-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print"
    >
      <div className="flex items-start gap-2.5 text-xs">
        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <p className="font-bold text-rose-950">Gemini Live Synthesis Unavailable</p>
          <p className="text-rose-800 mt-0.5">{message}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onFallback}
        className="px-3 py-1.5 rounded-lg bg-white border border-rose-300 hover:bg-rose-100 text-rose-800 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
      >
        Run Local Rule-Engine
      </button>
    </div>
  );
});
