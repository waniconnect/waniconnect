import { ProfileBottomSheet } from './ProfileBottomSheet';

/**
 * iOS-style action sheet for PWA profile overflow (hide / block / report / like).
 * Overlays content — the bottom bar never shifts.
 */
export function ProfilePwaActionSheet({
  open,
  onClose,
  title = 'More options',
  labelledBy = 'profile-pwa-action-sheet-title',
  actions = [],
  cancelLabel = 'Cancel',
}) {
  return (
    <ProfileBottomSheet open={open} onClose={onClose} title={title} labelledBy={labelledBy}>
      <div className="space-y-1 -mt-1">
        {actions.map((action) => {
          const tone = action.tone || 'default';
          const textClass =
            tone === 'danger'
              ? 'text-[#DC2626]'
              : tone === 'success'
                ? 'text-[#166534] dark:text-[#86EFAC]'
                : 'text-[#1A1A1A] dark:text-[#e8e9f3]';
          const hoverClass =
            tone === 'danger'
              ? 'hover:bg-[#FEF2F2] dark:hover:bg-[#3f1f24]'
              : 'hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f]';

          return (
            <button
              key={action.id}
              type="button"
              role="menuitem"
              disabled={action.disabled}
              onClick={() => {
                onClose?.();
                action.onPress?.();
              }}
              className={`w-full flex items-center gap-3 px-3 py-3.5 rounded-2xl text-left transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[52px] ${hoverClass}`}
            >
              {action.icon ? (
                <span className={`inline-flex w-10 h-10 rounded-full items-center justify-center flex-shrink-0 ${
                  tone === 'danger'
                    ? 'bg-[#FEE2E2] dark:bg-[#3f1f24] text-[#DC2626]'
                    : tone === 'success'
                      ? 'bg-[#DCFCE7] dark:bg-[#163227] text-[#166534] dark:text-[#86EFAC]'
                      : 'bg-[#F3F4F6] dark:bg-[#252a3f] text-[#374151] dark:text-[#9CA3AF]'
                }`}>
                  {action.icon}
                </span>
              ) : null}
              <span className="min-w-0 flex-1">
                <span className={`block text-[15px] font-semibold leading-tight ${textClass}`}>
                  {action.label}
                </span>
                {action.description ? (
                  <span className="block text-[13px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 leading-snug">
                    {action.description}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={onClose}
        className="w-full mt-3 min-h-[52px] rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] text-[15px] font-semibold text-[#374151] dark:text-[#e8e9f3] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] transition-colors"
      >
        {cancelLabel}
      </button>
    </ProfileBottomSheet>
  );
}
