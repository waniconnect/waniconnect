import { useCallback, useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  ensurePushSubscriptionIfGranted,
  getPushDeliveryStatus,
  isPushSupported,
  subscribeToPush,
} from '../../services/pushNotificationsService';

const DISMISS_KEY = 'wani_push_prompt_dismissed_v1';
const brandMaroon = '#6B1428';
const brandMaroonLight = '#8B2540';
const primaryBtnGradient = `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})`;

/**
 * Soft in-app prompt (never fires the browser permission dialog on first paint).
 * Shown after login when push is available and permission is still "default".
 */
export function EnablePushPrompt({ className = '' }) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (!isPushSupported()) {
      setVisible(false);
      return;
    }
    if (typeof window !== 'undefined' && window.localStorage.getItem(DISMISS_KEY) === '1') {
      setVisible(false);
      return;
    }
    try {
      const status = await getPushDeliveryStatus();
      setVisible(
        status.serverEnabled
        && status.permission === 'default'
        && !status.subscribed,
      );
    } catch {
      setVisible(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const dismiss = () => {
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore
    }
    setVisible(false);
  };

  const enable = async () => {
    setBusy(true);
    try {
      await subscribeToPush();
      setVisible(false);
    } catch {
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  if (!visible) return null;

  return (
    <div
      className={`rounded-[24px] border border-[#E8DDD4] dark:border-border bg-white dark:bg-card px-4 py-4 shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none ${className}`}
      role="region"
      aria-label={t('pushPrompt.ariaLabel')}
    >
      <div className="flex gap-3 items-start">
        <div
          className="mt-0.5 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-2xl text-white"
          style={{ background: primaryBtnGradient }}
        >
          <Bell className="h-5 w-5" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[#4A0D1C] dark:text-foreground">
            {t('pushPrompt.title')}
          </p>
          <p className="mt-1 text-xs sm:text-sm text-[#8B7355] dark:text-muted-foreground leading-snug">
            {t('pushPrompt.body')}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void enable()}
              className="min-h-[40px] rounded-2xl px-4 text-sm font-semibold text-white disabled:opacity-60"
              style={{ background: primaryBtnGradient }}
            >
              {busy ? t('pushPrompt.enabling') : t('pushPrompt.enable')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={dismiss}
              className="min-h-[40px] rounded-2xl px-4 text-sm font-semibold text-[#8B7355] dark:text-muted-foreground hover:bg-[#F5EDE6] dark:hover:bg-muted"
            >
              {t('pushPrompt.notNow')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Call after auth is ready — refreshes endpoint if permission already granted. */
export function useQuietPushResubscribe(isAuthenticated) {
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let cancelled = false;
    const run = async () => {
      if (cancelled) return;
      await ensurePushSubscriptionIfGranted();
    };
    const timer = window.setTimeout(() => {
      void run();
    }, 1500);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isAuthenticated]);
}
