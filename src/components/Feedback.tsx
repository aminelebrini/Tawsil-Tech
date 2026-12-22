import { AlertCircle, CheckCircle2, Inbox, Loader2, X } from 'lucide-react';

export function TableSkeleton({
  rows = 5,
  cols = 6,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <tr key={rowIdx} className="animate-pulse">
          {Array.from({ length: cols }).map((__, colIdx) => (
            <td key={colIdx} className="px-4 py-3">
              <div
                className={`h-3.5 rounded bg-slate-100 ${
                  colIdx === 0 ? 'w-10' : colIdx === cols - 1 ? 'w-16 ml-auto' : 'w-24'
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-12 px-4 flex flex-col items-center justify-center text-center gap-2.5">
      <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-400">
        <Inbox className="w-5 h-5" strokeWidth={1.75} />
      </div>
      <p className="text-sm font-medium text-slate-900">{title}</p>
      {description && <p className="text-xs text-slate-500 max-w-sm leading-relaxed">{description}</p>}
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

export function ErrorAlert({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss?: () => void;
}) {
  if (!message) return null;
  return (
    <div className="px-3 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between gap-2">
      <span className="flex items-center gap-2 min-w-0">
        <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
        <span className="break-words">{message}</span>
      </span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="p-1 rounded-md hover:bg-rose-100 shrink-0 text-rose-500"
          aria-label="Dismiss error"
        >
          <X className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>
      )}
    </div>
  );
}

export function SuccessToast({
  message,
  onClose,
}: {
  message: string;
  onClose: () => void;
}) {
  if (!message) return null;
  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-white border border-slate-200 border-l-4 border-l-emerald-500 rounded-lg shadow-lg px-4 py-3 flex items-center gap-3 text-sm text-slate-800">
      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" strokeWidth={1.75} />
      <span className="flex-1">{message}</span>
      <button
        type="button"
        onClick={onClose}
        className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
        aria-label="Close notification"
      >
        <X className="w-4 h-4" strokeWidth={1.75} />
      </button>
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs text-slate-500">
      <Loader2 className="w-4 h-4 animate-spin text-blue-600" strokeWidth={1.75} />
      {label && <span>{label}</span>}
    </span>
  );
}
