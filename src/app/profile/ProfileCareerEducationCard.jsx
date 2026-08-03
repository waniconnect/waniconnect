import { useMemo, useState } from 'react';
import { Briefcase, Building2, CalendarDays, ChevronUp, CircleDollarSign, GraduationCap, House, Monitor } from 'lucide-react';
import { formatFullLocation } from '../../config/constants';
import { SIGNUP_EMPLOYMENT_TYPE } from '../../config/employmentOptions';
import { formatPackageDisplay } from '../../config/currencyOptions';
import { SingleLineFitText } from '../components/SingleLineFitText';
import { PROFILE_SECTION_TITLE_CLASS, PROFILE_SECTION_CARD_CLASS, PROFILE_SHEET_SECTION_CLASS } from './profileTypography';
import { sectionDomId } from './profileViewLayout';
import { CandidateDetailsBody, hasCandidateDetails } from './ProfileCandidateDetailsCard';

function cleanText(value) {
  if (!value) return null;
  return String(value).trim() || null;
}

function resolveEducationOption(value, otherValue) {
  const normalized = cleanText(value);
  return normalized === 'Other' ? cleanText(otherValue) : normalized;
}

function isUsableLogoUrl(url) {
  const raw = cleanText(url);
  if (!raw) return false;
  if (/logo\.dev/i.test(raw)) return false;
  return true;
}

/** Compact work-type label for profile scan. */
function formatWorkTypeLabel(raw) {
  const t = cleanText(raw);
  if (!t) return null;
  if (/work from home|remote/i.test(t)) return 'Remote';
  if (/work from office/i.test(t)) return 'Office';
  if (/hybrid/i.test(t)) return 'Hybrid';
  return t;
}

/**
 * Weekly holiday for profile scan.
 * Prefer specific days when present (even if leaveDays is Custom).
 */
function formatWeeklyOffLabel(profile) {
  const custom = Array.isArray(profile?.leaveDaysCustom)
    ? profile.leaveDaysCustom.map((d) => cleanText(d)).filter(Boolean)
    : [];
  if (custom.length > 0) {
    const short = custom.map((d) => (d.length > 3 ? d.slice(0, 3) : d));
    if (short.length === 1) return `Holiday - ${short[0]}`;
    if (short.length === 2) return `Holiday - ${short[0]} & ${short[1]}`;
    return `Holiday - ${short.join(', ')}`;
  }
  const leave = cleanText(profile?.leaveDays);
  if (!leave || leave === 'Custom') return null;
  if (/rotating/i.test(leave)) return 'Rotating holidays';
  if (/no fixed/i.test(leave)) return 'No fixed holiday';
  // e.g. "Saturday & Sunday" presets — keep readable, swap Off wording if present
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

function buildCareerItems(employments, businesses, profile) {
  const fallbackIncome = profile?.annualIncome;
  const fallbackCurrency = profile?.annualIncomeCurrency || 'INR';
  const jobs = (Array.isArray(employments) ? employments : []).map((emp, index) => ({
    kind: 'job',
    key: emp?.id || `job-${index}`,
    isCurrent: Boolean(emp?.isCurrent),
    sortOrder: Number(emp?.sortOrder) || 0,
    title: cleanText(emp?.designation) || 'Employee',
    company: cleanText(emp?.companyName) || 'Company not specified',
    sector: cleanText(emp?.employerType),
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
      title: cleanText(b?.businessName) || 'Business',
      company: typeLabel,
      sector: SIGNUP_EMPLOYMENT_TYPE.BUSINESS,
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

function resolveIncomeSourceLabel(src) {
  const source = cleanText(src?.source);
  if (!source) return null;
  if (source === 'Other') return cleanText(src?.sourceOther) || 'Other income';
  return source;
}

function buildIncomeSourceItems(incomeSources) {
  return (Array.isArray(incomeSources) ? incomeSources : [])
    .slice()
    .sort((a, b) => (Number(a?.sortOrder) || 0) - (Number(b?.sortOrder) || 0))
    .map((src, index) => {
      const title = resolveIncomeSourceLabel(src);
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

function formatEducationLevelLabel(level) {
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
  return short[raw] || raw;
}

function buildEducationItems(educations) {
  return (Array.isArray(educations) ? educations : [])
    .slice()
    .sort((a, b) => (Number(a?.sortOrder) || 0) - (Number(b?.sortOrder) || 0))
    .map((edu, index) => {
      const level = resolveEducationOption(edu?.level, edu?.levelOther);
      const degree = resolveEducationOption(edu?.degreeType, edu?.degreeTypeOther);
      const field = cleanText(edu?.fieldOfStudy);
      // Title = degree (or stream/field for school); field as quieter secondary
      const title = degree || field || level || 'Qualification';
      const institution = cleanText(edu?.collegeName)
        || cleanText(edu?.universityName)
        || null;
      return {
        key: edu?.id || `edu-${index}`,
        levelLabel: formatEducationLevelLabel(level),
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
      Show less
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

function SectorEyebrow({ label }) {
  const text = cleanText(label) || 'Career';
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

function EmploymentStatusBlock({ profile }) {
  const status = cleanText(profile?.employmentStatus);
  if (status === 'Student') {
    const details = [
      cleanText(profile?.studentCourse),
      cleanText(profile?.expectedYear)
        ? `Expected ${cleanText(profile.expectedYear)}`
        : null,
    ].filter(Boolean);
    return (
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B1428] dark:text-[#E8D5A3] leading-none">
          Student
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
          Not working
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
  onAddIncome = null,
  onOpenAstro = null,
  showAstroLink = false,
  flush = false,
}) {
  const firstName = cleanText(profile?.candidateFirstName)
    || cleanText(String(profile?.candidateFullName || '').split(/\s+/)[0])
    || null;
  const knowTitle = firstName ? `Know ${firstName}` : 'Know more';
  const careerItems = useMemo(
    () => buildCareerItems(profile?.employments, profile?.businesses, profile),
    [profile],
  );
  // Product rule: one job/business only on profile display
  const primaryCareer = careerItems.slice(0, 1);
  const educationItems = useMemo(
    () => buildEducationItems(profile?.educations),
    [profile?.educations],
  );
  const incomeItems = useMemo(
    () => buildIncomeSourceItems(profile?.incomeSources),
    [profile?.incomeSources],
  );

  const workTypeLabel = formatWorkTypeLabel(profile?.workType);
  const weeklyOffLabel = formatWeeklyOffLabel(profile);

  const sectorHeader = useMemo(() => {
    const current = careerItems.find((i) => i.isCurrent && i.sector)
      || careerItems.find((i) => i.sector);
    return current?.sector || null;
  }, [careerItems]);

  const status = cleanText(profile?.employmentStatus);
  const showStatusBlock = primaryCareer.length === 0
    && (status === 'Student' || status === 'Not Working');

  const [educationExpanded, setEducationExpanded] = useState(false);

  const showCandidate = hasCandidateDetails(profile);

  const showAddEducation = Boolean(
    isOwnProfile
    && typeof onAddEducation === 'function'
    && educationItems.length === 0
    && (primaryCareer.length > 0 || showStatusBlock || showCandidate),
  );

  const showAddIncome = Boolean(
    isOwnProfile
    && typeof onAddIncome === 'function'
    && incomeItems.length === 0
    && primaryCareer.length > 0,
  );

  const hasCareerBlock = primaryCareer.length > 0 || showStatusBlock;
  const hasIncomeBlock = incomeItems.length > 0;
  const showCareerWork = Boolean(hasCareerBlock || hasIncomeBlock || showAddIncome);
  const showEducationBlock = Boolean(educationItems.length > 0 || showAddEducation);
  const showCareerEducationSection = showCareerWork || showEducationBlock;

  if (!showCandidate && !showCareerEducationSection) {
    return null;
  }

  const visibleEducation = educationExpanded
    ? educationItems
    : educationItems.slice(0, initialVisible);
  const educationHidden = Math.max(0, educationItems.length - initialVisible);
  const moreEduLabel = educationHidden === 1
    ? '+1 more qualification'
    : `+${educationHidden} more qualifications`;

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
          <SectionTitle>Career & Education</SectionTitle>

          {showStatusBlock ? (
            <div className="mt-1">
              <EmploymentStatusBlock profile={profile} />
            </div>
          ) : null}

          {primaryCareer.length > 0 ? (
            <div className={showStatusBlock ? 'mt-3.5 pt-3 border-t border-[#E8DDD4]/80 dark:border-border' : 'mt-1'}>
              {sectorHeader ? (
                <>
                  <SectorEyebrow label={sectorHeader} />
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

          {hasIncomeBlock ? (
            <div
              className={hasCareerBlock ? 'mt-3.5 pt-3 border-t border-[#E8DDD4]/80 dark:border-border' : 'mt-1'}
              data-other-income-block=""
            >
              <SectorEyebrow label="Other income" />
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

          {showAddIncome ? (
            <div className={(hasCareerBlock || hasIncomeBlock) ? 'mt-3.5 pt-3 border-t border-[#E8DDD4]/80 dark:border-border' : 'mt-1'}>
              <button
                type="button"
                onClick={onAddIncome}
                className="w-full flex items-center gap-3 rounded-2xl border border-dashed border-[#E8DDD4] dark:border-border bg-[#FDF8F3]/60 dark:bg-muted/40 px-3 py-3 text-left hover:border-[#6B1428]/40 dark:hover:border-[#E8D5A3]/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]"
              >
                <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3] border border-[#E8DDD4] dark:border-border">
                  <CircleDollarSign className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold text-[#6B1428] dark:text-[#E8D5A3]">
                    Add other income
                  </span>
                  <span className="block text-[13px] text-[#6B5344] dark:text-muted-foreground mt-0.5">
                    Rental, investments, farming, etc.
                  </span>
                </span>
              </button>
            </div>
          ) : null}

          {educationItems.length > 0 ? (
            <div
              className={showCareerWork ? 'mt-3.5 pt-3 border-t border-[#E8DDD4]/80 dark:border-border' : 'mt-1'}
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
                onExpand={() => setEducationExpanded(true)}
                onCollapse={() => setEducationExpanded(false)}
              />
            </div>
          ) : null}

          {showAddEducation ? (
            <div className={(showCareerWork || educationItems.length > 0) ? 'mt-3.5 pt-3 border-t border-[#E8DDD4]/80 dark:border-border' : 'mt-1'}>
              <button
                type="button"
                onClick={onAddEducation}
                className="w-full flex items-center gap-3 rounded-2xl border border-dashed border-[#E8DDD4] dark:border-border bg-[#FDF8F3]/60 dark:bg-muted/40 px-3 py-3 text-left hover:border-[#6B1428]/40 dark:hover:border-[#E8D5A3]/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]"
              >
                <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3] border border-[#E8DDD4] dark:border-border">
                  <GraduationCap className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold text-[#6B1428] dark:text-[#E8D5A3]">
                    Add education
                  </span>
                  <span className="block text-[13px] text-[#6B5344] dark:text-muted-foreground mt-0.5">
                    Degree, college and location
                  </span>
                </span>
              </button>
            </div>
          ) : null}
        </section>
      ) : null}
    </>
  );
}
