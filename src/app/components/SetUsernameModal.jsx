import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import {
  getUsernameFormatError,
  normalizeUsernameInput,
} from '../../services/usernameService';

const PRIMARY_BTN_GRADIENT = 'linear-gradient(135deg, #6B1428, #8B2540)';
const shellBorder = 'border-[#E8DDD4] dark:border-border';
const surfaceCard = `bg-card border ${shellBorder}`;
const textHeading = 'text-[#4A0D1C] dark:text-foreground';
const textBody = 'text-[#7A5C20] dark:text-muted-foreground';
const textMuted = 'text-muted-foreground';
const hoverRow = 'hover:bg-[#FDF8F3] dark:hover:bg-muted';
const focusRing = 'focus-within:ring-2 focus-within:ring-[#6B1428]/25 dark:focus-within:ring-[#E8D5A3]/25';

/**
 * Shared username editor (Settings Account + Home nudge).
 */
export function SetUsernameModal({
  currentUsername = '',
  onClose,
  onSave,
  saving = false,
  isCreator = false,
}) {
  const { t } = useTranslation();
  const [value, setValue] = useState(currentUsername || '');
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    const normalized = normalizeUsernameInput(value);
    if (getUsernameFormatError(normalized)) {
      setError(t('settings.username.errFormat'));
      return;
    }
    setError('');
    try {
      await onSave(normalized);
    } catch (err) {
      const status = err?.response?.status;
      const message = err?.response?.data?.message;
      if (status === 409 || message === 'This username is not available') {
        setError(t('settings.username.errTaken'));
        return;
      }
      setError(typeof message === 'string' && message ? message : t('settings.username.errSave'));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 dark:bg-black/60 p-3 sm:p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: 12 }}
        transition={{ duration: 0.18 }}
        className={`${surfaceCard} w-full max-w-md rounded-t-[24px] sm:rounded-[24px] overflow-hidden shadow-[0px_24px_64px_rgba(0,0,0,0.18)]`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="set-username-title"
      >
        <div className="flex justify-center pt-2 sm:hidden">
          <div className="h-1.5 w-12 rounded-full bg-[#E8DDD4] dark:bg-elevated" />
        </div>
        <div className={`flex items-center justify-between px-5 py-4 border-b ${shellBorder}`}>
          <h3 id="set-username-title" className={`text-base font-semibold ${textHeading}`}>
            {currentUsername ? t('settings.username.editTitle') : t('settings.username.setTitle')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className={`min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl ${textMuted} ${hoverRow}`}
            aria-label={t('settings.close')}
          >
            <span className="text-lg leading-none">×</span>
          </button>
        </div>
        <div className="px-5 py-5 space-y-4">
          <p className={`text-sm ${textMuted} leading-relaxed`}>
            {isCreator ? t('settings.username.hintCreator') : t('settings.username.hintCandidate')}
          </p>
          <div>
            <label className={`block text-sm font-medium ${textBody} mb-1.5`} htmlFor="set-username-input">
              {t('settings.username.fieldLabel')}
            </label>
            <div className={`flex items-center rounded-2xl border ${shellBorder} overflow-hidden ${focusRing}`}>
              <span className={`pl-3 text-sm font-semibold ${textMuted}`}>@</span>
              <input
                id="set-username-input"
                type="text"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  if (error) setError('');
                }}
                className={`w-full bg-transparent px-2 py-3 text-sm ${textHeading} outline-none`}
                placeholder={t('settings.username.placeholder')}
              />
            </div>
          </div>
          {error ? <p className="text-sm text-[#EF4444]">{error}</p> : null}
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={saving}
            className="w-full min-h-[48px] rounded-2xl text-sm font-semibold text-white disabled:opacity-60"
            style={{ background: PRIMARY_BTN_GRADIENT }}
          >
            {saving ? t('settings.username.saving') : t('settings.username.save')}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
