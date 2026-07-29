import { useState } from 'react';
import { Briefcase } from 'lucide-react';

/**
 * Phase 3 — Tal-style employment timeline (presentation of profile.employments).
 * Full Career section InfoRows / businesses / income / education stay elsewhere.
 */

function EmploymentTimelineItem({ emp, locationLabel, incomeLabel, incomeCaption, isLast }) {
  const designation = String(emp?.designation || '').trim() || 'Employee';
  const company = String(emp?.companyName || '').trim();
  const employerType = String(emp?.employerType || '').trim();
  const isCurrent = Boolean(emp?.isCurrent);

  return (
    <li className="relative flex gap-3 min-w-0">
      <div className="flex flex-col items-center flex-shrink-0">
        <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-full bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3] border border-[#E8DDD4] dark:border-[#2d3148]">
          <Briefcase className="w-4 h-4" aria-hidden="true" />
        </span>
        {!isLast ? (
          <span className="w-px flex-1 min-h-[1.25rem] bg-[#E8DDD4] dark:bg-[#2d3148] mt-1" aria-hidden="true" />
        ) : null}
      </div>
      <div className={`min-w-0 flex-1 ${isLast ? 'pb-0' : 'pb-5'}`}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-base font-semibold text-[#1A1A1A] dark:text-[#e8e9f3] leading-snug">
              {designation}
            </p>
            <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
              {[company, locationLabel].filter(Boolean).join(' · ') || 'Company not specified'}
            </p>
            {employerType ? (
              <p className="text-sm text-[#9CA3AF] mt-0.5">{employerType}</p>
            ) : null}
          </div>
          {incomeLabel ? (
            <span
              className="flex-shrink-0 text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] px-2.5 py-1 rounded-full"
              title={incomeCaption}
            >
              {incomeLabel}
            </span>
          ) : null}
        </div>
        <p className="text-xs font-medium mt-1.5 text-[#6B5344] dark:text-[#9CA3AF]">
          {isCurrent ? (
            <span className="text-[#10B981]">Current · Now</span>
          ) : (
            <span>Past role</span>
          )}
        </p>
      </div>
    </li>
  );
}

/**
 * @param {{
 *   employments?: any[],
 *   formatLocation: (emp: any) => string,
 *   formatIncome: (emp: any) => string | null,
 *   incomeCaption?: string,
 *   onJumpToCareer?: () => void,
 *   initialVisible?: number,
 * }} props
 */
export function ProfileCareerTimeline({
  employments = [],
  formatLocation,
  formatIncome,
  incomeCaption,
  onJumpToCareer,
  initialVisible = 2,
}) {
  const list = Array.isArray(employments) ? employments : [];
  const [expanded, setExpanded] = useState(false);

  if (!list.length) return null;

  const visible = expanded ? list : list.slice(0, initialVisible);
  const hiddenCount = Math.max(0, list.length - initialVisible);

  return (
    <section
      data-profile-story-shell="career-timeline"
      data-career-timeline="employment"
      className="rounded-[28px] border border-[#E8DDD4] dark:border-[#2d3148] bg-[#FDF8F3] dark:bg-[#1c1f2e] p-5 shadow-[0px_2px_12px_rgba(107,20,40,0.04)]"
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-[#9CA3AF] mb-1">
        Experience
      </p>
      <h3 className="text-xl font-semibold text-[#1A1A1A] dark:text-[#e8e9f3] mb-4 leading-tight">
        {list.length === 1
          ? '1 role shared'
          : `${list.length} roles shared`}
      </h3>

      <ul className="list-none m-0 p-0">
        {visible.map((emp, i) => (
          <EmploymentTimelineItem
            key={emp?.id || `${emp?.companyName || 'emp'}-${i}`}
            emp={emp}
            locationLabel={formatLocation(emp)}
            incomeLabel={formatIncome(emp)}
            incomeCaption={incomeCaption}
            isLast={i === visible.length - 1 && !(hiddenCount > 0 && !expanded)}
          />
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-3 mt-1">
        {hiddenCount > 0 && !expanded ? (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] rounded-sm"
          >
            {`Show ${hiddenCount} more`}
          </button>
        ) : null}
        {expanded && hiddenCount > 0 ? (
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="text-sm font-semibold text-[#6B5344] dark:text-[#9CA3AF] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] rounded-sm"
          >
            Show less
          </button>
        ) : null}
        {onJumpToCareer ? (
          <button
            type="button"
            onClick={onJumpToCareer}
            className="text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] rounded-sm"
          >
            See full career
          </button>
        ) : null}
      </div>
    </section>
  );
}
