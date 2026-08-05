/**
 * Candidate birth / personal facts — equal-weight dense grid.
 * Shell-less body for merge into About {firstName} card.
 * Lifestyle facts live under Preferences → Lifestyle pill.
 */

import { useTranslation } from 'react-i18next';
import { OwnProfileFillCue } from './OwnProfileFillCue';
import { profileValueLabel } from './profileValueLabel';

function cleanText(value) {
  if (value == null || value === '') return null;
  const t = String(value).trim();
  return t || null;
}

function formatOption(value, other, t, group) {
  const v = cleanText(value);
  if (!v) return null;
  if (v === 'Other') return cleanText(other) || v;
  if (t && group) return profileValueLabel(t, group, v);
  return v;
}

/** Show only when a real disability is set — hide empty / "None". */
function formatDisability(value, other, t) {
  const v = cleanText(value);
  if (!v || /^none$/i.test(v)) return null;
  if (v === 'Other') return cleanText(other) || v;
  if (t) return profileValueLabel(t, 'disability', v);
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

/** Drop trailing country from "City, State, Country" birth-place labels on profile view. */
const BIRTH_PLACE_COUNTRIES = new Set([
  'india', 'united states', 'united states of america', 'usa', 'us',
  'united kingdom', 'uk', 'great britain', 'england',
  'united arab emirates', 'uae', 'canada', 'australia', 'singapore',
  'new zealand', 'saudi arabia', 'qatar', 'kuwait', 'bahrain', 'oman',
  'germany', 'france', 'italy', 'spain', 'netherlands', 'switzerland',
  'japan', 'china', 'hong kong', 'south africa', 'nepal', 'sri lanka',
  'bangladesh', 'pakistan', 'malaysia', 'indonesia', 'thailand',
  'ireland', 'scotland', 'wales', 'eurozone',
].map((s) => s.toLowerCase()));

export function formatBirthPlaceDisplay(raw) {
  const text = cleanText(raw);
  if (!text) return null;
  const parts = text.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return text;
  const last = parts[parts.length - 1].toLowerCase();
  if (BIRTH_PLACE_COUNTRIES.has(last)) {
    return parts.slice(0, -1).join(', ');
  }
  return text;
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

function FactCell({ label, value, wide = false, onEdit = null, showEmptyCue = false, emptyHint = 'Not filled yet' }) {
  if (!value && !(showEmptyCue && onEdit)) return null;
  if (!value && showEmptyCue && onEdit) {
    return (
      <div className={`min-w-0 ${wide ? 'col-span-2' : ''}`.trim()} data-fact-label={label}>
        <OwnProfileFillCue compact label={label} hint={emptyHint} onEdit={onEdit} />
      </div>
    );
  }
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

function FactSection({ eyebrow, facts, first, headerRight = null, showEmptyCues = false, emptyHint = 'Not filled yet' }) {
  const rows = (facts || []).filter((f) => f?.value || (showEmptyCues && f?.cue && f?.onEdit));
  if (!rows.length) return null;
  return (
    <div className={first ? 'mt-3' : 'mt-3.5 pt-3 border-t border-[#E8DDD4]/80 dark:border-border'}>
      <div className="flex items-center justify-between gap-2 min-w-0">
        <SectorEyebrow label={eyebrow} />
        {headerRight}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">
        {rows.map((f) => (
          <FactCell
            key={f.label}
            label={f.label}
            value={f.value}
            wide={Boolean(f.wide)}
            onEdit={f.onEdit}
            showEmptyCue={showEmptyCues && Boolean(f.cue)}
            emptyHint={emptyHint}
          />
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
    || formatDisability(profile.disability, profile.disabilityOther),
  );
}

/** Lifestyle facts for Preferences → Lifestyle pill (not Know card). */
export function buildLifestyleFactRows(profile, t = null) {
  if (!profile) return [];
  const labelFor = (key) => (t ? t(`profileView.candidate.${key}`) : key.charAt(0).toUpperCase() + key.slice(1));
  return [
    { id: 'diet', label: labelFor('diet'), value: profileValueLabel(t, 'diet', profile.diet) || cleanText(profile.diet) },
    { id: 'exercise', label: labelFor('exercise'), value: profileValueLabel(t, 'exercise', profile.exercise) || cleanText(profile.exercise) },
    { id: 'smoking', label: labelFor('smoking'), value: profileValueLabel(t, 'smoking', profile.smoking) || cleanText(profile.smoking) },
    { id: 'drinking', label: labelFor('drinking'), value: profileValueLabel(t, 'drinking', profile.drinking) || cleanText(profile.drinking) },
  ].filter((row) => row.value);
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
  disability = null,
  disabilityOther = null,
  onOpenAstro = null,
  showAstroLink = false,
  firstSection = true,
  isOwnProfile = false,
  onEditBirth = null,
  onEditPersonal = null,
}) {
  const { t } = useTranslation();
  const name = birthName ?? cleanText(profile?.birthName);
  const dob = dateOfBirth ?? formatDateOfBirth(profile?.candidateDateOfBirth);
  const time = birthTime ?? cleanText(profile?.birthTime);
  const place = formatBirthPlaceDisplay(birthPlace ?? profile?.birthPlace);
  const gotraVal = gotra ?? formatOption(profile?.gotra, profile?.gotraOther, t, 'gotra');
  const kuldeviVal = kuldevi ?? cleanText(profile?.kuldevi);
  const blood = bloodGroup ?? (profileValueLabel(t, 'bloodGroup', profile?.bloodGroup) || cleanText(profile?.bloodGroup));
  const heightVal = height ?? cleanText(profile?.height);
  const disabilityVal = disability != null || disabilityOther != null
    ? formatDisability(disability, disabilityOther, t)
    : formatDisability(profile?.disability, profile?.disabilityOther, t);

  const showEmptyCues = Boolean(isOwnProfile && (onEditBirth || onEditPersonal));
  const emptyHint = t('profileView.candidate.notFilledYet');

  const birthFacts = [
    { label: t('profileView.candidate.dateOfBirth'), value: cleanText(dob), onEdit: onEditBirth, cue: true },
    { label: t('profileView.candidate.birthName'), value: cleanText(name), onEdit: onEditBirth, cue: true },
    { label: t('profileView.candidate.timeOfBirth'), value: cleanText(time), onEdit: onEditBirth, cue: true },
    { label: t('profileView.candidate.placeOfBirth'), value: cleanText(place), onEdit: onEditBirth, cue: true },
  ];
  const personalFacts = [
    { label: t('profileView.candidate.gotra'), value: cleanText(gotraVal), onEdit: onEditPersonal, cue: true },
    { label: t('profileView.candidate.height'), value: cleanText(heightVal), onEdit: onEditPersonal, cue: true },
    { label: t('profileView.candidate.kuldevi'), value: cleanText(kuldeviVal), onEdit: onEditPersonal, cue: false },
    { label: t('profileView.candidate.bloodGroup'), value: cleanText(blood), onEdit: onEditPersonal, cue: false },
    ...(disabilityVal ? [{ label: t('profileView.candidate.disability'), value: cleanText(disabilityVal), cue: false }] : []),
  ];

  const hasBirth = birthFacts.some((f) => f.value);
  const hasPersonal = personalFacts.some((f) => f.value);
  const hasAny = hasBirth || hasPersonal || showEmptyCues;

  if (!hasAny) return null;

  const blocks = [
    (hasBirth || showEmptyCues) ? 'birth' : null,
    (hasPersonal || showEmptyCues) ? 'personal' : null,
  ].filter(Boolean);

  const kundaliLink = showAstroLink && onOpenAstro ? (
    <button
      type="button"
      onClick={onOpenAstro}
      className="flex-shrink-0 text-[11px] font-semibold text-[#6B1428] dark:text-[#E8D5A3] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] rounded-sm whitespace-nowrap"
    >
      {t('profileView.candidate.checkKundaliMilan')}
    </button>
  ) : null;

  return (
    <div data-candidate-details-body="">
      {gotraVal || kuldeviVal ? <span className="sr-only">{t('profileView.candidate.gotraKuldeviSr')}</span> : null}
      {(hasBirth || showEmptyCues) ? (
        <FactSection
          first={firstSection && blocks[0] === 'birth'}
          eyebrow={t('profileView.candidate.birth')}
          facts={birthFacts}
          headerRight={kundaliLink}
          showEmptyCues={showEmptyCues}
          emptyHint={emptyHint}
        />
      ) : null}
      {(hasPersonal || showEmptyCues) ? (
        <FactSection
          first={firstSection && blocks[0] === 'personal'}
          eyebrow={t('profileView.candidate.personal')}
          facts={personalFacts}
          headerRight={!hasBirth && !showEmptyCues ? kundaliLink : null}
          showEmptyCues={showEmptyCues}
          emptyHint={emptyHint}
        />
      ) : null}
      {/* Inventory tokens: Date of Birth, Birth Name, Time of Birth, Place of Birth, Gotra, Kuldevi, Height, Blood Group, Disability */}
    </div>
  );
}

/** Standalone shell kept for inventory / legacy. */
export function ProfileCandidateDetailsCard(props) {
  const { t } = useTranslation();
  return (
    <section
      id={props.id}
      data-story-prompt="candidate-details"
      data-profile-section="about"
      data-profile-story-shell="candidate-details"
      className={`rounded-[28px] border border-[#E8DDD4] dark:border-border bg-card p-4 shadow-[0px_2px_12px_rgba(107,20,40,0.04)] scroll-mt-24 ${props.className || ''}`.trim()}
    >
      <h3 className="text-lg font-semibold text-foreground leading-tight">
        {t('profileView.candidate.title')}
      </h3>
      <CandidateDetailsBody {...props} firstSection />
    </section>
  );
}
