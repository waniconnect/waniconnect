import { useMemo } from 'react';
import { PROFILE_DOSSIER_TABS } from './profileViewLayout';

/**
 * Sticky horizontal section pills for compact profile view.
 *
 * Use semantic `bg-card` only — never `bg-white` / `bg-white/95` here.
 * Opacity white utilities are not covered by theme.css dark remaps, so the
 * sticky track stays stark white in dark mode (see profile screenshots).
 *
 * Also avoid `dark:text-[#6B1428]` on gold chips: theme.css remaps that
 * maroon utility to brand gold (!important) and labels disappear.
 */
export function ProfileDossierTabBar({
  activeId = null,
  onSelect,
  className = '',
}) {
  const tabs = useMemo(() => PROFILE_DOSSIER_TABS, []);

  return (
    <div
      data-profile-story-shell="dossier-tabs"
      className={`sticky top-[52px] z-20 -mx-5 px-5 py-2 bg-card border-b border-border ${className}`}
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
              className={`flex-shrink-0 min-h-[36px] px-3.5 rounded-full text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] dark:focus-visible:ring-[#E8D5A3] ${
                active
                  ? 'bg-[#6B1428] text-white dark:bg-[#E8D5A3] dark:text-background shadow-sm border border-transparent'
                  : 'bg-[#FDF8F3] text-[#374151] dark:bg-muted dark:text-muted-foreground border border-[#E8DDD4] dark:border-border'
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
