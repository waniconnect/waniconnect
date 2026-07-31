import { ClipboardList } from 'lucide-react';

/**
 * Soft lock for Search / Chat / Matches when matching essentials are incomplete.
 */
export function MatchingEssentialsLockCard({
  access,
  onComplete,
  className = '',
  compact = false,
}) {
  const copy = access?.copy;
  const title = copy?.title || 'Finish your profile essentials';
  const body = copy?.body
    || 'Add community, residence, birth details, and a photo to unlock matching features.';
  const cta = copy?.cta || 'Complete profile';
  const labels = Array.isArray(access?.missingLabels) ? access.missingLabels : [];

  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center rounded-[26px] border border-[#E8C9A0]/80 bg-[linear-gradient(165deg,#FFF8F0_0%,#F8ECEF_55%,#F3E4D7_100%)] px-6 py-8 text-center shadow-[0_18px_40px_rgba(74,13,28,0.08)] dark:border-border dark:bg-card ${className}`}
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#6B1428]/10 text-[#6B1428] dark:bg-[#E8D5A3]/15 dark:text-[#E8D5A3]">
        <ClipboardList className="h-7 w-7" />
      </div>
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A7229]">
        Profile essentials
      </p>
      <h2 className={`mt-2 font-serif font-bold tracking-tight text-[#4A0D1C] dark:text-foreground ${compact ? 'text-xl' : 'text-2xl'}`}>
        {title}
      </h2>
      <p className={`mt-3 max-w-md leading-relaxed text-[#7A5C20] dark:text-muted-foreground ${compact ? 'text-sm' : 'text-sm sm:text-base'}`}>
        {body}
      </p>
      {labels.length > 0 ? (
        <ul className="mt-4 flex flex-wrap justify-center gap-1.5">
          {labels.map((label) => (
            <li
              key={label}
              className="rounded-full border border-[#E8C9A0]/80 bg-white/70 px-2.5 py-1 text-xs font-semibold text-[#6B1428] dark:border-border dark:bg-black/20 dark:text-[#E8D5A3]"
            >
              {label}
            </li>
          ))}
        </ul>
      ) : null}
      <button
        type="button"
        onClick={onComplete}
        className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#6B1428] px-6 text-sm font-semibold text-white"
      >
        {cta}
      </button>
    </div>
  );
}
