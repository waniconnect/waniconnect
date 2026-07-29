import { useMemo } from 'react';
import { PROFILE_DOSSIER_TABS } from './profileViewLayout';

/**
 * Sticky horizontal section pills for compact profile view.
 */
export function ProfileDossierTabBar({
  activeId = null,
  onSelect,
  showMatchTab = true,
  className = '',
}) {
  const tabs = useMemo(
    () => PROFILE_DOSSIER_TABS.filter((tab) => !tab.viewerOnly || showMatchTab),
    [showMatchTab],
  );

  return (
    <div
      data-profile-story-shell="dossier-tabs"
      className={`sticky top-[52px] z-20 -mx-3 px-3 py-2 bg-[#FDF8F3]/95 dark:bg-[#141726]/95 backdrop-blur-sm border-b border-[#E8DDD4]/80 dark:border-[#2d3148]/80 ${className}`}
    >
      <div className="flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {tabs.map((tab) => {
          const active = activeId === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelect?.(tab.id)}
              aria-current={active ? 'true' : undefined}
              className={`flex-shrink-0 min-h-[36px] px-3.5 rounded-full text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] ${
                active
                  ? 'bg-[#6B1428] dark:bg-[#E8D5A3] text-white dark:text-[#6B1428] shadow-sm'
                  : 'bg-[#FDF8F3] dark:bg-[#1c1f2e] text-[#374151] dark:text-[#b8bcd0] border border-[#E8DDD4] dark:border-[#2d3148]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
