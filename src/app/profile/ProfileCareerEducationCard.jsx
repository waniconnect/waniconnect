import { useMemo, useState } from 'react';
import { Briefcase, Building2, CalendarDays, ChevronUp, GraduationCap, House, Monitor } from 'lucide-react';
import { formatFullLocation } from '../../config/constants';
import { SIGNUP_EMPLOYMENT_TYPE } from '../../config/employmentOptions';
import { formatPackageDisplay } from '../../config/currencyOptions';
import { sectionDomId } from './profileViewLayout';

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

function educationLocation(edu) {
  return formatFullLocation({
    city: edu?.collegeCity,
    cityOther: edu?.collegeCityOther,
    state: edu?.collegeState,
    stateOther: edu?.collegeStateOther,
    country: edu?.collegeCountry,
    countryOther: edu?.collegeCountryOther,
  });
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
 * Weekly off for profile scan.
 * Prefer specific days when present (even if leaveDays is Custom).
 */
function formatWeeklyOffLabel(profile) {
  const custom = Array.isArray(profile?.leaveDaysCustom)
    ? profile.leaveDaysCustom.map((d) => cleanText(d)).filter(Boolean)
    : [];
  if (custom.length > 0) {
    const short = custom.map((d) => (d.length > 3 ? d.slice(0, 3) : d));
    if (short.length === 1) return `Off ${short[0]}`;
    if (short.length === 2) return `Off ${short[0]} & ${short[1]}`;
    return `Off ${short.join(', ')}`;
  }
  const leave = cleanText(profile?.leaveDays);
  if (!leave || leave === 'Custom') return null;
  if (/rotating/i.test(leave)) return 'Rotating offs';
  if (/no fixed/i.test(leave)) return 'No fixed off';
  return leave;
}

/** Package display for career pill (₹ LPA or $ absolute). */
function incomeToPackageParts(annualIncome, currency) {
  return formatPackageDisplay(annualIncome, currency || 'INR');
}

function buildCareerItems(employments, businesses, profile) {
  const fallbackIncome = profile?.annualIncome;
  const fallbackCurrency = profile?.annualIncomeCurrency || 'INR';
  // workCity is stored on employment but intentionally not shown on this card.
  const jobs = (Array.isArray(employments) ? employments : []).map((emp, index) => ({
    kind: 'job',
    key: emp?.id || `job-${index}`,
    isCurrent: Boolean(emp?.isCurrent),
    sortOrder: Number(emp?.sortOrder) || 0,
    title: cleanText(emp?.designation) || 'Employee',
    company: cleanText(emp?.companyName) || 'Company not specified',
    sector: cleanText(emp?.employerType),
    address: cleanText(emp?.companyAddress),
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
      address: cleanText(b?.businessAddress),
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

function buildEducationItems(educations) {
  return (Array.isArray(educations) ? educations : [])
    .slice()
    .sort((a, b) => (Number(a?.sortOrder) || 0) - (Number(b?.sortOrder) || 0))
    .map((edu, index) => {
      const institution = cleanText(edu?.collegeName)
        || cleanText(edu?.universityName)
        || 'Institute not specified';
      const degree = [
        resolveEducationOption(edu?.degreeType, edu?.degreeTypeOther),
        cleanText(edu?.fieldOfStudy),
      ].filter(Boolean).join(', ')
        || resolveEducationOption(edu?.level, edu?.levelOther)
        || null;
      const year = cleanText(edu?.passingYear);
      const loc = educationLocation(edu);
      const metaParts = [year, loc].filter(Boolean);
      return {
        key: edu?.id || `edu-${index}`,
        title: institution,
        subtitle: degree,
        meta: metaParts.length ? metaParts.join(' · ') : null,
        level: resolveEducationOption(edu?.level, edu?.levelOther),
      };
    });
}

function ShowMoreToggle({ hiddenCount, expanded, onExpand, onCollapse }) {
  if (hiddenCount <= 0) return null;
  if (!expanded) {
    return (
      <button
        type="button"
        onClick={onExpand}
        className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] rounded-sm"
      >
        {`Show ${hiddenCount} more`}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onCollapse}
      className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-[#6B5344] dark:text-muted-foreground underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] rounded-sm"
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

function WorkRhythmChip({ icon: Icon, label }) {
  if (!label) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8DDD4] dark:border-[#E8D5A3]/35 bg-[#FDF8F3] dark:bg-[#2A2226] pl-2 pr-2.5 py-1 shadow-sm dark:shadow-none">
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#6B142812] dark:bg-[#E8D5A3]/20 text-[#6B1428] dark:text-[#E8D5A3]">
        <Icon className="w-3 h-3" aria-hidden="true" strokeWidth={2.25} />
      </span>
      <span className="text-[13px] font-semibold text-[#4A3728] dark:text-[#F0E6D8] leading-none">
        {label}
      </span>
    </span>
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

function WorkRhythmChips({ workTypeLabel, weeklyOffLabel }) {
  if (!workTypeLabel && !weeklyOffLabel) return null;
  const TypeIcon = workTypeIcon(workTypeLabel);
  return (
    <div className="flex flex-wrap items-center gap-2 mt-2 mb-3" data-work-rhythm="chips">
      <WorkRhythmChip icon={TypeIcon} label={workTypeLabel} />
      <WorkRhythmChip icon={CalendarDays} label={weeklyOffLabel} />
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
 * Title (+ LPA right) → Company → Address
 * No work-city location, no Current/Past status (elder-friendly scan).
 */
function CareerRow({ item, isLast }) {
  const Icon = item.kind === 'business' ? Building2 : Briefcase;

  return (
    <li className="relative flex gap-3 min-w-0">
      <div className="flex flex-col items-center flex-shrink-0">
        {item.logoUrl ? (
          <img
            src={item.logoUrl}
            alt=""
            width={40}
            height={40}
            className="mt-0.5 h-10 w-10 rounded-lg object-contain bg-white border border-[#E8DDD4] dark:border-border"
          />
        ) : (
          <span className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-lg bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3] border border-[#E8DDD4] dark:border-border">
            <Icon className="w-5 h-5" aria-hidden="true" />
          </span>
        )}
        {!isLast ? (
          <span className="w-px flex-1 min-h-[1.25rem] bg-[#E8DDD4] dark:bg-elevated mt-1" aria-hidden="true" />
        ) : null}
      </div>
      <div className={`min-w-0 flex-1 ${isLast ? 'pb-0' : 'pb-5'}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[17px] font-semibold text-foreground leading-tight">
              {item.title}
            </p>
            {item.company ? (
              <p className="text-[15px] font-medium text-foreground/85 dark:text-foreground/90 leading-tight">
                {item.company}
              </p>
            ) : null}
            {item.address ? (
              <p className="text-sm text-[#6B5344] dark:text-muted-foreground mt-1 leading-snug">
                {item.address}
              </p>
            ) : null}
          </div>
          <LpaPill parts={item.packageParts} />
        </div>
      </div>
    </li>
  );
}

function EducationRow({ item, isLast }) {
  return (
    <li className="relative flex gap-3 min-w-0">
      <div className="flex flex-col items-center flex-shrink-0">
        <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3] border border-[#E8DDD4] dark:border-border">
          <GraduationCap className="w-4 h-4" aria-hidden="true" />
        </span>
        {!isLast ? (
          <span className="w-px flex-1 min-h-[1.25rem] bg-[#E8DDD4] dark:bg-elevated mt-1" aria-hidden="true" />
        ) : null}
      </div>
      <div className={`min-w-0 flex-1 ${isLast ? 'pb-0' : 'pb-5'}`}>
        <p className="text-base font-semibold text-foreground leading-snug">{item.title}</p>
        {item.subtitle ? (
          <p className="text-sm text-muted-foreground mt-0.5">{item.subtitle}</p>
        ) : null}
        {item.meta ? (
          <p className="text-sm text-[#9CA3AF] mt-0.5">{item.meta}</p>
        ) : null}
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
      <div className="mt-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B1428] dark:text-[#E8D5A3] leading-none">
          Student
        </p>
        {details.length > 0 ? (
          <p className="text-sm text-muted-foreground">{details.join(' · ')}</p>
        ) : null}
      </div>
    );
  }
  if (status === 'Not Working') {
    const reason = cleanText(profile?.notWorkingReason);
    return (
      <div className="mt-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B1428] dark:text-[#E8D5A3] leading-none">
          Not working
        </p>
        {reason ? (
          <p className="text-sm text-muted-foreground">{reason}</p>
        ) : null}
      </div>
    );
  }
  return null;
}

/**
 * Inline LinkedIn/Tal-style Career + Education card for Profile View.
 *
 * Hierarchy:
 *   Sector (uppercase header, replaces static CAREER)
 *   Work rhythm once (Remote · Off Sat & Sun) — profile-level
 *   Per job: Title + LPA right → Company → Address → status
 *   Education block unchanged
 */
export function ProfileCareerEducationCard({
  profile,
  initialVisible = 1,
  className = '',
}) {
  const careerItems = useMemo(
    () => buildCareerItems(profile?.employments, profile?.businesses, profile),
    [profile],
  );
  const educationItems = useMemo(
    () => buildEducationItems(profile?.educations),
    [profile?.educations],
  );

  const workTypeLabel = formatWorkTypeLabel(profile?.workType);
  const weeklyOffLabel = formatWeeklyOffLabel(profile);

  const sectorHeader = useMemo(() => {
    const current = careerItems.find((i) => i.isCurrent && i.sector)
      || careerItems.find((i) => i.sector);
    return current?.sector || null;
  }, [careerItems]);

  const status = cleanText(profile?.employmentStatus);
  const showStatusBlock = careerItems.length === 0
    && (status === 'Student' || status === 'Not Working');

  const [careerExpanded, setCareerExpanded] = useState(false);
  const [educationExpanded, setEducationExpanded] = useState(false);

  if (!careerItems.length && !educationItems.length && !showStatusBlock) return null;

  const visibleCareer = careerExpanded
    ? careerItems
    : careerItems.slice(0, initialVisible);
  const careerHidden = Math.max(0, careerItems.length - initialVisible);

  const visibleEducation = educationExpanded
    ? educationItems
    : educationItems.slice(0, initialVisible);
  const educationHidden = Math.max(0, educationItems.length - initialVisible);

  const hasCareerBlock = careerItems.length > 0 || showStatusBlock;

  return (
    <section
      id={sectionDomId('career')}
      data-profile-section="career"
      data-profile-story-shell="career-education"
      className={`rounded-[28px] border border-[#E8DDD4] dark:border-border bg-card p-5 shadow-[0px_2px_12px_rgba(107,20,40,0.04)] ${className}`.trim()}
    >
      <h3 className="text-xl font-semibold text-foreground leading-tight">
        Career and Education
      </h3>

      {showStatusBlock ? <EmploymentStatusBlock profile={profile} /> : null}

      {careerItems.length > 0 ? (
        <div className="mt-4">
          <SectorEyebrow label={sectorHeader || 'Career'} />
          {(workTypeLabel || weeklyOffLabel) ? (
            <WorkRhythmChips workTypeLabel={workTypeLabel} weeklyOffLabel={weeklyOffLabel} />
          ) : (
            <div className="mb-3" />
          )}
          <ul className="list-none m-0 p-0">
            {visibleCareer.map((item, i) => (
              <CareerRow
                key={item.key}
                item={item}
                isLast={i === visibleCareer.length - 1 && !(careerHidden > 0 && !careerExpanded)}
              />
            ))}
          </ul>
          <ShowMoreToggle
            hiddenCount={careerHidden}
            expanded={careerExpanded}
            onExpand={() => setCareerExpanded(true)}
            onCollapse={() => setCareerExpanded(false)}
          />
        </div>
      ) : null}

      {educationItems.length > 0 ? (
        <div className={hasCareerBlock ? 'mt-6' : 'mt-4'}>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#9CA3AF] mb-3">
            Education
          </p>
          <ul className="list-none m-0 p-0">
            {visibleEducation.map((item, i) => (
              <EducationRow
                key={item.key}
                item={item}
                isLast={i === visibleEducation.length - 1 && !(educationHidden > 0 && !educationExpanded)}
              />
            ))}
          </ul>
          <ShowMoreToggle
            hiddenCount={educationHidden}
            expanded={educationExpanded}
            onExpand={() => setEducationExpanded(true)}
            onCollapse={() => setEducationExpanded(false)}
          />
        </div>
      ) : null}
    </section>
  );
}
