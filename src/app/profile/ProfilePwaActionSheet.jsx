import { useTranslation } from 'react-i18next';
import { ProfileBottomSheet } from './ProfileBottomSheet';

/**
 * iOS-style action sheet for PWA profile overflow (hide / block / report).
 * Overlays content — the bottom bar never shifts.
 */
export function ProfilePwaActionSheet({
  open,
  onClose,
  title,
  labelledBy = 'profile-pwa-action-sheet-title',
  actions = [],
  cancelLabel,
}) {
  const { t } = useTranslation();

  return (
    <ProfileBottomSheet open={open} onClose={onClose} title={title ?? t('profileView.pwa.moreOptions')} labelledBy={labelledBy}>
      <div className="space-y-1 -mt-1">
        {actions.map((action) => {
          const tone = action.tone || 'default';
          const textClass =
            tone === 'danger'
              ? 'text-[#DC2626]'
              : tone === 'success'
                ? 'text-[#166534] dark:text-[#86EFAC]'
                : 'text-foreground';
          const hoverClass =
            tone === 'danger'
              ? 'hover:bg-[#FEF2F2] dark:hover:bg-[#3f1f24]'
              : 'hover:bg-[#F7EFE6] dark:hover:bg-muted';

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
                      : 'bg-[#F7EFE6] dark:bg-muted text-[#374151] dark:text-muted-foreground'
                }`}>
                  {action.icon}
                </span>
              ) : null}
              <span className="min-w-0 flex-1">
                <span className={`block text-[15px] font-semibold leading-tight ${textClass}`}>
                  {action.label}
                </span>
                {action.description ? (
                  <span className="block text-[13px] text-muted-foreground mt-0.5 leading-snug">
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
        className="w-full mt-3 min-h-[52px] rounded-2xl border border-[#E8DDD4] dark:border-border text-[15px] font-semibold text-[#374151] dark:text-foreground hover:bg-[#F7EFE6] dark:hover:bg-muted transition-colors"
      >
        {cancelLabel ?? t('profileView.armCancel')}
      </button>
    </ProfileBottomSheet>
  );
}
