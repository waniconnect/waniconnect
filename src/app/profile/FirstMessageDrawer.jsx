import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MessageCircle } from 'lucide-react';
import { ProfileBottomSheet } from './ProfileBottomSheet';
import { AiSuggestionChips } from '../components/AiSuggestionChips';
import { generateIcebreakers } from '../../services/profileService';

export const FIRST_MESSAGE_MAX_CHARS = 300;

const BRAND_MAROON = '#6B1428';
const BRAND_MAROON_LIGHT = '#8B2540';
const PRIMARY_BTN_GRADIENT = `linear-gradient(135deg, ${BRAND_MAROON}, ${BRAND_MAROON_LIGHT})`;

/**
 * Bottom sheet to send one first message (≤300 chars) that also sends INTEREST.
 */
export function FirstMessageDrawer({
  open,
  onClose,
  recipientFirstName,
  recipientPhotoUrl,
  recipientProfileId = null,
  onSend,
  sending = false,
}) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [localError, setLocalError] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const textareaRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const onSendRef = useRef(onSend);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    onSendRef.current = onSend;
  }, [onSend]);

  useEffect(() => {
    if (!open) {
      setText('');
      setLocalError('');
      setSuggestions([]);
      setSuggestionsLoading(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open || !recipientProfileId) return undefined;
    let cancelled = false;
    setSuggestionsLoading(true);
    generateIcebreakers(recipientProfileId)
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data?.suggestions)
          ? data.suggestions.map((s) => String(s || '').trim()).filter(Boolean)
          : [];
        setSuggestions(list.slice(0, 3));
      })
      .catch(() => {
        if (!cancelled) setSuggestions([]);
      })
      .finally(() => {
        if (!cancelled) setSuggestionsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, recipientProfileId]);

  const displayName = String(recipientFirstName || '').trim() || t('profileView.firstMessage.themFallback');
  const remaining = FIRST_MESSAGE_MAX_CHARS - text.length;
  const canSend = text.trim().length > 0 && text.length <= FIRST_MESSAGE_MAX_CHARS && !sending;

  const title = useMemo(
    () => t('profileView.firstMessage.title', { name: displayName }),
    [displayName, t],
  );

  const handleClose = useCallback(() => {
    if (!sending) onCloseRef.current?.();
  }, [sending]);

  const handleSend = useCallback(async () => {
    const content = text.trim();
    if (!content) {
      setLocalError(t('profileView.firstMessage.emptyError'));
      return;
    }
    if (content.length > FIRST_MESSAGE_MAX_CHARS) {
      setLocalError(t('profileView.firstMessage.tooLongError', { max: FIRST_MESSAGE_MAX_CHARS }));
      return;
    }
    setLocalError('');
    await onSendRef.current?.(content);
  }, [text, t]);

  const applySuggestion = useCallback((value) => {
    setText(String(value || '').slice(0, FIRST_MESSAGE_MAX_CHARS));
    setLocalError('');
    requestAnimationFrame(() => textareaRef.current?.focus?.());
  }, []);

  return (
    <ProfileBottomSheet
      open={open}
      onClose={handleClose}
      title={title}
      labelledBy="first-message-drawer-title"
      maxWidthClass="sm:max-w-lg"
      initialFocusSelector="#first-message-input"
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-[#E8DDD4] dark:bg-muted">
            {recipientPhotoUrl ? (
              <img
                src={recipientPhotoUrl}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-sm font-bold text-[#6B1428]">
                {displayName.slice(0, 1).toUpperCase()}
              </span>
            )}
          </div>
          <p className="text-[13px] leading-snug text-[#6B5344] dark:text-muted-foreground">
            {t('profileView.firstMessage.interestNote', { name: displayName })}
          </p>
        </div>

        {(suggestionsLoading || suggestions.length > 0) ? (
          <AiSuggestionChips
            label={t('profileView.firstMessage.suggestionsLabel')}
            suggestions={suggestions}
            loading={suggestionsLoading}
            disabled={sending}
            onSelect={applySuggestion}
          />
        ) : null}

        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <label
              htmlFor="first-message-input"
              className="text-[13px] font-semibold text-[#1A1A1A] dark:text-foreground"
            >
              {t('profileView.firstMessage.writeMessage')}
            </label>
            <span
              className={`text-[12px] tabular-nums ${
                remaining < 0 ? 'text-[#B91C1C]' : 'text-[#8A7568] dark:text-muted-foreground'
              }`}
            >
              {text.length}/{FIRST_MESSAGE_MAX_CHARS}
            </span>
          </div>
          <textarea
            ref={textareaRef}
            id="first-message-input"
            value={text}
            onChange={(event) => {
              setText(event.target.value.slice(0, FIRST_MESSAGE_MAX_CHARS));
              if (localError) setLocalError('');
            }}
            rows={5}
            maxLength={FIRST_MESSAGE_MAX_CHARS}
            enterKeyHint="send"
            placeholder={t('profileView.firstMessage.placeholder', { name: displayName })}
            disabled={sending}
            className="w-full resize-none rounded-2xl border border-[#E8DDD4] bg-white px-4 py-3 text-[15px] leading-relaxed text-[#1A1A1A] placeholder:text-[#A69384] focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/12 disabled:opacity-60 dark:border-border dark:bg-background dark:text-foreground"
          />
          {localError ? (
            <p className="mt-1.5 text-[13px] text-[#B91C1C]" role="alert">
              {localError}
            </p>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => { void handleSend(); }}
          disabled={!canSend}
          className="w-full min-h-[52px] rounded-full flex items-center justify-center gap-2 text-[16px] font-bold text-white transition-all disabled:opacity-40 active:scale-[0.99]"
          style={{ background: PRIMARY_BTN_GRADIENT }}
        >
          {sending ? (
            <span className="w-5 h-5 rounded-full border-2 border-white/35 border-t-white animate-spin" />
          ) : (
            <>
              <MessageCircle className="w-4 h-4" aria-hidden />
              {t('profileView.firstMessage.sendMessage')}
            </>
          )}
        </button>
      </div>
    </ProfileBottomSheet>
  );
}
