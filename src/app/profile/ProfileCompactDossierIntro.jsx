import { ChevronDown } from 'lucide-react';
import { PROFILE_JUMP_LINKS } from './profileViewLayout';

/**
 * Compact/PWA entry to the full biodata dossier (collapsed by default).
 */
export function ProfileCompactDossierIntro({
  onExpandAll,
  onJump,
  title = 'Full profile details',
  subtitle = 'Highlights are in the story above. Tap a section to expand the complete biodata.',
  expandLabel = 'Expand all',
}) {
  return (
    <section
      data-profile-story-shell="dossier-intro"
      className="rounded-[28px] border border-[#E8DDD4] dark:border-[#2d3148] bg-white dark:bg-[#1c1f2e] p-4 shadow-[0px_2px_12px_rgba(0,0,0,0.04)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">{title}</h3>
          <p className="mt-1 text-sm text-[#6B7280] dark:text-[#9CA3AF] leading-relaxed">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onExpandAll}
          className="flex-shrink-0 inline-flex items-center gap-1 min-h-[40px] px-3 rounded-full text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] hover:bg-[#6B142820] transition-colors"
        >
          {expandLabel}
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {PROFILE_JUMP_LINKS.map((link) => (
          <button
            key={link.id}
            type="button"
            onClick={() => onJump?.(link.id)}
            className="min-h-[36px] px-3 rounded-full text-sm font-medium border border-[#E8DDD4] dark:border-[#2d3148] text-[#374151] dark:text-[#b8bcd0] bg-[#FDF8F3] dark:bg-[#252a3f] hover:border-[#6B1428]/40 transition-colors"
          >
            {link.label}
          </button>
        ))}
      </div>
    </section>
  );
}
