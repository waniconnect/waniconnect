import { Check, X, Minus } from 'lucide-react';

function StatusIcon({ status }) {
  if (status === 'match') {
    return (
      <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-[#6B1428] dark:bg-[#E8D5A3]">
        <Check className="h-4 w-4 text-white dark:text-[#6B1428]" strokeWidth={3} aria-hidden="true" />
      </span>
    );
  }
  if (status === 'miss') {
    return (
      <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-[#F7EFE6] dark:bg-[#2d3148]">
        <X className="h-4 w-4 text-[#9CA3AF]" strokeWidth={2.5} aria-hidden="true" />
      </span>
    );
  }
  if (status === 'info') {
    return (
      <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-[#6B142812] dark:bg-[#E8D5A325]">
        <Minus className="h-4 w-4 text-[#6B1428] dark:text-[#E8D5A3]" strokeWidth={2.5} aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-[#F7EFE6] dark:bg-[#2d3148]">
      <span className="h-1.5 w-1.5 rounded-full bg-[#D1D5DB]" aria-hidden="true" />
    </span>
  );
}

function PreferenceRow({ label, value, status }) {
  return (
    <div className="flex items-start justify-between gap-3 py-3 border-b border-[#E8DDD4] dark:border-[#2d3148] last:border-0">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-[#9CA3AF] mb-0.5">{label}</p>
        <p className="text-base font-semibold text-[#1A1A1A] dark:text-[#e8e9f3] leading-snug break-words">
          {value}
        </p>
      </div>
      <StatusIcon status={status} />
    </div>
  );
}

function PreferenceChip({ value }) {
  return (
    <span className="inline-flex items-center min-h-[32px] px-3 rounded-full text-sm font-medium bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3] border border-[#E8DDD4] dark:border-[#2d3148]">
      {value}
    </span>
  );
}

/**
 * Shaadi-inspired preference match list — WaniConnect themed.
 */
export function ProfilePreferenceMatchSection({
  matchData,
  isOwnProfile = false,
  commonalities = [],
  onOpenAstro,
}) {
  const { summary, statedRows, alignmentRows } = matchData || {};
  const hasStated = statedRows?.length > 0;
  const hasAlignment = alignmentRows?.length > 0;
  const showMatchSummary = !isOwnProfile && summary?.hasViewer && summary.total > 0;

  if (isOwnProfile) {
    const chips = statedRows?.filter((r) => r.id !== 'pref-notes') || [];
    const notes = statedRows?.find((r) => r.id === 'pref-notes');

    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-[#7A5C20] dark:text-[#8b8fa8] -mt-1">
          Preferences shared on this profile
        </p>
        {chips.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {chips.map((row) => (
              <PreferenceChip key={row.id} value={row.value} />
            ))}
          </div>
        ) : (
          <p className="text-base text-[#6B7280] dark:text-[#9CA3AF] leading-relaxed">
            No partner preferences specified yet.
          </p>
        )}
        {notes ? (
          <div className="rounded-xl border border-[#E8DDD4] dark:border-[#2d3148] bg-[#FDF8F3] dark:bg-[#252a3f] p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#9CA3AF] mb-1">
              Additional notes
            </p>
            <p className="text-sm text-[#374151] dark:text-[#b8bcd0] leading-relaxed whitespace-pre-wrap">
              {notes.value}
            </p>
          </div>
        ) : null}
      </div>
    );
  }

  if (!summary?.hasViewer) {
    return (
      <p className="text-sm text-[#7A5C20] dark:text-[#8b8fa8]">
        Complete your own profile to see how well you match their preferences.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {showMatchSummary ? (
        <div className="rounded-2xl border border-[#E8DDD4] dark:border-[#2d3148] bg-[#FDF8F3] dark:bg-[#252a3f] px-4 py-3.5 text-center">
          <p className="text-sm text-[#7A5C20] dark:text-[#8b8fa8] mb-1">Preference fit</p>
          <p className="text-2xl font-semibold text-[#4A0D1C] dark:text-[#e8e9f3] tabular-nums">
            You match {summary.matched}/{summary.total}
          </p>
          <p className="text-xs text-[#9CA3AF] mt-1">Based on stated preferences and profile alignment</p>
        </div>
      ) : null}

      {hasStated ? (
        <div>
          <h4 className="text-sm font-semibold text-[#374151] dark:text-[#b8bcd0] mb-1">Stated preferences</h4>
          <div className="rounded-xl border border-[#E8DDD4] dark:border-[#2d3148] bg-[#F7EFE6] dark:bg-[#1c1f2e] px-4">
            {statedRows.map((row) => (
              <PreferenceRow key={row.id} label={row.label} value={row.value} status={row.status} />
            ))}
          </div>
        </div>
      ) : (
        <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF]">No stated partner preferences yet.</p>
      )}

      {hasAlignment ? (
        <div>
          <h4 className="text-sm font-semibold text-[#374151] dark:text-[#b8bcd0] mb-1">Profile alignment</h4>
          <div className="rounded-xl border border-[#E8DDD4] dark:border-[#2d3148] bg-[#F7EFE6] dark:bg-[#1c1f2e] px-4">
            {alignmentRows.map((row) => (
              <PreferenceRow key={row.id} label={row.label} value={row.value} status={row.status} />
            ))}
          </div>
        </div>
      ) : null}

      {commonalities.length > 0 ? (
        <div className="rounded-2xl border border-[#E8DDD4] dark:border-[#2d3148] bg-[#F7EFE6] dark:bg-[#252a3f] p-4">
          <h4 className="text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3] mb-3">
            Common between you
          </h4>
          <ul className="flex flex-col gap-2.5 list-none p-0 m-0">
            {commonalities.map((item) => (
              <li key={item.id} className="flex items-start gap-2.5 text-sm text-[#374151] dark:text-[#b8bcd0] leading-relaxed">
                <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-[#6B1428] dark:bg-[#E8D5A3]" aria-hidden="true" />
                <span>{item.text}</span>
              </li>
            ))}
          </ul>
          {onOpenAstro ? (
            <button
              type="button"
              onClick={onOpenAstro}
              className="mt-3 text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] hover:underline underline-offset-2"
            >
              Check astro compatibility →
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Compact teaser for the story stack — avoids repeating the full preference list.
 */
export function ProfilePreferenceMatchTeaser({ summary, onJump }) {
  if (!summary?.hasViewer || summary.total <= 0) {
    return (
      <article className="rounded-[28px] border border-[#E8DDD4] dark:border-[#2d3148] bg-[#FDF8F3] dark:bg-[#252a3f] p-5 shadow-[0px_2px_16px_rgba(107,20,40,0.05)]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9CA3AF] mb-2">
          Partner preferences
        </p>
        <p className="text-base font-medium text-[#6B7280] dark:text-[#9CA3AF]">
          Complete your profile to see preference fit.
        </p>
        {onJump ? (
          <button
            type="button"
            onClick={onJump}
            className="mt-4 text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] underline-offset-2 hover:underline"
          >
            View preferences
          </button>
        ) : null}
      </article>
    );
  }

  const pct = Math.round((summary.matched / summary.total) * 100);

  return (
    <article className="rounded-[28px] border border-[#E8DDD4] dark:border-[#2d3148] bg-[#FDF8F3] dark:bg-[#252a3f] p-5 shadow-[0px_2px_16px_rgba(107,20,40,0.05)]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9CA3AF] mb-2">
        Partner preferences
      </p>
      <p className="text-[1.65rem] sm:text-[1.85rem] font-semibold leading-[1.15] tracking-tight text-[#1A1A1A] dark:text-[#e8e9f3]">
        You match {summary.matched}/{summary.total}
      </p>
      <p className="mt-2 text-sm text-[#6B7280] dark:text-[#9CA3AF]">
        {pct >= 70 ? 'Strong alignment on stated preferences.' : 'Tap to see the full preference breakdown.'}
      </p>
      {onJump ? (
        <button
          type="button"
          onClick={onJump}
          className="mt-4 text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] underline-offset-2 hover:underline"
        >
          See preference details
        </button>
      ) : null}
    </article>
  );
}
