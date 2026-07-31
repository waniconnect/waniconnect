import { GraduationCap, Briefcase, Plus, Trash2 } from 'lucide-react';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../../components/ui/select';
import { LocationSelect } from '../../components/LocationSelect';
import { IncomeInput } from '../../components/IncomeInput';
import {
  isRemoteWorkType,
  WorkLocationWithSameResidence,
} from '../../components/RemoteWorkResidenceFields';
import {
  BASIC_EDUCATION_LEVEL_OPTIONS,
  EDUCATION_LEVEL_OPTIONS,
  DEGREE_TYPE_OPTIONS,
  MAX_EDUCATIONS,
  SCHOOL_STREAM_OPTIONS,
  degreesForLevel,
  isSchoolLevel,
  passingYearOptions,
  EMPLOYMENT_STATUS_OPTIONS,
  WORK_TYPE_OPTIONS,
  WEEKLY_OFF_OPTIONS,
  WEEKDAY_OPTIONS,
  EMPLOYER_TYPE_OPTIONS,
  BUSINESS_TYPE_OPTIONS,
  EMPLOYEE_COUNT_OPTIONS,
  EXPECTED_COMPLETION_YEAR_OPTIONS,
  NOT_WORKING_REASON_OPTIONS,
} from '../../../config/constants';
import { SignupSectionCard } from './SignupSectionCard';

const inputCls = 'w-full py-3 px-4 rounded-xl border border-[#E5E7EB] text-sm text-[#1A1A1A] placeholder:text-[#9CA3AF] bg-white focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/10 transition-all';

function Label({ children }) {
  return <label className="block text-xs font-semibold text-[#374151] mb-1.5">{children}</label>;
}

function ButtonGroup({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(value === opt ? '' : opt)}
          aria-pressed={value === opt}
          className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-all border ${
            value === opt
              ? 'bg-[#6B1428] border-[#6B1428] text-white shadow-sm'
              : 'bg-white border-[#E5E7EB] text-[#6B7280] hover:border-[#6B1428] hover:text-[#6B1428]'
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

export function SignupStep4({
  f, set,
  educations, setEdu, addEducation, removeEducation,
  employments, setEmp, addEmployment, removeEmployment,
  businesses, setBiz, addBusiness, removeBusiness,
  incomeSources, setIncomeSrc, addIncomeSource, removeIncomeSource,
}) {
  const completedEducations = educations.filter((education) => education.level).length;
  const employmentComplete = Boolean(f.employmentStatus);
  const incomeComplete = incomeSources.some((source) => source.source);

  return (
    <div className="space-y-3">

      {/* ── Education ── */}
      <SignupSectionCard
        icon={GraduationCap}
        title="Education"
        description="Add qualifications from school through your highest degree"
        summary={completedEducations ? `${completedEducations} qualification${completedEducations === 1 ? '' : 's'} added` : undefined}
        complete={completedEducations > 0}
        defaultOpen
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#F5F3FF] flex items-center justify-center flex-shrink-0">
              <GraduationCap className="w-3.5 h-3.5 text-[#6C5CE7]" />
            </div>
            <span className="text-sm font-bold text-[#1A1A1A]">Education</span>
          </div>
          <button
            type="button"
            disabled={educations.length >= MAX_EDUCATIONS}
            onClick={addEducation}
            className="flex items-center gap-1.5 text-xs font-semibold text-[#6C5CE7] bg-[#F5F3FF] border border-[#EDE9FE] hover:bg-[#EDE9FE] px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" /> Add More
          </button>
        </div>

        <div className="space-y-4">
          {educations.map((edu, idx) => (
            <div key={edu._uiKey || edu._key || idx} className="relative border border-[#E5E7EB] rounded-xl p-4 bg-white">
              {educations.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeEducation(idx)}
                  className="absolute top-3 right-3 w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"
                  title="Remove"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              {educations.length > 1 && (
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF] mb-3">
                  {edu.level || `Education ${idx + 1}`}
                </p>
              )}
              <div className="space-y-3">
                {/* Row 1: Degree Level */}
                <div>
                  <Label>Qualification Level</Label>
                  <Select value={edu.level} onValueChange={(v) => setEdu(idx, 'level', v)}>
                    <SelectTrigger><SelectValue placeholder="Select level" /></SelectTrigger>
                    <SelectContent>
                      {EDUCATION_LEVEL_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  {edu.level === 'Other' && (
                    <input
                      type="text"
                      value={edu.levelOther}
                      onChange={(e) => setEdu(idx, 'levelOther', e.target.value)}
                      placeholder="Enter your qualification"
                      className={`${inputCls} mt-2`}
                    />
                  )}
                </div>

                {/* Row 2: Degree Type + Specialisation — only for bachelor level and above */}
                {edu.level && isSchoolLevel(edu.level) && (
                  <div>
                    <Label>Stream</Label>
                    <Select value={edu.fieldOfStudy} onValueChange={(v) => setEdu(idx, 'fieldOfStudy', v)}>
                      <SelectTrigger><SelectValue placeholder="Science / Commerce / Arts" /></SelectTrigger>
                      <SelectContent>
                        {SCHOOL_STREAM_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                {edu.level && !BASIC_EDUCATION_LEVEL_OPTIONS.includes(edu.level) && (
                  <div className="grid grid-cols-2 max-lg:grid-cols-1 gap-3">
                    <div>
                      <Label>Degree Name</Label>
                      <Select value={edu.degreeType} onValueChange={(v) => setEdu(idx, 'degreeType', v)}>
                        <SelectTrigger><SelectValue placeholder="e.g. B.E./B.Tech" /></SelectTrigger>
                        <SelectContent>
                          {(degreesForLevel(edu.level).map((d) => d.value).length
                            ? degreesForLevel(edu.level).map((d) => d.value)
                            : DEGREE_TYPE_OPTIONS
                          ).map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      {edu.degreeType === 'Other' && (
                        <input
                          type="text"
                          value={edu.degreeTypeOther}
                          onChange={(e) => setEdu(idx, 'degreeTypeOther', e.target.value)}
                          placeholder="Enter your degree name"
                          className={`${inputCls} mt-2`}
                        />
                      )}
                    </div>
                    <div>
                      <Label>Field / Specialisation</Label>
                      <input
                        type="text"
                        value={edu.fieldOfStudy}
                        onChange={(e) => setEdu(idx, 'fieldOfStudy', e.target.value)}
                        placeholder="e.g. Computer Science"
                        className={inputCls}
                      />
                    </div>
                  </div>
                )}

                <div>
                  <Label>Passing year</Label>
                  <Select value={edu.passingYear || ''} onValueChange={(v) => setEdu(idx, 'passingYear', v)}>
                    <SelectTrigger><SelectValue placeholder="Select year" /></SelectTrigger>
                    <SelectContent>
                      {passingYearOptions().map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                {/* Row 3: College + University */}
                <div className="grid grid-cols-2 max-lg:grid-cols-1 gap-3">
                  <div>
                    <Label>College / Institute Name</Label>
                    <input
                      type="text"
                      value={edu.collegeName}
                      onChange={(e) => setEdu(idx, 'collegeName', e.target.value)}
                      placeholder="e.g. COEP, NIT Srinagar"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <Label>University / Board</Label>
                    <input
                      type="text"
                      value={edu.universityName}
                      onChange={(e) => setEdu(idx, 'universityName', e.target.value)}
                      placeholder="e.g. Pune University"
                      className={inputCls}
                    />
                  </div>
                </div>

                {/* Row 4: College location + CGPA */}
                <div className="grid grid-cols-2 max-lg:grid-cols-1 gap-3">
                  <div className="col-span-2">
                    <Label>College Location</Label>
                    <LocationSelect
                      prefix="college"
                      values={edu}
                      onChange={(field, value) => setEdu(idx, field, value)}
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <Label>Percentage <span className="text-[#9CA3AF] font-normal">(Optional)</span></Label>
                    <input
                      type="text"
                      value={edu.cgpa}
                      onChange={(e) => setEdu(idx, 'cgpa', e.target.value)}
                      placeholder="e.g. 8.4 CGPA or 82%"
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </SignupSectionCard>

      {/* ── Employment ── */}
      <SignupSectionCard
        icon={Briefcase}
        title="Employment"
        description="Choose a status to see only the questions relevant to you"
        summary={employmentComplete ? f.employmentStatus : undefined}
        complete={employmentComplete}
        defaultOpen={completedEducations > 0}
      >

        <div className="mb-5">
          <Label>Employment Status</Label>
          <ButtonGroup
            options={EMPLOYMENT_STATUS_OPTIONS}
            value={f.employmentStatus}
            onChange={(v) => set('employmentStatus', v)}
          />
        </div>

        {(f.employmentStatus === 'Employed' || f.employmentStatus === 'Business Owner' || f.employmentStatus === 'Self-Employed') && (
          <div className="grid grid-cols-1 sm:grid-cols-2 max-lg:grid-cols-1 gap-4 mb-5">
            <div>
              <Label>Work Type</Label>
              <ButtonGroup
                options={WORK_TYPE_OPTIONS}
                value={f.workType}
                onChange={(v) => set('workType', v)}
              />
            </div>
            <div>
              <Label>Weekly Off Days</Label>
              <div className="flex flex-wrap gap-2 mt-1">
                {WEEKLY_OFF_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => { set('leaveDays', f.leaveDays === opt ? '' : opt); set('leaveDaysCustom', []); }}
                    className={`px-3.5 py-2 rounded-xl text-sm font-medium border transition-all ${f.leaveDays === opt ? 'bg-[#6C5CE7] border-[#6C5CE7] text-white' : 'bg-white border-[#E5E7EB] text-[#6B7280] hover:border-[#6C5CE7] hover:text-[#6C5CE7]'}`}
                  >
                    {opt}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => { set('leaveDays', f.leaveDays === 'Custom' ? '' : 'Custom'); if (f.leaveDays === 'Custom') set('leaveDaysCustom', []); }}
                  className={`px-3.5 py-2 rounded-xl text-sm font-medium border transition-all ${f.leaveDays === 'Custom' ? 'bg-[#6C5CE7] border-[#6C5CE7] text-white' : 'bg-white border-dashed border-[#9CA3AF] text-[#6B7280] hover:border-[#6C5CE7] hover:text-[#6C5CE7]'}`}
                >
                  Choose Specific Days
                </button>
              </div>
              {f.leaveDays === 'Custom' && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {WEEKDAY_OPTIONS.map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => {
                        const selectedDays = Array.isArray(f.leaveDaysCustom) ? f.leaveDaysCustom : [];
                        set('leaveDaysCustom', selectedDays.includes(day) ? selectedDays.filter((d) => d !== day) : [...selectedDays, day]);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${(Array.isArray(f.leaveDaysCustom) ? f.leaveDaysCustom : []).includes(day) ? 'bg-[#6C5CE7] border-[#6C5CE7] text-white' : 'bg-white border-[#E5E7EB] text-[#6B7280] hover:border-[#6C5CE7] hover:text-[#6C5CE7]'}`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Employed ── */}
        {f.employmentStatus === 'Employed' && (
          <div className="space-y-3">
            {employments.map((emp, idx) => (
              <div key={emp._uiKey || emp._key || idx} className="relative border border-[#E5E7EB] rounded-xl p-4 bg-white">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-md ${
                      emp.isCurrent ? 'bg-[#DCFCE7] text-[#16A34A]' : 'bg-[#F3F4F6] text-[#9CA3AF]'
                    }`}>
                      {emp.isCurrent ? 'Current' : `Previous ${idx}`}
                    </span>
                  </div>
                  {employments.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeEmployment(idx)}
                      className="w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"
                      title="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 max-lg:grid-cols-1 gap-3">
                  <div>
                    <Label>Job Title / Designation</Label>
                    <input type="text" value={emp.designation} onChange={(e) => setEmp(idx, 'designation', e.target.value)} placeholder="e.g. Software Engineer" className={inputCls} />
                  </div>
                  <div>
                    <Label>Employer Type</Label>
                    <Select value={emp.employerType} onValueChange={(v) => setEmp(idx, 'employerType', v)}>
                      <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                      <SelectContent>
                        {EMPLOYER_TYPE_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Company Name</Label>
                    <input type="text" value={emp.companyName} onChange={(e) => setEmp(idx, 'companyName', e.target.value)} placeholder="e.g. Amazon" className={inputCls} />
                  </div>
                  <div>
                    <Label>Company Address</Label>
                    <input type="text" value={emp.companyAddress} onChange={(e) => setEmp(idx, 'companyAddress', e.target.value)} placeholder="e.g. Phase 1, Electronic City, Bangalore" className={inputCls} />
                  </div>
                  <IncomeInput
                    label={emp.isCurrent ? 'Annual Income' : 'Salary / Income (then)'}
                    amount={emp.annualIncome}
                    currency={emp.annualIncomeCurrency || 'INR'}
                    onAmountChange={(v) => setEmp(idx, 'annualIncome', v)}
                    onCurrencyChange={(v) => setEmp(idx, 'annualIncomeCurrency', v)}
                  />
                  <div className="col-span-2">
                    {emp.isCurrent !== false ? (
                      <WorkLocationWithSameResidence
                        workType={f.workType}
                        workSource={emp}
                        workPrefix="work"
                        currentSource={f}
                        onWorkChange={(field, value) => setEmp(idx, field, value)}
                        onCurrentChange={(field, value) => set(field, value)}
                      />
                    ) : (
                      <>
                        <Label>Work Location</Label>
                        <LocationSelect
                          prefix="work"
                          values={emp}
                          onChange={(field, value) => setEmp(idx, field, value)}
                        />
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={addEmployment}
              className="w-full flex items-center justify-center gap-2 text-xs font-semibold text-[#6C5CE7] bg-[#F5F3FF] border border-dashed border-[#C4B5FD] hover:bg-[#EDE9FE] py-2.5 rounded-xl transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add Previous Organisation
            </button>
          </div>
        )}

        {/* ── Business Owner ── */}
        {f.employmentStatus === 'Business Owner' && (
          <div className="space-y-3">
            {businesses.map((biz, idx) => (
              <div key={biz._uiKey || biz._key || idx} className="relative border border-[#E5E7EB] rounded-xl p-4 bg-white">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-md ${
                      biz.isCurrent ? 'bg-[#DCFCE7] text-[#16A34A]' : 'bg-[#F3F4F6] text-[#9CA3AF]'
                    }`}>
                      {biz.isCurrent ? 'Current' : `Previous ${idx}`}
                    </span>
                  </div>
                  {businesses.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeBusiness(idx)}
                      className="w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"
                      title="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 max-lg:grid-cols-1 gap-3">
                  <div>
                    <Label>Business Name</Label>
                    <input type="text" value={biz.businessName} onChange={(e) => setBiz(idx, 'businessName', e.target.value)} placeholder="e.g. Pooja Enterprises" className={inputCls} />
                  </div>
                  <div>
                    <Label>Business Address</Label>
                    <input type="text" value={biz.businessAddress} onChange={(e) => setBiz(idx, 'businessAddress', e.target.value)} placeholder="e.g. Cuff Parade, Mumbai" className={inputCls} />
                  </div>
                  <div>
                    <Label>Business Type</Label>
                    <Select value={biz.businessType} onValueChange={(v) => {
                      setBiz(idx, 'businessType', v);
                      if (v !== 'Other') setBiz(idx, 'businessTypeOther', '');
                    }}>
                      <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                      <SelectContent>
                        {BUSINESS_TYPE_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    {biz.businessType === 'Other' && (
                      <input
                        type="text"
                        value={biz.businessTypeOther || ''}
                        onChange={(event) => setBiz(idx, 'businessTypeOther', event.target.value)}
                        placeholder="Please specify business type"
                        className={`${inputCls} mt-2`}
                      />
                    )}
                  </div>
                  <div>
                    <Label>Nature of Business</Label>
                    <input type="text" value={biz.businessNature} onChange={(e) => setBiz(idx, 'businessNature', e.target.value)} placeholder="Enter brief description" className={inputCls} />
                  </div>
                  <IncomeInput
                    label={biz.isCurrent ? 'Annual Turnover' : 'Turnover (then)'}
                    amount={biz.annualTurnover}
                    currency={biz.annualTurnoverCurrency || 'INR'}
                    onAmountChange={(v) => setBiz(idx, 'annualTurnover', v)}
                    onCurrencyChange={(v) => setBiz(idx, 'annualTurnoverCurrency', v)}
                    placeholder="e.g. 5000000"
                  />
                  <div>
                    <Label>Team Size (Employees)</Label>
                    <Select value={biz.employeeCount} onValueChange={(v) => setBiz(idx, 'employeeCount', v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {EMPLOYEE_COUNT_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={addBusiness}
              className="w-full flex items-center justify-center gap-2 text-xs font-semibold text-[#6C5CE7] bg-[#F5F3FF] border border-dashed border-[#C4B5FD] hover:bg-[#EDE9FE] py-2.5 rounded-xl transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add Previous Business
            </button>
            <div className="rounded-xl border border-[#E5E7EB] p-4 bg-white">
              <WorkLocationWithSameResidence
                workType={f.workType}
                workSource={f}
                workPrefix="work"
                currentSource={f}
                onWorkChange={(field, value) => set(field, value)}
                onCurrentChange={(field, value) => set(field, value)}
                label={isRemoteWorkType(f.workType) ? 'Works from (city)' : 'Business / Work Location'}
                remoteHint="City you operate from when remote — not only the registered office."
              />
            </div>
          </div>
        )}

        {/* ── Self-Employed ── */}
        {f.employmentStatus === 'Self-Employed' && (
          <div className="grid grid-cols-2 max-lg:grid-cols-1 gap-4">
            <div className="col-span-2">
              <Label>Profession / What do you do?</Label>
              <input type="text" value={f.occupation} onChange={(e) => set('occupation', e.target.value)} placeholder="e.g. Freelance Designer, Consultant, Doctor" className={inputCls} />
            </div>
            <IncomeInput
              label="Annual Income"
              amount={f.annualIncome}
              currency={f.annualIncomeCurrency || 'INR'}
              onAmountChange={(v) => set('annualIncome', v)}
              onCurrencyChange={(v) => set('annualIncomeCurrency', v)}
              placeholder="e.g. 600000"
            />
            <div className="col-span-2">
              <WorkLocationWithSameResidence
                workType={f.workType}
                workSource={f}
                workPrefix="work"
                currentSource={f}
                onWorkChange={(field, value) => set(field, value)}
                onCurrentChange={(field, value) => set(field, value)}
                remoteHint="Your city while remote — not a client HQ abroad."
              />
            </div>
          </div>
        )}

        {/* ── Student ── */}
        {f.employmentStatus === 'Student' && (
          <div className="grid grid-cols-2 max-lg:grid-cols-1 gap-4">
            <div className="col-span-2">
              <Label>Course / Programme Currently Pursuing</Label>
              <input type="text" value={f.studentCourse} onChange={(e) => set('studentCourse', e.target.value)} placeholder="e.g. B.Tech Computer Science" className={inputCls} />
            </div>
            <div>
              <Label>Expected Completion Year</Label>
              <Select value={f.expectedYear} onValueChange={(v) => set('expectedYear', v)}>
                <SelectTrigger><SelectValue placeholder="Select year" /></SelectTrigger>
                <SelectContent>
                  {EXPECTED_COMPLETION_YEAR_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <Label>Current residence</Label>
              <LocationSelect
                prefix="current"
                values={f}
                onChange={(field, value) => set(field, value)}
                placeholder="Where you live / study from"
              />
            </div>
          </div>
        )}

        {/* ── Not Working ── */}
        {f.employmentStatus === 'Not Working' && (
          <div className="grid grid-cols-2 max-lg:grid-cols-1 gap-4">
            <div>
              <Label>Reason</Label>
              <Select value={f.notWorkingReason} onValueChange={(v) => set('notWorkingReason', v)}>
                <SelectTrigger><SelectValue placeholder="Select reason" /></SelectTrigger>
                <SelectContent>
                  {NOT_WORKING_REASON_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <Label>Current residence</Label>
              <LocationSelect
                prefix="current"
                values={f}
                onChange={(field, value) => set(field, value)}
                placeholder="Where you live"
              />
            </div>
          </div>
        )}

        {f.employmentStatus === '' && (
          <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8F9FB] py-6 text-center">
            <p className="text-sm text-[#9CA3AF]">Select your employment status above to continue</p>
          </div>
        )}
      </SignupSectionCard>

      {/* ── Additional Income Sources ── */}
      {f.employmentStatus !== '' && (
          <SignupSectionCard
            icon={Briefcase}
            title="Additional income sources"
            description="Optional income such as rent, investments, freelance or pension"
            summary={incomeComplete ? `${incomeSources.filter((source) => source.source).length} source${incomeSources.filter((source) => source.source).length === 1 ? '' : 's'} added` : undefined}
            complete={incomeComplete}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-bold text-[#1A1A1A]">Additional Income Sources</p>
                <p className="text-xs text-[#9CA3AF] mt-0.5">Rent, investments, freelance, pension, etc.</p>
              </div>
              <button
                type="button"
                onClick={addIncomeSource}
                className="flex items-center gap-1.5 text-xs font-semibold text-[#6C5CE7] bg-[#F5F3FF] border border-[#EDE9FE] hover:bg-[#EDE9FE] px-3 py-1.5 rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Add Source
              </button>
            </div>

            {incomeSources.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8F9FB] py-5 text-center">
                <p className="text-xs text-[#9CA3AF]">No additional income sources added</p>
              </div>
            ) : (
              <div className="space-y-3">
                {incomeSources.map((src, idx) => (
                  <div key={src._uiKey || src._key || idx} className="flex gap-3 items-start border border-[#E5E7EB] rounded-xl p-3.5 bg-white">
                    <div className="flex-1 grid grid-cols-2 gap-3">
                      <div>
                        <Label>Source</Label>
                        <Select value={src.source} onValueChange={(v) => setIncomeSrc(idx, 'source', v)}>
                          <SelectTrigger><SelectValue placeholder="Select source" /></SelectTrigger>
                          <SelectContent>
                            {[
                              'Rental Income', 'Agricultural Land',
                              'Stock / Mutual Funds', 'Fixed Deposit / Savings',
                              'Freelance / Consulting', 'Part-time Job',
                              'Pension / Provident Fund', 'Family Business',
                              'Other',
                            ].map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        {src.source === 'Other' && (
                          <input
                            type="text"
                            value={src.sourceOther || ''}
                            onChange={(e) => setIncomeSrc(idx, 'sourceOther', e.target.value)}
                            placeholder="Describe source"
                            className={`${inputCls} mt-2`}
                          />
                        )}
                      </div>
                      <IncomeInput
                        label="Annual Amount"
                        amount={src.amount}
                        currency={src.amountCurrency || 'INR'}
                        onAmountChange={(v) => setIncomeSrc(idx, 'amount', v)}
                        onCurrencyChange={(v) => setIncomeSrc(idx, 'amountCurrency', v)}
                        placeholder="e.g. 120000"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeIncomeSource(idx)}
                      className="mt-6 w-7 h-7 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors flex-shrink-0"
                      title="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </SignupSectionCard>
      )}
    </div>
  );
}
