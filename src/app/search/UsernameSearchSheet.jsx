import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { lookupUsername, normalizeUsernameInput } from '../../services/usernameService';

const BRAND_MAROON = '#6B1428';
const BRAND_MAROON_LIGHT = '#8B2540';
const PRIMARY_BTN_GRADIENT = `linear-gradient(135deg, ${BRAND_MAROON}, ${BRAND_MAROON_LIGHT})`;
const shellBorder = 'border-[#E8DDD4] dark:border-border';
const surfaceCard = `bg-card border ${shellBorder}`;
const textHeading = 'text-[#4A0D1C] dark:text-foreground';
const textMuted = 'text-muted-foreground';
const textBody = 'text-[#7A5C20] dark:text-muted-foreground';
const hoverRow = 'hover:bg-[#FDF8F3] dark:hover:bg-muted';
const focusRing =
  'focus:outline-none focus:ring-2 focus:ring-[#6B1428]/25 dark:focus:ring-[#E8D5A3]/30 focus:border-[#6B1428] dark:focus:border-[#E8D5A3]';

export function UsernameSearchSheet({ onClose, onFound }) {
  const { t } = useTranslation();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSearch = async () => {
    const username = normalizeUsernameInput(value);
    if (!username) {
      setError(t('discover.username.enter'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await lookupUsername(username);
      if (!res?.profileId) {
        setError(t('discover.username.notFound'));
        return;
      }
      onFound(res.profileId, username);
    } catch (err) {
      if (err?.response?.status === 429) {
        setError(t('discover.errors.rateLimited'));
        return;
      }
      setError(t('discover.username.notFound'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 dark:bg-black/60 p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="discover-username-title"
        className={`${surfaceCard} w-full max-w-md rounded-t-[24px] sm:rounded-[24px] overflow-hidden shadow-[0px_24px_64px_rgba(0,0,0,0.18)]`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex justify-center pt-2 sm:hidden">
          <div className="h-1.5 w-12 rounded-full bg-[#E8DDD4] dark:bg-elevated" />
        </div>
        <div className={`flex items-center justify-between px-5 py-4 border-b ${shellBorder}`}>
          <h2 id="discover-username-title" className={`text-base font-semibold ${textHeading}`}>
            {t('discover.username.title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className={`min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl ${textMuted} ${hoverRow}`}
            aria-label={t('discover.username.close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form
          className="px-5 py-5 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void handleSearch();
          }}
        >
          <p className={`text-sm ${textMuted} leading-relaxed`}>
            {t('discover.username.hint')}
          </p>
          <div>
            <label className={`block text-sm font-medium ${textBody} mb-1.5`} htmlFor="discover-username-input">
              {t('discover.username.fieldLabel')}
            </label>
            <div className={`flex items-center rounded-2xl border ${shellBorder} overflow-hidden ${focusRing}`}>
              <span className={`pl-3 text-sm font-semibold ${textMuted}`}>@</span>
              <input
                id="discover-username-input"
                type="text"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
                value={value}
                onChange={(event) => {
                  setValue(event.target.value);
                  if (error) setError('');
                }}
                className={`w-full bg-transparent px-2 py-3 text-sm ${textHeading} outline-none`}
                placeholder={t('discover.username.placeholder')}
              />
            </div>
          </div>
          {error ? <p className="text-sm text-[#EF4444]">{error}</p> : null}
          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[48px] rounded-2xl text-sm font-semibold text-white disabled:opacity-60"
            style={{ background: PRIMARY_BTN_GRADIENT }}
          >
            {busy ? t('discover.username.searching') : t('discover.username.search')}
          </button>
        </form>
      </div>
    </div>
  );
}
