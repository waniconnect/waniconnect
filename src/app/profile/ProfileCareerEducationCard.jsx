import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Briefcase, Building2, CalendarDays, ChevronUp, CircleDollarSign, GraduationCap, House, Monitor } from 'lucide-react';
import { formatFullLocation } from '../../config/constants';
import { degreeDisplayLabel } from '../../config/educationOptions';
import { SIGNUP_EMPLOYMENT_TYPE } from '../../config/employmentOptions';
import { formatPackageDisplay } from '../../config/currencyOptions';
import { SingleLineFitText } from '../components/SingleLineFitText';
import { OwnProfileFillCue } from './OwnProfileFillCue';
import { PROFILE_SECTION_TITLE_CLASS, PROFILE_SECTION_CARD_CLASS, PROFILE_SHEET_SECTION_CLASS } from './profileTypography';
import { sectionDomId } from './profileViewLayout';
import { CandidateDetailsBody, hasCandidateDetails } from './ProfileCandidateDetailsCard';
import { profileValueLabel } from './profileValueLabel';

function cleanText(value) {
  if (!value) return null;
  return String(value).trim() || null;
}

function resolveEducationOption(value, otherValue) {
  const normalized = cleanText(value);
  if (!normalized) return null;
  if (normalized === 'Other') return cleanText(otherValue);
  return degreeDisplayLabel(normalized, otherValue);
}

function isUsableLogoUrl(url) {
  const raw = cleanText(url);
  if (!raw) return false;
  if (/logo\.dev/i.test(raw)) return false;
  return true;
}

/** Compact work-type label for profile scan. */
function formatWorkTypeLabel(raw, t) {
  const value = cleanText(raw);
  if (!value) return null;
  const mapped = profileValueLabel(t, 'workType', value);
  if (mapped && mapped !== value) return mapped;
  if (/work from home|remote/i.test(value)) return profileValueLabel(t, 'workType', 'Remote') || 'Remote';
  if (/work from office/i.test(value)) return profileValueLabel(t, 'workType', 'Office') || 'Office';
  if (/hybrid/i.test(value)) return profileValueLabel(t, 'workType', 'Hybrid') || 'Hybrid';
  return value;
}

/**
 * Weekly holiday for profile scan.
 * Prefer specific days when present (even if leaveDays is Custom).
 */
function formatWeeklyOffLabel(profile, t) {
  const custom = Array.isArray(profile?.leaveDaysCustom)
    ? profile.leaveDaysCustom.map((d) => cleanText(d)).filter(Boolean)
    : [];
  if (custom.length > 0) {
    const short = custom.map((d) => (d.length > 3 ? d.slice(0, 3) : d));
    const days = short.length === 1
      ? short[0]
      : short.length === 2
        ? `${short[0]} & ${short[1]}`
        : short.join(', ');
    return t('profileView.career.holidayPrefix', { days });
  }
  const leave = cleanText(profile?.leaveDays);
  if (!leave || leave === 'Custom') return null;
  if (/rotating/i.test(leave)) return t('profileView.career.rotatingHolidays');
  if (/no fixed/i.test(leave)) return t('profileView.career.noFixedHoliday');
  return leave.replace(/\bOff\b/gi, 'Holiday');
}

/** Prefer city · last segment; clamp long free-text addresses for scan parity with education. */
function shortAddress(raw) {
  const t = cleanText(raw);
  if (!t) return null;
  if (t.length <= 42) return t;
  const parts = t.split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2) {
    const head = parts[0];
    const tail = parts[parts.length - 1];
    const compact = `${head}, ${tail}`;
    return compact.length <= 48 ? compact : `${compact.slice(0, 45)}…`;
  }
  return `${t.slice(0, 42)}…`;
}

function profileLivingLocation(profile) {
  return formatFullLocation({
    city: profile?.currentCity,
    cityOther: profile?.currentCityOther,
    state: profile?.currentState,
    stateOther: profile?.currentStateOther,
    country: profile?.currentCountry,
    countryOther: profile?.currentCountryOther,
  });
}

function profileWorkLocation(profile) {
  return formatFullLocation({
    city: profile?.workCity,
    cityOther: profile?.workCityOther,
    state: profile?.workState,
    stateOther: profile?.workStateOther,
    country: profile?.workCountry,
    countryOther: profile?.workCountryOther,
  });
}

function workLocationLine(emp, profile) {
  const office = shortAddress(emp?.companyAddress);
  if (office) return office;
  const cityLine = formatFullLocation({
    city: emp?.workCity,
    cityOther: emp?.workCityOther,
    state: emp?.workState,
    stateOther: emp?.workStateOther,
    country: emp?.workCountry,
    countryOther: emp?.workCountryOther,
  })
    || (emp?.isCurrent !== false ? profileWorkLocation(profile) : null)
    || (emp?.isCurrent !== false ? profileLivingLocation(profile) : null);
  return cityLine || null;
}

/** Package display for career pill (₹ LPA or $ absolute). */
function incomeToPackageParts(annualIncome, currency) {
  return formatPackageDisplay(annualIncome, currency || 'INR');
}

function buildCareerItems(employments, businesses, profile, t) {
  const fallbackIncome = profile?.annualIncome;
  const fallbackCurrency = profile?.annualIncomeCurrency || 'INR';
  const jobs = (Array.isArray(employments) ? employments : []).map((emp, index) => ({
    kind: 'job',
    key: emp?.id || `job-${index}`,
    isCurrent: Boolean(emp?.isCurrent),
    sortOrder: Number(emp?.sortOrder) || 0,
    title: cleanText(emp?.designation) || t('profileView.career.employee'),
    company: cleanText(emp?.companyName) || t('profileView.career.companyNotSpecified'),
    sector: profileValueLabel(t, 'employerType', emp?.employerType) || cleanText(emp?.employerType),
    address: workLocationLine(emp, profile),
    packageParts: incomeToPackageParts(
      emp?.annualIncome || fallbackIncome,
      emp?.annualIncomeCurrency || fallbackCurrency,
    ),
    logoUrl: isUsableLogoUrl(emp?.companyLogoUrl) ? emp.companyLogoUrl : null,
  }));

  const biz = (Array.isArray(businesses) ? businesses : []).map((b, index) => {
    const typeLabel = (cleanText(b?.businessType) === 'Other'
      ? cleanText(b?.businessTypeOther)
      : cleanText(b?.businessType))
      || cleanText(b?.businessNature)
      || null;
    return {
      kind: 'business',
      key: b?.id || `biz-${index}`,
      isCurrent: Boolean(b?.isCurrent),
      sortOrder: Number(b?.sortOrder) || 0,
      title: cleanText(b?.businessName) || t('profileView.career.business'),
      company: typeLabel,
      sector: profileValueLabel(t, 'employerType', SIGNUP_EMPLOYMENT_TYPE.BUSINESS) || SIGNUP_EMPLOYMENT_TYPE.BUSINESS,
      address: shortAddress(b?.businessAddress),
      packageParts: incomeToPackageParts(
        b?.annualTurnover || fallbackIncome,
        b?.annualTurnoverCurrency || fallbackCurrency,
      ),
      logoUrl: null,
    };
  });

  return [...jobs, ...biz].sort((a, b) => {
    if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1;
    return a.sortOrder - b.sortOrder;
  });
}

function resolveIncomeSourceLabel(src, t) {
  const source = cleanText(src?.source);
  if (!source) return null;
  if (source === 'Other') return cleanText(src?.sourceOther) || t('profileView.career.otherIncomeFallback');
  return profileValueLabel(t, 'incomeSource', source) || source;
}

function buildIncomeSourceItems(incomeSources, t) {
  return (Array.isArray(incomeSources) ? incomeSources : [])
    .slice()
    .sort((a, b) => (Number(a?.sortOrder) || 0) - (Number(b?.sortOrder) || 0))
    .map((src, index) => {
      const title = resolveIncomeSourceLabel(src, t);
      if (!title) return null;
      const description = cleanText(src?.source) === 'Other'
        ? null
        : cleanText(src?.sourceOther);
      return {
        key: src?.id || `income-${index}`,
        title,
        description,
        packageParts: incomeToPackageParts(src?.amount, src?.amountCurrency || 'INR'),
      };
    })
    .filter(Boolean);
}

function formatEducationLevelLabel(level, t) {
  const raw = cleanText(level);
  if (!raw) return null;
  const short = {
    Doctorate: 'Doctorate',
    "Post graduate/Master's": "Master's",
    "Graduate/Bachelor's": "Bachelor's",
    'Diploma/Certifications': 'Diploma',
    'Class XII': 'Class XII',
    'Class X or below': 'Class X',
  };
  const key = short[raw] || raw;
  return profileValueLabel(t, 'educationLevel', key) || profileValueLabel(t, 'educationLevel', raw) || raw;
}

function buildEducationItems(educations, t) {
  return (Array.isArray(educations) ? educations : [])
    .slice()
    .sort((a, b) => (Number(a?.sortOrder) || 0) - (Number(b?.sortOrder) || 0))
    .map((edu, index) => {
      const level = resolveEducationOption(edu?.level, edu?.levelOther);
      const degree = resolveEducationOption(edu?.degreeType, edu?.degreeTypeOther);
      const field = cleanText(edu?.fieldOfStudy);
      // Title = degree (or stream/field for school); field as quieter secondary
      const title = degree || field || level || t('profileView.career.qualification');
      const institution = cleanText(edu?.collegeName)
        || cleanText(edu?.universityName)
        || null;
      return {
        key: edu?.id || `edu-${index}`,
        levelLabel: formatEducationLevelLabel(level, t),
        title,
        subtitle: degree && field ? field : null,
        meta: institution,
        logoUrl: isUsableLogoUrl(edu?.collegeLogoUrl) ? edu.collegeLogoUrl : null,
      };
    });
}

function ExpandToggle({
  hiddenCount,
  expanded,
  onExpand,
  onCollapse,
  moreLabel,
  showLessLabel,
}) {
  if (hiddenCount <= 0) return null;
  if (!expanded) {
    return (
      <button
        type="button"
        onClick={onExpand}
        className="mt-1.5 inline-flex items-center text-[13px] font-semibold text-[#6B1428] dark:text-[#E8D5A3] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] rounded-sm"
      >
        {moreLabel || `+${hiddenCount} more`}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onCollapse}
      className="mt-1.5 inline-flex items-center gap-1 text-[13px] font-semibold text-[#6B5344] dark:text-muted-foreground underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] rounded-sm"
    >
      <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
      {showLessLabel || 'Show less'}
    </button>
  );
}

function workTypeIcon(label) {
  if (/remote/i.test(label || '')) return House;
  if (/hybrid/i.test(label || '')) return Monitor;
  if (/office/i.test(label || '')) return Building2;
  return Briefcase;
}

/** Quiet job meta under title/company — not a floating chip row in the scroll flow. */
function WorkRhythmMeta({ workTypeLabel, weeklyOffLabel }) {
  if (!workTypeLabel && !weeklyOffLabel) return null;
  const TypeIcon = workTypeIcon(workTypeLabel);

  return (
    <p
      className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] font-medium text-[#8B7355] dark:text-[#C4B5A0] leading-snug"
      data-work-rhythm="chips"
    >
      {workTypeLabel ? (
        <span className="inline-flex items-center gap-1 min-w-0">
          <TypeIcon className="w-3 h-3 flex-shrink-0 opacity-80" aria-hidden="true" strokeWidth={2.25} />
          <span className="truncate">{workTypeLabel}</span>
        </span>
      ) : null}
      {workTypeLabel && weeklyOffLabel ? (
        <span className="text-[#D4C4B0] dark:text-[#5A5048]" aria-hidden="true">·</span>
      ) : null}
      {weeklyOffLabel ? (
        <span className="inline-flex items-center gap-1 min-w-0">
          <CalendarDays className="w-3 h-3 flex-shrink-0 opacity-80" aria-hidden="true" strokeWidth={2.25} />
          <span className="truncate">{weeklyOffLabel}</span>
        </span>
      ) : null}
    </p>
  );
}

function SectorEyebrow({ label, fallback = 'Career' }) {
  const text = cleanText(label) || fallback;
  return (
    <div className="inline-flex items-center gap-2 max-w-full" data-career-sector="">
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

function LpaPill({ parts, className = '' }) {
  if (!parts) return null;
  const { symbol, amountText, unit, label } = parts;

  return (
    <span
      role="text"
      aria-label={label}
      className={`relative inline-flex flex-shrink-0 items-baseline gap-1 rounded-xl bg-gradient-to-br from-[#FFF9F4] to-[#F5E6D3] dark:from-[#32282C] dark:to-[#241C20] pl-3 pr-2.5 py-1.5 border border-[#E8D5A3]/70 dark:border-[#E8D5A3]/40 ${className}`.trim()}
    >
      <span
        className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-[#C4A35A] dark:bg-[#E8D5A3]"
        aria-hidden="true"
      />
      <span className="text-[15px] font-bold leading-none text-[#6B1428] dark:text-[#F5E6D3] tabular-nums tracking-tight">
        <span className="mr-0.5">{symbol}</span>
        {amountText}
      </span>
      {unit ? (
        <span className="text-[11px] font-semibold leading-none text-[#9A7B4F] dark:text-[#E8D5A3] tracking-wide">
          {unit}
        </span>
      ) : null}
    </span>
  );
}

/**
 * Job / business row:
 * Title (+ LPA right) → Company → Address → work rhythm (type / weekly off)
 * No work-city location, no Current/Past status (elder-friendly scan).
 */
function CareerRow({ item, isLast, workTypeLabel = null, weeklyOffLabel = null }) {
  const Icon = item.kind === 'business' ? Building2 : Briefcase;

  return (
    <li className="relative flex gap-3 min-w-0">
      <div className="flex flex-col items-center flex-shrink-0">
        {item.logoUrl ? (
          <img
            src={item.logoUrl}
            alt=""
            width={36}
            height={36}
            className="mt-0.5 h-9 w-9 rounded-lg object-contain bg-white border border-[#E8DDD4] dark:border-border"
          />
        ) : (
          <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3] border border-[#E8DDD4] dark:border-border">
            <Icon className="w-4 h-4" aria-hidden="true" />
          </span>
        )}
        {!isLast ? (
          <span className="w-px flex-1 min-h-[1.25rem] bg-[#E8DDD4] dark:bg-elevated mt-1" aria-hidden="true" />
        ) : null}
      </div>
      <div className={`min-w-0 flex-1 ${isLast ? 'pb-0' : 'pb-3.5'}`}>
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <p className="text-[1.05rem] sm:text-[1.1rem] font-semibold leading-snug tracking-tight text-foreground">
              {item.title}
            </p>
            {item.company ? (
              <p className="text-[13px] font-bold text-[#6B5344] dark:text-[#F5EDE3] leading-snug mt-0.5">
                {item.company}
              </p>
            ) : null}
            {item.address ? (
              <p className="text-[13px] font-medium text-[#9CA3AF] mt-0.5 leading-snug line-clamp-1">
                {item.address}
              </p>
            ) : null}
            <WorkRhythmMeta workTypeLabel={workTypeLabel} weeklyOffLabel={weeklyOffLabel} />
          </div>
          <LpaPill parts={item.packageParts} className="flex-shrink-0" />
        </div>
      </div>
    </li>
  );
}

/**
 * Additional income — source title + package pill (same LPA language as career).
 */
function IncomeSourceRow({ item, isLast }) {
  return (
    <li className="relative flex gap-3 min-w-0">
      <div className="flex flex-col items-center flex-shrink-0">
        <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3] border border-[#E8DDD4] dark:border-border">
          <CircleDollarSign className="w-4 h-4" aria-hidden="true" />
        </span>
        {!isLast ? (
          <span className="w-px flex-1 min-h-[1.25rem] bg-[#E8DDD4] dark:bg-elevated mt-1" aria-hidden="true" />
        ) : null}
      </div>
      <div className={`min-w-0 flex-1 ${isLast ? 'pb-0' : 'pb-3.5'}`}>
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <p className="text-[1.05rem] sm:text-[1.1rem] font-semibold leading-snug tracking-tight text-foreground">
              {item.title}
            </p>
            {item.description ? (
              <p className="text-[13px] font-bold text-[#6B5344] dark:text-[#F5EDE3] leading-snug mt-0.5">
                {item.description}
              </p>
            ) : null}
          </div>
          <LpaPill parts={item.packageParts} className="flex-shrink-0" />
        </div>
      </div>
    </li>
  );
}

/**
 * Education entry — same scaffold as Career:
 *   Level eyebrow, then logo/icon + degree → specialization → institution
 */
function EducationEntry({ item, isLast }) {
  return (
    <li className={`list-none ${isLast ? '' : 'mb-3'}`}>
      {item.levelLabel ? (
        <div className="mb-1.5">
          <SectorEyebrow label={item.levelLabel} />
        </div>
      ) : null}
      <div className="flex gap-3 min-w-0">
        <div className="flex flex-col items-center flex-shrink-0">
          {item.logoUrl ? (
            <img
              src={item.logoUrl}
              alt=""
              width={36}
              height={36}
              className="mt-0.5 h-9 w-9 rounded-lg object-contain bg-white border border-[#E8DDD4] dark:border-border"
            />
          ) : (
            <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3] border border-[#E8DDD4] dark:border-border">
              <GraduationCap className="w-4 h-4" aria-hidden="true" />
            </span>
          )}
          {!isLast ? (
            <span className="w-px flex-1 min-h-[0.75rem] bg-[#E8DDD4] dark:bg-elevated mt-1" aria-hidden="true" />
          ) : null}
        </div>
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="text-[1.05rem] sm:text-[1.1rem] font-semibold leading-snug tracking-tight text-foreground">
            {item.title}
          </p>
          {item.subtitle ? (
            <p className="text-[13px] font-bold text-[#6B5344] dark:text-[#F5EDE3] leading-snug mt-0.5">
              {item.subtitle}
            </p>
          ) : null}
          {item.meta ? (
            <p className="text-[13px] font-medium text-[#9CA3AF] leading-snug mt-0.5">
              {item.meta}
            </p>
          ) : null}
        </div>
      </div>
    </li>
  );
}

function EmploymentStatusBlock({ profile, t }) {
  const status = cleanText(profile?.employmentStatus);
  if (status === 'Student') {
    const details = [
      cleanText(profile?.studentCourse),
      cleanText(profile?.expectedYear)
        ? t('profileView.career.expectedYear', { year: cleanText(profile.expectedYear) })
        : null,
    ].filter(Boolean);
    return (
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B1428] dark:text-[#E8D5A3] leading-none">
          {profileValueLabel(t, 'employmentStatus', 'Student') || t('profileView.career.student')}
        </p>
        {details.length > 0 ? (
          <p className="text-sm text-muted-foreground mt-1">{details.join(' · ')}</p>
        ) : null}
      </div>
    );
  }
  if (status === 'Not Working') {
    const reason = cleanText(profile?.notWorkingReason);
    return (
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B1428] dark:text-[#E8D5A3] leading-none">
          {profileValueLabel(t, 'employmentStatus', 'Not Working') || t('profileView.career.notWorking')}
        </p>
        {reason ? (
          <p className="text-sm text-muted-foreground mt-1">{reason}</p>
        ) : null}
      </div>
    );
  }
  return null;
}

/**
 * Know {firstName} + Career & Education as titled sections
 * (same title weight as Family / Preferences).
 *
 * Hierarchy:
 *   Know: Birth → Personal
 *   Career & Education: work / income / qualifications
 *   Lifestyle lives under Preferences pills (beside Looking for)
 */
export function ProfileCareerEducationCard({
  profile,
  initialVisible = 1,
  className = '',
  isOwnProfile = false,
  onAddEducation = null,
  onAddCareer = null,
  onEditBirth = null,
  onEditPersonal = null,
  onOpenAstro = null,
  showAstroLink = false,
  flush = false,
}) {
  const { t } = useTranslation();
  const firstName = cleanText(profile?.candidateFirstName)
    || cleanText(String(profile?.candidateFullName || '').split(/\s+/)[0])
    || null;
  const knowTitle = firstName
    ? t('profileView.career.knowFirstName', { name: firstName })
    : t('profileView.career.knowMore');
  const careerItems = useMemo(
    () => buildCareerItems(profile?.employments, profile?.businesses, profile, t),
    [profile, t],
  );
  // Product rule: one job/business only on profile display
  const primaryCareer = careerItems.slice(0, 1);
  const educationItems = useMemo(
    () => buildEducationItems(profile?.educations, t),
    [profile?.educations, t],
  );
  const incomeItems = useMemo(
    () => buildIncomeSourceItems(profile?.incomeSources, t),
    [profile?.incomeSources, t],
  );

  const workTypeLabel = formatWorkTypeLabel(profile?.workType, t);
  const weeklyOffLabel = formatWeeklyOffLabel(profile, t);

  const sectorHeader = useMemo(() => {
    const current = careerItems.find((i) => i.isCurrent && i.sector)
      || careerItems.find((i) => i.sector);
    return current?.sector || null;
  }, [careerItems]);

  const status = cleanText(profile?.employmentStatus);
  const showStatusBlock = primaryCareer.length === 0
    && (status === 'Student' || status === 'Not Working');

  const [educationExpanded, setEducationExpanded] = useState(false);

  const showCandidate = hasCandidateDetails(profile) || Boolean(isOwnProfile);

  // One education is enough — only nudge when none exist
  const showAddEducation = Boolean(
    isOwnProfile
    && typeof onAddEducation === 'function'
    && educationItems.length === 0,
  );

  // One career/status is enough — nudge when neither job/business nor student/not-working
  const showAddCareer = Boolean(
    isOwnProfile
    && typeof onAddCareer === 'function'
    && primaryCareer.length === 0
    && !showStatusBlock,
  );

  const hasCareerBlock = primaryCareer.length > 0 || showStatusBlock;
  const hasIncomeBlock = incomeItems.length > 0;
  // Never nudge "other income" — optional only when already present
  const showCareerWork = Boolean(hasCareerBlock || hasIncomeBlock || showAddCareer);
  const showEducationBlock = Boolean(educationItems.length > 0 || showAddEducation);
  const showCareerEducationSection = showCareerWork || showEducationBlock || Boolean(isOwnProfile);

  if (!showCandidate && !showCareerEducationSection) {
    return null;
  }

  const visibleEducation = educationExpanded
    ? educationItems
    : educationItems.slice(0, initialVisible);
  const educationHidden = Math.max(0, educationItems.length - initialVisible);
  const moreEduLabel = educationHidden === 1
    ? t('profileView.career.oneMoreQualification')
    : t('profileView.career.moreQualifications', { count: educationHidden });

  const shellClass = `${flush ? PROFILE_SHEET_SECTION_CLASS : PROFILE_SECTION_CARD_CLASS} ${className}`.trim();

  const SectionTitle = ({ children }) => (
    <SingleLineFitText
      as="p"
      className={`${PROFILE_SECTION_TITLE_CLASS} mb-3`}
      minFontPx={14}
    >
      {children}
    </SingleLineFitText>
  );

  return (
    <>
      {showCandidate ? (
        <section
          id={!showCareerEducationSection ? sectionDomId('career') : undefined}
          data-profile-section="know"
          data-profile-story-shell="know"
          data-story-prompt="candidate-details"
          className={shellClass}
        >
          <SectionTitle>{knowTitle}</SectionTitle>
          <CandidateDetailsBody
            profile={profile}
            firstSection
            showAstroLink={showAstroLink}
            onOpenAstro={onOpenAstro}
            isOwnProfile={isOwnProfile}
            onEditBirth={onEditBirth}
            onEditPersonal={onEditPersonal}
          />
        </section>
      ) : null}

      {showCareerEducationSection ? (
        <section
          id={sectionDomId('career')}
          data-profile-section="career"
          data-profile-story-shell="career-education"
          className={shellClass}
        >
          <SectionTitle>{t('profileView.career.careerEducation')}</SectionTitle>

          {showStatusBlock ? (
            <div className="mt-1">
              <EmploymentStatusBlock profile={profile} t={t} />
            </div>
          ) : null}

          {primaryCareer.length > 0 ? (
            <div className={showStatusBlock ? 'mt-3.5 pt-3 border-t border-[#E8DDD4]/80 dark:border-border' : 'mt-1'}>
              {sectorHeader ? (
                <>
                  <SectorEyebrow label={sectorHeader} fallback={t('profileView.career.sectorDefault')} />
                  <div className="mb-2" />
                </>
              ) : null}
              <ul className="list-none m-0 p-0">
                {primaryCareer.map((item) => (
                  <CareerRow
                    key={item.key}
                    item={item}
                    isLast
                    workTypeLabel={workTypeLabel}
                    weeklyOffLabel={weeklyOffLabel}
                  />
                ))}
              </ul>
            </div>
          ) : null}

          {showAddCareer ? (
            <div className={showStatusBlock ? 'mt-3.5 pt-3 border-t border-[#E8DDD4]/80 dark:border-border' : 'mt-1'}>
              <OwnProfileFillCue
                label={t('profileView.career.career')}
                hint={t('profileView.career.addCareerHint')}
                onEdit={onAddCareer}
              />
            </div>
          ) : null}

          {hasIncomeBlock ? (
            <div
              className={(hasCareerBlock || showAddCareer) ? 'mt-3.5 pt-3 border-t border-[#E8DDD4]/80 dark:border-border' : 'mt-1'}
              data-other-income-block=""
            >
              <SectorEyebrow label={t('profileView.career.otherIncome')} fallback={t('profileView.career.otherIncome')} />
              <div className="mb-2" />
              <ul className="list-none m-0 p-0">
                {incomeItems.map((item, i) => (
                  <IncomeSourceRow
                    key={item.key}
                    item={item}
                    isLast={i === incomeItems.length - 1}
                  />
                ))}
              </ul>
            </div>
          ) : null}

          {educationItems.length > 0 ? (
            <div
              className={(showCareerWork || hasIncomeBlock) ? 'mt-3.5 pt-3 border-t border-[#E8DDD4]/80 dark:border-border' : 'mt-1'}
              data-education-block=""
            >
              <ul className="list-none m-0 p-0">
                {visibleEducation.map((item, i) => (
                  <EducationEntry
                    key={item.key}
                    item={item}
                    isLast={i === visibleEducation.length - 1 && !(educationHidden > 0 && !educationExpanded)}
                  />
                ))}
              </ul>
              <ExpandToggle
                hiddenCount={educationHidden}
                expanded={educationExpanded}
                moreLabel={moreEduLabel}
                showLessLabel={t('profileView.career.showLess')}
                onExpand={() => setEducationExpanded(true)}
                onCollapse={() => setEducationExpanded(false)}
              />
            </div>
          ) : null}

          {showAddEducation ? (
            <div className={(showCareerWork || educationItems.length > 0 || hasIncomeBlock) ? 'mt-3.5 pt-3 border-t border-[#E8DDD4]/80 dark:border-border' : 'mt-1'}>
              <OwnProfileFillCue
                label={t('profileView.career.education')}
                hint={t('profileView.career.addEducationHint')}
                onEdit={onAddEducation}
              />
            </div>
          ) : null}
        </section>
      ) : null}
    </>
  );
}
