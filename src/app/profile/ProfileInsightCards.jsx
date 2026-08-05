import { useTranslation } from 'react-i18next';
import { Star } from 'lucide-react';

/**
 * Compact insight summary cards.
 * Tap opens the Kundali Milan sheet.
 */

function InsightCard({
  title,
  value,
  hint,
  icon: Icon,
  onOpen,
  accentClass = 'bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3]',
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="min-w-[9.5rem] flex-shrink-0 text-left rounded-2xl border border-[#E8DDD4] dark:border-border bg-card p-3.5 shadow-[0px_2px_10px_rgba(107,20,40,0.04)] hover:border-[#6B142840] dark:hover:border-[#E8D5A350] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]"
    >
      <div className="flex items-center gap-2 mb-2">
        <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${accentClass}`}>
          <Icon className="w-3.5 h-3.5" aria-hidden="true" />
        </span>
        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#9CA3AF] truncate">
          {title}
        </span>
      </div>
      <p className="text-lg font-semibold text-foreground leading-tight truncate">
        {value}
      </p>
      {hint ? (
        <p className="text-[11px] text-[#6B5344] dark:text-muted-foreground mt-1 leading-snug line-clamp-2">
          {hint}
        </p>
      ) : null}
    </button>
  );
}

/**
 * @param {{
 *   milanValue?: string,
 *   milanHint?: string,
 *   onOpen: (sectionId: string) => void,
 * }} props
 */
export function ProfileInsightCardRow({
  milanValue = '—',
  milanHint,
  onOpen,
}) {
  const { t } = useTranslation();

  return (
    <div
      data-profile-story-shell="insight-cards"
      className="flex gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
    >
      <InsightCard
        title={t('profileView.insights.milan')}
        value={milanValue}
        hint={milanHint || t('profileView.insights.milanHint')}
        icon={Star}
        onOpen={() => onOpen('kundaliMilan')}
      />
    </div>
  );
}
