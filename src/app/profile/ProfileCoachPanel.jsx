import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Sparkles } from 'lucide-react';
import { generateProfileCoach } from '../../services/profileService';
import { profileEditPath } from './OwnProfileFillCue';

/**
 * Own-preview AI coach — completeness tips with deep-links into edit.
 */
export function ProfileCoachPanel({
  profileId,
  enabled = false,
  flush = false,
  onNavigateEdit,
  className = '',
}) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState('');
  const [tips, setTips] = useState([]);

  useEffect(() => {
    if (!enabled || !profileId) return undefined;
    let cancelled = false;
    setLoading(true);
    generateProfileCoach(profileId)
      .then((data) => {
        if (cancelled) return;
        setSummary(String(data?.summary || '').trim());
        setTips(Array.isArray(data?.tips) ? data.tips : []);
      })
      .catch(() => {
        if (cancelled) return;
        setSummary('');
        setTips([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, profileId]);

  if (!enabled) return null;
  if (!loading && tips.length === 0 && !summary) return null;

  const wrap = flush
    ? `py-3 ${className}`
    : `rounded-xl border border-[#E8DDD4] dark:border-border bg-[#FDF8F3] dark:bg-card px-3.5 py-3 ${className}`;

  return (
    <div className={wrap.trim()}>
      <div className="mb-2 flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-[#6B1428] dark:text-[#E8D5A3]" aria-hidden />
        <p className="text-sm font-semibold text-[#4B5563] dark:text-muted-foreground">
          {t('profileView.coach.title')}
        </p>
      </div>
      {loading ? (
        <div className="space-y-2">
          <div className="h-4 w-4/5 animate-pulse rounded bg-[#E8DDD4]/80 dark:bg-muted" />
          <div className="h-10 animate-pulse rounded-xl bg-[#E8DDD4]/60 dark:bg-muted" />
        </div>
      ) : (
        <>
          {summary ? (
            <p className="mb-2.5 text-sm leading-relaxed text-[#4B5563] dark:text-muted-foreground">
              {summary}
            </p>
          ) : null}
          <ul className="space-y-1.5">
            {tips.map((tip) => (
              <li key={tip.id || tip.title}>
                <button
                  type="button"
                  onClick={() => {
                    const path = profileEditPath({
                      step: tip.step,
                      tab: tip.tab,
                    });
                    if (typeof onNavigateEdit === 'function') onNavigateEdit(path, tip);
                    else if (typeof window !== 'undefined') window.location.assign(path);
                  }}
                  className="flex w-full items-start gap-2 rounded-xl px-2 py-2 text-left transition-colors hover:bg-[#F7EFE6] dark:hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold text-[#1A1A1A] dark:text-foreground">
                      {tip.title}
                    </span>
                    <span className="mt-0.5 block text-[12px] leading-snug text-[#6B5344] dark:text-muted-foreground">
                      {tip.detail}
                    </span>
                  </span>
                  <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-[#6B1428] dark:text-[#E8D5A3]" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
