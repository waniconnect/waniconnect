/**
 * Biodata-style candidate details — Birth / Gotra & Kuldevi / Physical.
 */

function DetailRow({ label, value, tone = 'default' }) {
  if (!value) return null;
  const labelClass =
    tone === 'birth'
      ? 'text-[11px] font-semibold uppercase tracking-wide text-[#7A5C20] dark:text-[#C4A882] mb-0.5'
      : tone === 'lineage'
        ? 'text-[11px] font-semibold uppercase tracking-wide text-[#6B1428] dark:text-[#E8D5A3] mb-0.5'
        : 'text-xs font-medium text-[#9CA3AF] dark:text-[#A8A8A8] mb-0.5';
  const valueClass =
    tone === 'birth'
      ? 'text-[1.05rem] font-semibold text-[#4A0D1C] dark:text-[#FAFAFA] leading-snug break-words'
      : tone === 'lineage'
        ? 'text-[1.05rem] font-semibold text-[#6B1428] dark:text-[#E8D5A3] leading-snug break-words'
        : 'text-base font-semibold text-[#1A1A1A] dark:text-[#FAFAFA] leading-snug break-words';

  return (
    <div className="min-w-0">
      <p className={labelClass}>{label}</p>
      <p className={valueClass}>{value}</p>
    </div>
  );
}

function DetailGroup({ title, tone, children, empty }) {
  if (empty) return null;

  const shell =
    tone === 'birth'
      ? 'rounded-2xl border border-[#E8D5A380] dark:border-[#3F3F3F] bg-[#F7EFE6] dark:bg-[#121212] p-3.5 sm:p-4'
      : tone === 'lineage'
        ? 'rounded-2xl border border-[#6B142825] dark:border-[#E8D5A340] bg-[#6B142808] dark:bg-[#E8D5A312] p-3.5 sm:p-4'
        : 'rounded-2xl border border-[#E8DDD4] dark:border-[#3F3F3F] bg-[#F7EFE6] dark:bg-[#121212] p-3.5 sm:p-4';

  const titleClass =
    tone === 'birth'
      ? 'text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7A5C20] dark:text-[#C4A882] mb-3'
      : tone === 'lineage'
        ? 'text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B1428] dark:text-[#E8D5A3] mb-3'
        : 'text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9CA3AF] dark:text-[#A8A8A8] mb-3';

  return (
    <div className={shell}>
      {title ? <p className={titleClass}>{title}</p> : null}
      <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">{children}</div>
    </div>
  );
}

/**
 * @param {{
 *   birthName?: string | null,
 *   dateOfBirth?: string | null,
 *   birthTime?: string | null,
 *   birthPlace?: string | null,
 *   gotra?: string | null,
 *   kuldevi?: string | null,
 *   bloodGroup?: string | null,
 *   height?: string | null,
 *   complexion?: string | null,
 *   onOpenAstro?: (() => void) | null,
 *   showAstroLink?: boolean,
 *   id?: string,
 * }} props
 */
export function ProfileCandidateDetailsCard({
  birthName = null,
  dateOfBirth = null,
  birthTime = null,
  birthPlace = null,
  gotra = null,
  kuldevi = null,
  bloodGroup = null,
  height = null,
  complexion = null,
  onOpenAstro = null,
  showAstroLink = false,
  id,
}) {
  const hasBirth = Boolean(dateOfBirth || birthTime || birthPlace || birthName);
  const hasLineage = Boolean(gotra || kuldevi);
  const hasPhysical = Boolean(bloodGroup || height || complexion);
  const hasAny = hasBirth || hasLineage || hasPhysical;

  return (
    <article
      id={id}
      data-story-prompt="candidate-details"
      data-profile-section="about"
      className="rounded-[28px] border border-[#E8DDD4] dark:border-[#3F3F3F] bg-[#FDF8F3] dark:bg-[#1A1A1A] p-5 sm:p-6 shadow-[0px_2px_16px_rgba(107,20,40,0.05)] scroll-mt-24"
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9CA3AF] mb-4">
        Candidate details
      </p>

      {hasAny ? (
        <div className="flex flex-col gap-3">
          <DetailGroup title="Birth" tone="birth" empty={!hasBirth}>
            <DetailRow label="Date of birth" value={dateOfBirth} tone="birth" />
            <DetailRow label="Time of birth" value={birthTime} tone="birth" />
            <DetailRow label="Place of birth" value={birthPlace} tone="birth" />
            <DetailRow label="Birth name" value={birthName} tone="birth" />
          </DetailGroup>

          {showAstroLink && onOpenAstro ? (
            <button
              type="button"
              onClick={onOpenAstro}
              className="text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] underline-offset-2 hover:underline text-left"
            >
              Check Kundali Milan →
            </button>
          ) : null}

          <DetailGroup title="Gotra & Kuldevi" tone="lineage" empty={!hasLineage}>
            <DetailRow label="Gotra" value={gotra} tone="lineage" />
            <DetailRow label="Kuldevi" value={kuldevi} tone="lineage" />
          </DetailGroup>

          <DetailGroup title="Physical" tone="default" empty={!hasPhysical}>
            <DetailRow label="Height" value={height} />
            <DetailRow label="Blood group" value={bloodGroup} />
            <DetailRow label="Complexion" value={complexion} />
          </DetailGroup>
        </div>
      ) : (
        <p className="text-base font-medium text-muted-foreground">
          Birth and personal details have not been added yet.
        </p>
      )}

      {!hasAny && showAstroLink && onOpenAstro ? (
        <button
          type="button"
          onClick={onOpenAstro}
          className="mt-5 text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] underline-offset-2 hover:underline"
        >
          Check Kundali Milan →
        </button>
      ) : null}
    </article>
  );
}
