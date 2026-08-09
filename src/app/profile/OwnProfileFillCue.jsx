import { useTranslation } from 'react-i18next';
import { Pencil, Sparkles } from 'lucide-react';

/**
 * Soft own-preview nudge for an incomplete field/section.
 * Keeps the filled-profile layout; invites edit without scolding.
 */
export function OwnProfileFillCue({
  label,
  hint,
  onEdit,
  compact = false,
  className = '',
  actionLabel = null,
  actionIcon = 'pencil',
  disabled = false,
}) {
  const { t } = useTranslation();
  const resolvedHint = hint ?? t('profileView.ownFillCue.notFilledYet');
  const resolvedAction = actionLabel ?? t('profileView.ownFillCue.edit');
  const Icon = actionIcon === 'sparkles' ? Sparkles : Pencil;

  if (typeof onEdit !== 'function') return null;

  return (
    <button
      type="button"
      onClick={onEdit}
      disabled={disabled}
      className={`group w-full text-left rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] disabled:opacity-60 ${
        compact
          ? 'py-0.5'
          : 'px-3 py-2.5 border border-dashed border-[#E8C4B8]/90 dark:border-[#6B1428]/45 bg-[#FDF6F4]/70 dark:bg-[#2A181C]/40 hover:border-[#6B1428]/45 dark:hover:border-[#E8D5A3]/50'
      } ${className}`.trim()}
    >
      <span className="flex items-start justify-between gap-2 min-w-0">
        <span className="min-w-0">
          {label ? (
            <span className={`block font-medium text-[#9CA3AF] leading-none ${compact ? 'text-[11px]' : 'text-[11px] mb-1'}`}>
              {label}
            </span>
          ) : null}
          <span
            className={`block font-semibold leading-snug text-[#9A3B4A] dark:text-[#E8B4BC] ${
              compact ? 'mt-0.5 text-[1.05rem] sm:text-[1.1rem]' : 'text-[14px]'
            }`}
          >
            {resolvedHint}
          </span>
        </span>
        <span className="flex-shrink-0 inline-flex items-center gap-1 text-[12px] font-bold text-[#6B1428] dark:text-[#E8D5A3] mt-0.5">
          <Icon className="w-3.5 h-3.5" aria-hidden="true" />
          {resolvedAction}
        </span>
      </span>
    </button>
  );
}

/** Build /profile/me/edit deep-link for a section. */
export function profileEditPath({ step, tab, sub, view } = {}) {
  const params = new URLSearchParams();
  if (step != null) params.set('step', String(step));
  if (tab) params.set('tab', tab);
  if (sub) params.set('sub', sub);
  if (view) params.set('view', view);
  const q = params.toString();
  return q ? `/profile/me/edit?${q}` : '/profile/me/edit';
}
