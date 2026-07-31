import { ProfileTrustCallout } from './ProfileTrustCallout';
import { TRUST_INCOME_PLAIN, incomeRowCaption } from './profileTrustCopy';
import { formatFullLocation, formatMoney } from '../../config/constants';
import { isRemoteWorkType } from '../components/RemoteWorkResidenceFields';

function cleanText(value) {
  if (!value) return null;
  return String(value).trim() || null;
}

function resolveEducationOption(value, otherValue) {
  const normalized = cleanText(value);
  return normalized === 'Other' ? cleanText(otherValue) : normalized;
}

function SectionHeading({ children }) {
  return (
    <h4 className="text-base font-semibold text-[#374151] dark:text-muted-foreground tracking-wide mb-3">
      {children}
    </h4>
  );
}

function InfoRow({ label, value }) {
  if (!value) return null;
  return (
    <div>
      <p className="text-sm text-[#374151] dark:text-muted-foreground mb-1">{label}</p>
      <p className="text-base font-medium text-[#111827] dark:text-foreground leading-snug">{value}</p>
    </div>
  );
}

/**
 * Career + education body for profile drawer / dossier.
 */
export function ProfileCareerEducationContent({ profile }) {
  if (!profile) return null;

  return (
    <div className="flex flex-col gap-5">
      <ProfileTrustCallout variant="info">
        {TRUST_INCOME_PLAIN}
      </ProfileTrustCallout>

      <div className="grid grid-cols-2 gap-x-5 gap-y-4">
        <InfoRow label="Employment Status" value={cleanText(profile.employmentStatus)} />
        <InfoRow label="Employer Type" value={cleanText(profile.employerType)} />
        <div>
          <InfoRow label="Annual Income" value={formatMoney(profile.annualIncome, profile.annualIncomeCurrency)} />
          {formatMoney(profile.annualIncome, profile.annualIncomeCurrency) ? (
            <p className="text-[11px] text-[#9CA3AF] mt-1">{incomeRowCaption()}</p>
          ) : null}
        </div>
        <div>
          <InfoRow
            label="Work Location"
            value={formatFullLocation({
              city: profile.workCity,
              cityOther: profile.workCityOther,
              state: profile.workState,
              stateOther: profile.workStateOther,
              country: profile.workCountry,
              countryOther: profile.workCountryOther,
            })}
          />
          {(() => {
            if (!isRemoteWorkType(profile.workType)) return null;
            const liveLoc = formatFullLocation({
              city: profile.currentCity,
              cityOther: profile.currentCityOther,
              state: profile.currentState,
              stateOther: profile.currentStateOther,
              country: profile.currentCountry,
              countryOther: profile.currentCountryOther,
            });
            const workLoc = formatFullLocation({
              city: profile.workCity,
              cityOther: profile.workCityOther,
              state: profile.workState,
              stateOther: profile.workStateOther,
              country: profile.workCountry,
              countryOther: profile.workCountryOther,
            });
            if (liveLoc && workLoc && liveLoc !== workLoc) {
              return <p className="text-[11px] text-[#9CA3AF] mt-1">Remote — lives in {liveLoc}</p>;
            }
            if (workLoc) {
              return <p className="text-[11px] text-[#9CA3AF] mt-1">Works remotely from here</p>;
            }
            return null;
          })()}
        </div>
        <InfoRow label="Work Type" value={cleanText(profile.workType)} />
        <InfoRow
          label="Weekly Off"
          value={
            Array.isArray(profile.leaveDaysCustom) && profile.leaveDaysCustom.length > 0
              ? profile.leaveDaysCustom.join(', ')
              : cleanText(profile.leaveDays)
          }
        />
      </div>

      {Array.isArray(profile.employments) && profile.employments.length > 0 ? (
        <div>
          <SectionHeading>Employment History</SectionHeading>
          <div className="flex flex-col gap-3">
            {profile.employments.map((emp, i) => (
              <div
                key={i}
                className="p-3 bg-[#F7EFE6] dark:bg-muted rounded-xl border border-[#E8DDD4] dark:border-border"
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="min-w-0">
                    <p className="text-base font-semibold text-foreground">
                      {cleanText(emp.designation) || 'Employee'}
                    </p>
                    <p className="text-sm text-muted-foreground flex items-center gap-2 min-w-0">
                      {cleanText(emp.companyLogoUrl) && !/logo\.dev/i.test(String(emp.companyLogoUrl)) ? (
                        <img
                          src={emp.companyLogoUrl}
                          alt=""
                          width={20}
                          height={20}
                          className="h-5 w-5 flex-shrink-0 rounded object-contain bg-white border border-[#E8DDD4] dark:border-border"
                        />
                      ) : null}
                      <span className="min-w-0">
                        {[
                          cleanText(emp.companyName),
                          formatFullLocation({
                            city: emp.workCity,
                            cityOther: emp.workCityOther,
                            state: emp.workState,
                            stateOther: emp.workStateOther,
                            country: emp.workCountry,
                            countryOther: emp.workCountryOther,
                          }),
                        ]
                          .filter(Boolean)
                          .join(', ') || 'Company not specified'}
                      </span>
                    </p>
                    {cleanText(emp.employerType) ? (
                      <p className="text-sm text-[#9CA3AF]">{emp.employerType}</p>
                    ) : null}
                  </div>
                  {cleanText(emp.annualIncome) ? (
                    <span
                      className="flex-shrink-0 text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] px-2.5 py-1 rounded-full"
                      title={incomeRowCaption()}
                    >
                      {formatMoney(emp.annualIncome, emp.annualIncomeCurrency)}
                    </span>
                  ) : null}
                </div>
                {emp.isCurrent ? (
                  <p className="text-sm text-[#10B981] font-medium">Current Job</p>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {Array.isArray(profile.businesses) && profile.businesses.length > 0 ? (
        <div>
          <SectionHeading>Business</SectionHeading>
          <div className="flex flex-col gap-3">
            {profile.businesses.map((biz, i) => (
              <div
                key={i}
                className="p-3 bg-[#F7EFE6] dark:bg-muted rounded-xl border border-[#E8DDD4] dark:border-border"
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div>
                    <p className="text-base font-semibold text-foreground">
                      {cleanText(biz.businessName) || 'Business'}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {(cleanText(biz.businessType) === 'Other'
                        ? cleanText(biz.businessTypeOther)
                        : cleanText(biz.businessType))
                        || cleanText(biz.businessNature)
                        || 'Type not specified'}
                    </p>
                  </div>
                  {cleanText(biz.annualTurnover) ? (
                    <span
                      className="flex-shrink-0 text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] px-2.5 py-1 rounded-full"
                      title={incomeRowCaption()}
                    >
                      {formatMoney(biz.annualTurnover, biz.annualTurnoverCurrency)}
                    </span>
                  ) : null}
                </div>
                {biz.isCurrent ? (
                  <p className="text-sm text-[#10B981] font-medium">Current Business</p>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {Array.isArray(profile.incomeSources) && profile.incomeSources.length > 0 ? (
        <div>
          <SectionHeading>Income Sources</SectionHeading>
          <div className="flex flex-col gap-2">
            {profile.incomeSources.map((src, i) => (
              <div
                key={i}
                className="flex items-center justify-between p-3 bg-[#F7EFE6] dark:bg-muted rounded-xl border border-[#E8DDD4] dark:border-border"
              >
                <p className="text-base font-medium text-foreground">
                  {src.source === 'Other'
                    ? (cleanText(src.sourceOther) || 'Other')
                    : cleanText(src.source) || 'Income Source'}
                </p>
                {cleanText(src.amount) ? (
                  <span
                    className="text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] px-2.5 py-1 rounded-full"
                    title={incomeRowCaption()}
                  >
                    {formatMoney(src.amount, src.amountCurrency)}
                  </span>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {Array.isArray(profile.educations) && profile.educations.length > 0 ? (
        <div>
          <SectionHeading>Education History</SectionHeading>
          <div className="flex flex-col gap-3">
            {profile.educations.map((edu, i) => (
              <div
                key={i}
                className="p-3 bg-[#F7EFE6] dark:bg-muted rounded-xl border border-[#E8DDD4] dark:border-border"
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div>
                    <p className="text-base font-semibold text-foreground">
                      {[
                        resolveEducationOption(edu.degreeType, edu.degreeTypeOther),
                        cleanText(edu.fieldOfStudy),
                      ]
                        .filter(Boolean)
                        .join(' - ')
                        || resolveEducationOption(edu.level, edu.levelOther)
                        || 'Education'}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {[
                        cleanText(edu.collegeName),
                        formatFullLocation({
                          city: edu.collegeCity,
                          cityOther: edu.collegeCityOther,
                          state: edu.collegeState,
                          stateOther: edu.collegeStateOther,
                          country: edu.collegeCountry,
                          countryOther: edu.collegeCountryOther,
                        }),
                      ]
                        .filter(Boolean)
                        .join(', ')
                        || cleanText(edu.universityName)
                        || 'Institute not specified'}
                    </p>
                    {cleanText(edu.universityName) ? (
                      <p className="text-sm text-[#9CA3AF]">{edu.universityName}</p>
                    ) : null}
                  </div>
                  {resolveEducationOption(edu.level, edu.levelOther) ? (
                    <span className="flex-shrink-0 text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] px-2.5 py-1 rounded-full">
                      {resolveEducationOption(edu.level, edu.levelOther)}
                    </span>
                  ) : null}
                </div>
                {cleanText(edu.passingYear) ? (
                  <p className="text-sm text-muted-foreground">
                    Passing year:{' '}
                    <span className="font-medium text-foreground">{edu.passingYear}</span>
                  </p>
                ) : null}
                {cleanText(edu.cgpa) ? (
                  <p className="text-sm text-muted-foreground">
                    CGPA / Score:{' '}
                    <span className="font-medium text-foreground">{edu.cgpa}</span>
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
