import { GraduationCap, Briefcase, Plus, Trash2 } from 'lucide-react';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../../components/ui/select';

const inputCls = 'w-full py-3 px-4 rounded-xl border border-[#E5E7EB] text-sm text-[#1A1A1A] placeholder:text-[#9CA3AF] bg-[#F8F9FB] focus:outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10 transition-all';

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
          className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-all border ${
            value === opt
              ? 'bg-[#6C5CE7] border-[#6C5CE7] text-white'
              : 'bg-white border-[#E5E7EB] text-[#6B7280] hover:border-[#6C5CE7] hover:text-[#6C5CE7]'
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
  return (
    <div className="space-y-6">

      {/* ── Education ── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#F5F3FF] flex items-center justify-center flex-shrink-0">
              <GraduationCap className="w-3.5 h-3.5 text-[#6C5CE7]" />
            </div>
            <span className="text-sm font-bold text-[#1A1A1A]">Education</span>
          </div>
          <button
            type="button"
            onClick={addEducation}
            className="flex items-center gap-1.5 text-xs font-semibold text-[#6C5CE7] bg-[#F5F3FF] border border-[#EDE9FE] hover:bg-[#EDE9FE] px-3 py-1.5 rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add More
          </button>
        </div>

        <div className="space-y-4">
          {educations.map((edu, idx) => (
            <div key={idx} className="relative border border-[#E5E7EB] rounded-xl p-4 bg-[#FAFAFA]">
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
                  Education {idx + 1}
                </p>
              )}
              <div className="space-y-3">
                {/* Row 1: Degree Level */}
                <div>
                  <Label>Qualification Level</Label>
                  <Select value={edu.level} onValueChange={(v) => setEdu(idx, 'level', v)}>
                    <SelectTrigger><SelectValue placeholder="Select level" /></SelectTrigger>
                    <SelectContent>
                      {[
                        '10th (SSC)', '12th (HSC)', 'Diploma',
                        "Bachelor's (Pursuing)", "Bachelor's (Completed)",
                        "Master's (Pursuing)", "Master's (Completed)",
                        'PhD (Pursuing)', 'PhD (Completed)',
                        'Professional (CA / CS / MBBS / LLB / B.Ed)', 'Other',
                      ].map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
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
                {edu.level && !['10th (SSC)', '12th (HSC)', 'Diploma'].includes(edu.level) && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Degree Name</Label>
                      <Select value={edu.degreeType} onValueChange={(v) => setEdu(idx, 'degreeType', v)}>
                        <SelectTrigger><SelectValue placeholder="e.g. B.E., B.Tech" /></SelectTrigger>
                        <SelectContent>
                          {[
                            'B.E.', 'B.Tech', 'B.Sc', 'B.Com', 'B.A.', 'BBA', 'BCA',
                            'M.E.', 'M.Tech', 'M.Sc', 'M.Com', 'M.A.', 'MBA', 'MCA',
                            'MBBS', 'BDS', 'MD', 'MS (Medical)',
                            'LLB', 'LLM',
                            'CA', 'CS', 'CMA',
                            'B.Ed', 'M.Ed',
                            'PhD', 'Other',
                          ].map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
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

                {/* Row 3: College + University */}
                <div className="grid grid-cols-2 gap-3">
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

                {/* Row 4: City + CGPA */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>City of College</Label>
                    <input
                      type="text"
                      value={edu.collegeCity}
                      onChange={(e) => setEdu(idx, 'collegeCity', e.target.value)}
                      placeholder="e.g. Pune"
                      className={inputCls}
                    />
                  </div>
                  <div>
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
      </div>

      <div className="h-px bg-[#F3F4F6]" />

      {/* ── Employment ── */}
      <div>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-7 h-7 rounded-lg bg-[#F5F3FF] flex items-center justify-center flex-shrink-0">
            <Briefcase className="w-3.5 h-3.5 text-[#6C5CE7]" />
          </div>
          <span className="text-sm font-bold text-[#1A1A1A]">Employment</span>
        </div>

        <div className="mb-5">
          <Label>Employment Status</Label>
          <ButtonGroup
            options={['Employed', 'Business Owner', 'Self-Employed', 'Student', 'Not Working']}
            value={f.employmentStatus}
            onChange={(v) => set('employmentStatus', v)}
          />
        </div>

        {(f.employmentStatus === 'Employed' || f.employmentStatus === 'Business Owner' || f.employmentStatus === 'Self-Employed') && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
            <div>
              <Label>Work Type</Label>
              <ButtonGroup
                options={['Work from Office', 'Hybrid', 'Work from Home / Remote']}
                value={f.workType}
                onChange={(v) => set('workType', v)}
              />
            </div>
            <div>
              <Label>Weekly Off Days</Label>
              <div className="flex flex-wrap gap-2 mt-1">
                {['Rotating / Variable', 'No Fixed Off'].map((opt) => (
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
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => set('leaveDaysCustom', f.leaveDaysCustom.includes(day) ? f.leaveDaysCustom.filter((d) => d !== day) : [...f.leaveDaysCustom, day])}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${f.leaveDaysCustom.includes(day) ? 'bg-[#6C5CE7] border-[#6C5CE7] text-white' : 'bg-white border-[#E5E7EB] text-[#6B7280] hover:border-[#6C5CE7] hover:text-[#6C5CE7]'}`}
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
              <div key={idx} className="relative border border-[#E5E7EB] rounded-xl p-4 bg-[#FAFAFA]">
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
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Job Title / Designation</Label>
                    <input type="text" value={emp.designation} onChange={(e) => setEmp(idx, 'designation', e.target.value)} placeholder="e.g. Software Engineer" className={inputCls} />
                  </div>
                  <div>
                    <Label>Employer Type</Label>
                    <Select value={emp.employerType} onValueChange={(v) => setEmp(idx, 'employerType', v)}>
                      <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                      <SelectContent>
                        {['Private Sector', 'Government / PSU', 'MNC', 'Defence / Paramilitary', 'NGO / Non-Profit'].map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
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
                  <div>
                    <Label>{emp.isCurrent ? 'Annual Income (₹)' : 'Salary / Income (₹, then)'}</Label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={emp.annualIncome}
                      onChange={(e) => setEmp(idx, 'annualIncome', e.target.value)}
                      placeholder="e.g. 800000"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <Label>Current/Work City <span className="text-[#9CA3AF] font-normal"></span></Label>
                    <input
                      type="text"
                      value={emp.workCity}
                      onChange={(e) => setEmp(idx, 'workCity', e.target.value)}
                      placeholder="e.g. Bangalore"
                      className={inputCls}
                    />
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
              <div key={idx} className="relative border border-[#E5E7EB] rounded-xl p-4 bg-[#FAFAFA]">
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
                <div className="grid grid-cols-2 gap-3">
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
                    <Select value={biz.businessType} onValueChange={(v) => setBiz(idx, 'businessType', v)}>
                      <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                      <SelectContent>
                        {['Trading / Retail', 'Manufacturing', 'Services', 'Technology / IT', 'Food & Restaurant', 'Real Estate', 'Healthcare', 'Education', 'Transport / Logistics', 'Other'].map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Nature of Business</Label>
                    <input type="text" value={biz.businessNature} onChange={(e) => setBiz(idx, 'businessNature', e.target.value)} placeholder="Enter brief description" className={inputCls} />
                  </div>
                  <div>
                    <Label>{biz.isCurrent ? 'Annual Turnover (₹)' : 'Turnover (₹, then)'}</Label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={biz.annualTurnover}
                      onChange={(e) => setBiz(idx, 'annualTurnover', e.target.value)}
                      placeholder="e.g. 5000000"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <Label>Team Size (Employees)</Label>
                    <Select value={biz.employeeCount} onValueChange={(v) => setBiz(idx, 'employeeCount', v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {['Just Me', '2 – 5', '6 – 20', '21 – 50', '51 – 200', '200+'].map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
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
          </div>
        )}

        {/* ── Self-Employed ── */}
        {f.employmentStatus === 'Self-Employed' && (
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label>Profession / What do you do?</Label>
              <input type="text" value={f.occupation} onChange={(e) => set('occupation', e.target.value)} placeholder="e.g. Freelance Designer, Consultant, Doctor" className={inputCls} />
            </div>
            <div>
              <Label>Annual Income (₹)</Label>
              <input
                type="text"
                inputMode="numeric"
                value={f.annualIncome}
                onChange={(e) => set('annualIncome', e.target.value)}
                placeholder="e.g. 600000"
                className={inputCls}
              />
            </div>
            <div>
              <Label>Current/Work City <span className="text-[#9CA3AF] font-normal"></span></Label>
              <input
                type="text"
                value={f.workCity || ''}
                onChange={(e) => set('workCity', e.target.value)}
                placeholder="e.g. Bangalore"
                className={inputCls}
              />
            </div>
          </div>
        )}

        {/* ── Student ── */}
        {f.employmentStatus === 'Student' && (
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label>Course / Programme Currently Pursuing</Label>
              <input type="text" value={f.studentCourse} onChange={(e) => set('studentCourse', e.target.value)} placeholder="e.g. B.Tech Computer Science" className={inputCls} />
            </div>
            <div>
              <Label>Expected Completion Year</Label>
              <Select value={f.expectedYear} onValueChange={(v) => set('expectedYear', v)}>
                <SelectTrigger><SelectValue placeholder="Select year" /></SelectTrigger>
                <SelectContent>
                  {['2025', '2026', '2027', '2028', '2029', '2030', '2031', '2032'].map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {/* ── Not Working ── */}
        {f.employmentStatus === 'Not Working' && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Reason</Label>
              <Select value={f.notWorkingReason} onValueChange={(v) => set('notWorkingReason', v)}>
                <SelectTrigger><SelectValue placeholder="Select reason" /></SelectTrigger>
                <SelectContent>
                  {['Homemaker', 'Looking for Work', 'Taking a Break', 'Health Reasons', 'Prefer Not to Say'].map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {f.employmentStatus === '' && (
          <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8F9FB] py-6 text-center">
            <p className="text-sm text-[#9CA3AF]">Select your employment status above to continue</p>
          </div>
        )}
      </div>

      {/* ── Additional Income Sources ── */}
      {f.employmentStatus !== '' && (
        <>
          <div className="h-px bg-[#F3F4F6]" />
          <div>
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
                  <div key={idx} className="flex gap-3 items-start border border-[#E5E7EB] rounded-xl p-3.5 bg-[#FAFAFA]">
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
                      <div>
                        <Label>Annual Amount (₹)</Label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={src.amount}
                          onChange={(e) => setIncomeSrc(idx, 'amount', e.target.value)}
                          placeholder="e.g. 120000"
                          className={inputCls}
                        />
                      </div>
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
          </div>
        </>
      )}
    </div>
  );
}
