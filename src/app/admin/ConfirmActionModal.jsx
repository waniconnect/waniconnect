import { AlertTriangle } from 'lucide-react';

export function ConfirmActionModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'default',
  loading = false,
  onCancel,
  onConfirm,
}) {
  if (!open) return null;

  const confirmClass =
    variant === 'danger'
      ? 'bg-red-600 hover:bg-red-700 text-white'
      : 'bg-[#6B1428] hover:bg-[#5A1020] text-white';

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/45" onClick={loading ? undefined : onCancel} />
      <div className="relative w-full max-w-md rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] bg-white dark:bg-[#1c1f2e] p-5 shadow-xl">
        <div className="flex items-start gap-3">
          <span className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-lg font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-[#6B7280] dark:text-[#8b8fa8]">{message}</p>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="h-9 px-3 rounded-lg border border-[#E5E7EB] dark:border-[#2d3148] text-sm font-medium hover:bg-[#F8F9FB] dark:hover:bg-[#141726] disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`h-9 px-3 rounded-lg text-sm font-medium disabled:opacity-60 ${confirmClass}`}
          >
            {loading ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
