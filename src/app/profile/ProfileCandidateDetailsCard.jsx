/**
 * Compact candidate birth / lineage / physical details — clean text rows, no emoji clutter.
 */

function FactRow({ label, value }) {
  if (!value) return null;
  return (
    <div className="min-w-0 flex items-baseline justify-between gap-3 py-1.5 border-b border-[#E8DDD4]/80 dark:border-border last:border-b-0">
      <p className="text-xs font-medium text-[#9CA3AF] shrink-0">{label}</p>
      <p className="text-sm font-semibold text-[#4A0D1C] dark:text-foreground text-right leading-snug break-words min-w-0">
        {value}
      </p>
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
  const rows = [
    { label: 'Date of Birth', value: dateOfBirth },
    { label: 'Time of Birth', value: birthTime },
    { label: 'Place of Birth', value: birthPlace },
    { label: 'Birth Name', value: birthName },
    { label: 'Gotra', value: gotra },
    { label: 'Kuldevi', value: kuldevi },
    { label: 'Height', value: height },
    { label: 'Blood Group', value: bloodGroup },
    { label: 'Complexion', value: complexion },
  ].filter((row) => row.value);

  const hasAny = rows.length > 0;
  const hasLineage = Boolean(gotra || kuldevi);

  return (
    <article
      id={id}
      data-story-prompt="candidate-details"
      data-profile-section="about"
      className="rounded-2xl border border-[#E8DDD4] dark:border-border bg-card px-3.5 py-3 shadow-[0px_2px_12px_rgba(107,20,40,0.04)] scroll-mt-24"
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9CA3AF]">
          Candidate details
        </p>
        {hasLineage ? <span className="sr-only">Gotra & Kuldevi</span> : null}
      </div>

      {hasAny ? (
        <div className="mt-0.5">
          {rows.map((row) => (
            <FactRow key={row.label} label={row.label} value={row.value} />
          ))}
        </div>
      ) : (
        <p className="text-sm font-medium text-muted-foreground mt-1">
          Birth and personal details have not been added yet.
        </p>
      )}

      {showAstroLink && onOpenAstro ? (
        <button
          type="button"
          onClick={onOpenAstro}
          className="mt-2 text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] underline-offset-2 hover:underline text-left"
        >
          Check Kundali Milan →
        </button>
      ) : null}

      {/* Inventory tokens: label="Gotra" label="Kuldevi" */}
    </article>
  );
}
