import { Check, X } from 'lucide-react';

/**
 * Compact PWA Preference Fit checklist (Shaadi-inspired, WC theme).
 */
export function ProfilePreferenceFitCard({
  fit,
  compact = false,
  theirLabel = 'their',
}) {
  if (!fit || !fit.total) return null;

  return (
    <div
      data-profile-story-shell="preference-fit"
      className={
        compact
          ? 'rounded-[24px] border border-[#E8DDD4] dark:border-[#2d3148] bg-white dark:bg-[#1c1f2e] p-4 shadow-[0px_2px_12px_rgba(107,20,40,0.04)]'
          : 'bg-white dark:bg-[#1c1f2e] rounded-3xl p-4 sm:p-5 border border-[#E5E7EB] dark:border-[#2d3148]'
      }
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-[#9CA3AF] mb-1">
        Preference fit
      </p>
      <h3 className="text-lg font-bold text-[#1A1A1A] dark:text-[#e8e9f3] mb-3">
        You match {fit.met}/{fit.total} of {theirLabel} preferences
      </h3>
      <ul className="divide-y divide-[#E5E7EB] dark:divide-[#2d3148]">
        {fit.rows.map((row) => (
          <li key={row.key} className="flex items-start justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="text-xs text-[#9CA3AF]">{row.label}</p>
              <p className="text-[15px] font-medium text-[#1A1A1A] dark:text-[#e8e9f3] leading-snug">
                {row.value}
              </p>
            </div>
            {row.matched === true ? (
              <span className="w-8 h-8 rounded-full bg-[#6B1428] text-white flex items-center justify-center flex-shrink-0" aria-label="Match">
                <Check className="w-4 h-4" strokeWidth={2.5} />
              </span>
            ) : row.matched === false ? (
              <span className="w-8 h-8 rounded-full bg-[#E5E7EB] dark:bg-[#2d3148] text-[#9CA3AF] flex items-center justify-center flex-shrink-0" aria-label="No match">
                <X className="w-4 h-4" strokeWidth={2.5} />
              </span>
            ) : (
              <span className="text-xs text-[#9CA3AF] flex-shrink-0 pt-2">—</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
