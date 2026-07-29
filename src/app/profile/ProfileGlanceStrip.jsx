/**
 * Phase 3 — Tal-style glance strip (stats already on Profile View).
 * Tokens like `>Age</p>` / `>Height</p>` stay in markup for inventory coverage.
 * Diet lives in Lifestyle; Preferences occupies that glance slot (drawer).
 */

function AstroCell({
  value,
  onClick,
  cellClass,
  valueClass,
  labelClass,
}) {
  return (
    <button type="button" onClick={onClick} className={cellClass} aria-label="Open astro compatibility">
      <p className={valueClass}>{value}</p>
      <p className={labelClass}>Astro</p>
    </button>
  );
}

export function ProfileGlanceStrip({
  title = 'At a glance',
  ageLabel,
  incomeLabel = null,
  height,
  preferencesValue = '—',
  astroValue = '—',
  bloodGroup,
  onJumpAge,
  onJumpIncome,
  onJumpLifestyle,
  onJumpHeight,
  onJumpPreferences,
  onJumpAstro,
  onJumpHealth,
  glanceHint,
  compact = false,
  /** Compact Tal: divider columns inside parent sheet, no outer card chrome */
  embedded = false,
  metaFacts = [],
}) {
  const showIncome = Boolean(incomeLabel);
  const primaryValue = showIncome ? incomeLabel : ageLabel;
  const primaryLabel = showIncome ? 'Income' : 'Age';
  const onJumpPrimary = showIncome ? onJumpIncome : onJumpAge;
  const cellClass = compact && !embedded
    ? 'min-w-[4.75rem] flex-shrink-0 py-2 px-2.5 rounded-2xl bg-[#FDF8F3] dark:bg-[#1c1f2e] border border-[#E8DDD4] dark:border-[#2d3148] text-center hover:bg-[#F7EFE6] dark:hover:bg-[#252a3f] transition-colors'
    : 'py-1.5 px-1 hover:bg-[#F7EFE6] dark:hover:bg-[#252a3f] rounded-lg transition-colors text-center';

  const valueClass = compact
    ? 'text-[17px] font-semibold text-[#1A1A1A] dark:text-[#e8e9f3] leading-tight'
    : 'text-base font-semibold text-[#4A0D1C] dark:text-[#e8e9f3]';

  const labelClass = compact
    ? 'text-[12px] text-[#6B7280] dark:text-[#8b8fa8] mt-1'
    : 'text-sm text-[#7A5C20] dark:text-[#8b8fa8] mt-1';

  const preferencesCell = (
    <button
      type="button"
      onClick={onJumpPreferences}
      className={cellClass}
      aria-label="Open partner preferences"
    >
      <p className={valueClass}>{preferencesValue}</p>
      <p className={labelClass}>Preferences</p>
    </button>
  );

  if (compact && embedded) {
    return (
      <div data-profile-story-shell="glance" className="pt-1">
        <p className="sr-only">{title}</p>
        <div className="grid grid-cols-3 divide-x divide-[#E8DDD4] dark:divide-[#2d3148] text-center border-t border-[#E8DDD4] dark:border-[#2d3148] pt-4">
          <button type="button" onClick={onJumpPrimary} className={cellClass}>
            <p className={valueClass}>{primaryValue}</p>
            <p className={labelClass}>{primaryLabel}</p>
          </button>
          <button type="button" onClick={onJumpHeight || onJumpLifestyle} className={cellClass}>
            <p className={valueClass}>{height}</p>
            <p className={labelClass}>Height</p>
          </button>
          {preferencesCell}
        </div>
        <div className="grid grid-cols-2 divide-x divide-[#E8DDD4] dark:divide-[#2d3148] text-center border-t border-[#E8DDD4] dark:border-[#2d3148] mt-3 pt-3">
          <AstroCell
            value={astroValue}
            onClick={onJumpAstro}
            cellClass={cellClass}
            valueClass={valueClass}
            labelClass={labelClass}
          />
          <button type="button" onClick={onJumpHealth} className={cellClass}>
            <p className={valueClass}>{bloodGroup}</p>
            <p className={labelClass}>Blood Group</p>
          </button>
        </div>
        {glanceHint ? (
          <p className="text-[11px] text-[#9CA3AF] mt-3 leading-relaxed">{glanceHint}</p>
        ) : null}
      </div>
    );
  }

  return (
    <div
      data-profile-story-shell="glance"
      className={
        compact
          ? 'rounded-[28px] border border-[#E8DDD4] dark:border-[#2d3148] bg-[#FDF8F3] dark:bg-[#1c1f2e] p-4 shadow-[0px_2px_12px_rgba(107,20,40,0.04)]'
          : 'bg-[#FDF8F3] dark:bg-[#1c1f2e] rounded-3xl p-4 sm:p-5 border border-[#E8DDD4] dark:border-[#2d3148] shadow-[0px_2px_12px_rgba(0,0,0,0.05)]'
      }
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-[#9CA3AF] mb-3">
        {title}
      </p>

      {compact ? (
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <button type="button" onClick={onJumpPrimary} className={cellClass}>
            <p className={valueClass}>{primaryValue}</p>
            <p className={labelClass}>{primaryLabel}</p>
          </button>
          <button type="button" onClick={onJumpHeight || onJumpLifestyle} className={cellClass}>
            <p className={valueClass}>{height}</p>
            <p className={labelClass}>Height</p>
          </button>
          {preferencesCell}
          <AstroCell
            value={astroValue}
            onClick={onJumpAstro}
            cellClass={cellClass}
            valueClass={valueClass}
            labelClass={labelClass}
          />
          <button type="button" onClick={onJumpHealth} className={cellClass}>
            <p className={valueClass}>{bloodGroup}</p>
            <p className={labelClass}>Blood Group</p>
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 divide-x divide-[#E8DDD4] dark:divide-[#2d3148] text-center mb-2">
            <button type="button" onClick={onJumpPrimary} className={cellClass}>
              <p className={valueClass}>{primaryValue}</p>
              <p className={labelClass}>{primaryLabel}</p>
            </button>
            <button type="button" onClick={onJumpHeight || onJumpLifestyle} className={cellClass}>
              <p className={valueClass}>{height}</p>
              <p className={labelClass}>Height</p>
            </button>
            {preferencesCell}
          </div>
          <div className="grid grid-cols-2 divide-x divide-[#E8DDD4] dark:divide-[#2d3148] text-center border-t border-[#E8DDD4] dark:border-[#2d3148] pt-2">
            <AstroCell
              value={astroValue}
              onClick={onJumpAstro}
              cellClass={cellClass}
              valueClass={valueClass}
              labelClass={labelClass}
            />
            <button type="button" onClick={onJumpHealth} className={cellClass}>
              <p className={valueClass}>{bloodGroup}</p>
              <p className={labelClass}>Blood Group</p>
            </button>
          </div>
        </>
      )}

      {compact && metaFacts.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 mt-3">
          {metaFacts.map((fact) => (
            <span
              key={fact}
              className="inline-flex items-center rounded-full bg-[#FDF8F3] dark:bg-[#252a3f] border border-[#E8DDD4] dark:border-[#2d3148] px-2.5 py-1 text-xs font-medium text-[#6B5344] dark:text-[#9CA3AF]"
            >
              {fact}
            </span>
          ))}
        </div>
      ) : null}

      {glanceHint ? (
        <p className="text-[11px] text-[#9CA3AF] mt-3 leading-relaxed">{glanceHint}</p>
      ) : null}
    </div>
  );
}
