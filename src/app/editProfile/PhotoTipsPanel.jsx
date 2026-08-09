import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Sparkles } from 'lucide-react';
import { generatePhotoTips } from '../../services/profileService';

/**
 * AI / template photo tips for the Edit Profile photos step.
 */
export function PhotoTipsPanel({ profileId, photoCount = 0, className = '' }) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [headline, setHeadline] = useState('');
  const [tips, setTips] = useState([]);

  useEffect(() => {
    if (!profileId) return undefined;
    let cancelled = false;
    setLoading(true);
    generatePhotoTips(profileId)
      .then((data) => {
        if (cancelled) return;
        setHeadline(String(data?.headline || '').trim());
        setTips(Array.isArray(data?.tips) ? data.tips.map((x) => String(x || '').trim()).filter(Boolean) : []);
      })
      .catch(() => {
        if (cancelled) return;
        setHeadline(t('profileView.photoTips.fallbackHeadline'));
        setTips([
          t('profileView.photoTips.fallback1'),
          t('profileView.photoTips.fallback2'),
          t('profileView.photoTips.fallback3'),
        ]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [profileId, photoCount, t]);

  return (
    <div
      className={`rounded-2xl border border-[#E8DDD4] bg-[#FDF8F3] px-3.5 py-3 dark:border-border dark:bg-card ${className}`.trim()}
    >
      <div className="mb-2 flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-[#6B1428] dark:text-[#E8D5A3]" aria-hidden />
        <p className="text-sm font-semibold text-[#4A0D1C] dark:text-foreground">
          {loading ? t('profileView.photoTips.loading') : (headline || t('profileView.photoTips.title'))}
        </p>
      </div>
      {loading ? (
        <div className="space-y-2">
          <div className="h-3 w-full animate-pulse rounded bg-[#E8DDD4]/80 dark:bg-muted" />
          <div className="h-3 w-5/6 animate-pulse rounded bg-[#E8DDD4]/80 dark:bg-muted" />
          <div className="h-3 w-4/5 animate-pulse rounded bg-[#E8DDD4]/80 dark:bg-muted" />
        </div>
      ) : (
        <ul className="space-y-1.5">
          {tips.map((tip) => (
            <li
              key={tip}
              className="flex gap-2 text-[13px] leading-snug text-[#6B5344] dark:text-muted-foreground"
            >
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6B1428] dark:bg-[#E8D5A3]" aria-hidden />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
