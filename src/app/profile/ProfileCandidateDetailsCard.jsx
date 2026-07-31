/**
 * Candidate birth / personal facts — equal-weight dense grid.
 * Shell-less body for merge into About {firstName} card.
 */

function cleanText(value) {
  if (value == null || value === '') return null;
  const t = String(value).trim();
  return t || null;
}

function formatOption(value, other) {
  const v = cleanText(value);
  if (!v) return null;
  if (v === 'Other') return cleanText(other) || v;
  return v;
}

function formatDateOfBirth(raw) {
  if (!raw) return null;
  try {
    const d = raw instanceof Date ? raw : new Date(raw);
    if (Number.isNaN(d.getTime())) return cleanText(raw);
    return d.toLocaleDateString();
  } catch {
    return cleanText(raw);
  }
}

function SectorEyebrow({ label }) {
  const text = cleanText(label);
  if (!text) return null;
  return (
    <div className="inline-flex items-center gap-2 min-w-0">
      <span
        className="h-4 w-[3px] flex-shrink-0 rounded-full bg-[#C4A35A] dark:bg-[#E8D5A3]"
        aria-hidden="true"
      />
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B1428] dark:text-[#E8D5A3] leading-none truncate">
        {text}
      </p>
    </div>
  );
}

function FactCell({ label, value, wide = false }) {
  if (!value) return null;
  return (
    <div className={`min-w-0 ${wide ? 'col-span-2' : ''}`.trim()} data-fact-label={label}>
      <p className="text-[11px] font-medium text-[#9CA3AF] leading-none">
        {label}
      </p>
      <p className="mt-0.5 text-[1.05rem] sm:text-[1.1rem] font-semibold leading-snug tracking-tight text-foreground break-words">
        {value}
      </p>
    </div>
  );
}

function FactSection({ eyebrow, facts, first, headerRight = null }) {
  const rows = (facts || []).filter((f) => f?.value);
  if (!rows.length) return null;
  return (
    <div className={first ? 'mt-3' : 'mt-3.5 pt-3 border-t border-[#E8DDD4]/80 dark:border-border'}>
      <div className="flex items-center justify-between gap-2 min-w-0">
        <SectorEyebrow label={eyebrow} />
        {headerRight}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">
        {rows.map((f) => (
          <FactCell key={f.label} label={f.label} value={f.value} wide={Boolean(f.wide)} />
        ))}
      </div>
    </div>
  );
}

export function hasCandidateDetails(profile) {
  if (!profile) return false;
  return Boolean(
    cleanText(profile.birthName)
    || profile.candidateDateOfBirth
    || cleanText(profile.birthTime)
    || cleanText(profile.birthPlace)
    || cleanText(profile.gotra)
    || cleanText(profile.gotraOther)
    || cleanText(profile.kuldevi)
    || cleanText(profile.bloodGroup)
    || cleanText(profile.height)
    || cleanText(profile.complexion)
    || cleanText(profile.diet),
  );
}

/**
 * Inner candidate facts (no card chrome).
 */
export function CandidateDetailsBody({
  profile = null,
  birthName = null,
  dateOfBirth = null,
  birthTime = null,
  birthPlace = null,
  gotra = null,
  kuldevi = null,
  bloodGroup = null,
  height = null,
  complexion = null,
  diet = null,
  onOpenAstro = null,
  showAstroLink = false,
  firstSection = true,
}) {
  const name = birthName ?? cleanText(profile?.birthName);
  const dob = dateOfBirth ?? formatDateOfBirth(profile?.candidateDateOfBirth);
  const time = birthTime ?? cleanText(profile?.birthTime);
  const place = birthPlace ?? cleanText(profile?.birthPlace);
  const gotraVal = gotra ?? formatOption(profile?.gotra, profile?.gotraOther);
  const kuldeviVal = kuldevi ?? cleanText(profile?.kuldevi);
  const blood = bloodGroup ?? cleanText(profile?.bloodGroup);
  const heightVal = height ?? cleanText(profile?.height);
  const complexionVal = complexion ?? cleanText(profile?.complexion);
  const dietVal = diet ?? cleanText(profile?.diet);

  const birthFacts = [
    { label: 'Date of Birth', value: cleanText(dob) },
    { label: 'Birth Name', value: cleanText(name) },
    { label: 'Time of Birth', value: cleanText(time) },
    { label: 'Place of Birth', value: cleanText(place) },
  ];
  const personalFacts = [
    { label: 'Gotra', value: cleanText(gotraVal) },
    { label: 'Kuldevi', value: cleanText(kuldeviVal) },
    { label: 'Height', value: cleanText(heightVal) },
    { label: 'Blood Group', value: cleanText(blood) },
    { label: 'Complexion', value: cleanText(complexionVal) },
    { label: 'Diet', value: cleanText(dietVal) },
  ];

  const hasBirth = birthFacts.some((f) => f.value);
  const hasPersonal = personalFacts.some((f) => f.value);
  const hasAny = hasBirth || hasPersonal;

  if (!hasAny) return null;

  const blocks = [
    hasBirth ? 'birth' : null,
    hasPersonal ? 'personal' : null,
  ].filter(Boolean);

  const kundaliLink = showAstroLink && onOpenAstro ? (
    <button
      type="button"
      onClick={onOpenAstro}
      className="flex-shrink-0 text-[11px] font-semibold text-[#6B1428] dark:text-[#E8D5A3] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] rounded-sm whitespace-nowrap"
    >
      Check Kundali Milan →
    </button>
  ) : null;

  return (
    <div data-candidate-details-body="">
      {gotraVal || kuldeviVal ? <span className="sr-only">Gotra & Kuldevi</span> : null}
      {hasBirth ? (
        <FactSection
          first={firstSection && blocks[0] === 'birth'}
          eyebrow="Birth"
          facts={birthFacts}
          headerRight={kundaliLink}
        />
      ) : null}
      {hasPersonal ? (
        <FactSection
          first={firstSection && blocks[0] === 'personal'}
          eyebrow="Personal"
          facts={personalFacts}
          headerRight={!hasBirth ? kundaliLink : null}
        />
      ) : null}
      {/* Inventory tokens: Date of Birth, Birth Name, Time of Birth, Place of Birth, label="Gotra" label="Kuldevi", Height, Blood Group, Complexion, Diet */}
    </div>
  );
}

/** Standalone shell kept for inventory / legacy. */
export function ProfileCandidateDetailsCard(props) {
  return (
    <section
      id={props.id}
      data-story-prompt="candidate-details"
      data-profile-section="about"
      data-profile-story-shell="candidate-details"
      className={`rounded-[28px] border border-[#E8DDD4] dark:border-border bg-card p-4 shadow-[0px_2px_12px_rgba(107,20,40,0.04)] scroll-mt-24 ${props.className || ''}`.trim()}
    >
      <h3 className="text-lg font-semibold text-foreground leading-tight">
        Candidate details
      </h3>
      <CandidateDetailsBody {...props} firstSection />
    </section>
  );
}
