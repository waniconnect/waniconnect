import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../components/ui/select';
import CompanyAutocomplete from '../components/CompanyAutocomplete';
import { ProfessionSearchList } from '../auth/signup/SignupEmploymentFlow';
import {
  SIGNUP_EMPLOYMENT_TYPE,
  SIGNUP_EMPLOYMENT_WORKING_TYPES,
  SIGNUP_EMPLOYMENT_NON_WORKING_TYPES,
  WORK_TYPE_OPTIONS,
  NOT_WORKING_REASON_OPTIONS,
  isWorkingEmploymentType,
  usesCompanyLogoSearch,
  occupationsForType,
  mapSignupEmploymentToProfile,
  mapProfileToSignupEmploymentType,
} from '../../config/constants';
import {
  packageValueToStoredIncome,
  storedIncomeToPackageValue,
} from '../../config/currencyOptions';
import { PackageIncomeField } from '../components/PackageIncomeField';
import { EMPTY_BUSINESS, EMPTY_EMPLOYMENT } from './profileFormMappers';
import { employmentSummary } from './editProfileHelpers';

const inputCls = 'w-full min-h-[48px] box-border py-2.5 px-0 sm:px-4 sm:rounded-2xl border-0 border-b sm:border border-[#D1D5DB] sm:border-[#E5E7EB] dark:border-border text-[15px] text-foreground placeholder:text-[#9CA3AF] dark:placeholder:text-muted-foreground bg-transparent sm:bg-[#F8F9FB] dark:sm:bg-muted focus:outline-none focus:border-[#6B1428] dark:focus:border-[#E8D5A3] sm:focus:ring-2 sm:focus:ring-[#6B1428]/10 transition-all';

function Label({ children }) {
  return <label className="block text-[15px] font-semibold text-[#374151] dark:text-muted-foreground mb-2">{children}</label>;
}

function FieldHint({ children }) {
  return <p className="text-xs text-[#9CA3AF] dark:text-muted-foreground mt-1.5 leading-relaxed">{children}</p>;
}

function CollapsibleFormSection({ title, summary, defaultOpen = false, done = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`rounded-2xl border ${open ? 'border-[#6B1428]/30 dark:border-[#E8D5A3]/30' : 'border-[#E5E7EB] dark:border-border'} bg-[#FAFAFA] dark:bg-card overflow-hidden`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left min-h-[48px]"
        aria-expanded={open}
      >
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground">{title}</p>
          {!open && summary ? (
            <p className="text-xs text-[#9CA3AF] dark:text-muted-foreground truncate mt-0.5">{summary}</p>
          ) : null}
        </div>
        {done && !open ? <span className="text-[11px] text-[#166534] dark:text-[#86EFAC] font-semibold">Done</span> : null}
        <ChevronDown className={`w-4 h-4 text-[#9CA3AF] flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open ? <div className="px-4 pb-4 border-t border-[#F3F4F6] dark:border-border">{children}</div> : null}
    </div>
  );
}

function SectorPill({ label, selected, onSelect }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`inline-flex items-center justify-center min-h-[40px] px-3.5 py-2 rounded-full border text-[13px] font-medium transition-colors ${
        selected
          ? 'bg-[#6B142814] dark:bg-[#E8D5A325] border-[#6B1428]/35 dark:border-[#E8D5A3]/40 text-[#4A0D1C] dark:text-[#E8D5A3]'
          : 'bg-card border-[#D1D5DB] dark:border-border text-[#6B7280] dark:text-muted-foreground hover:border-[#6B1428]/40'
      }`}
    >
      {label}
    </button>
  );
}

function PackageField({
  label,
  annualIncome,
  currency,
  onAnnualIncomeChange,
  onCurrencyChange,
}) {
  const code = currency || 'INR';
  const fromStore = storedIncomeToPackageValue(annualIncome, code);
  const [text, setText] = useState(fromStore);
  const focusedRef = useRef(false);

  useEffect(() => {
    if (focusedRef.current) return;
    setText(fromStore);
  }, [fromStore, code]);

  return (
    <div
      onFocus={() => { focusedRef.current = true; }}
      onBlur={(e) => {
        if (e.currentTarget.contains(e.relatedTarget)) return;
        focusedRef.current = false;
      }}
    >
      <PackageIncomeField
        label={label}
        currency={code}
        value={text}
        onCurrencyChange={(next) => {
          setText('');
          onCurrencyChange?.(next);
          onAnnualIncomeChange?.('', next);
        }}
        onValueChange={(nextValue) => {
          setText(nextValue);
          onAnnualIncomeChange?.(packageValueToStoredIncome(nextValue, code), code);
        }}
      />
    </div>
  );
}

function WorkTypeAndOffs({ f, set }) {
  return (
    <div className="space-y-4 mb-5">
      <div>
        <Label>Work Type</Label>
        <div className="flex flex-wrap gap-2">
          {WORK_TYPE_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => set('workType', f.workType === opt ? '' : opt)}
              className={`min-h-[36px] px-3 py-1.5 rounded-full text-[13px] font-medium border transition-colors ${
                f.workType === opt
                  ? 'bg-[#6B142814] dark:bg-[#E8D5A325] border-[#6B1428]/40 dark:border-[#E8D5A3]/40 text-[#4A0D1C] dark:text-[#E8D5A3]'
                  : 'bg-card border-[#D1D5DB] dark:border-border text-[#6B7280]'
              }`}
            >
              {opt === 'Work from Home / Remote' ? 'Remote' : opt === 'Work from Office' ? 'Office' : opt}
            </button>
          ))}
        </div>
      </div>
      <div>
        <Label>Weekly Off Days</Label>
        <div className="flex flex-wrap gap-2 mt-1">
          {['Rotating / Variable', 'No Fixed Off'].map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => {
                set('leaveDays', f.leaveDays === opt ? '' : opt);
                set('leaveDaysCustom', []);
              }}
              className={`min-h-[36px] px-3 py-1.5 rounded-full text-[13px] font-medium border transition-colors ${
                f.leaveDays === opt
                  ? 'bg-[#6B142814] dark:bg-[#E8D5A325] border-[#6B1428]/40 dark:border-[#E8D5A3]/40 text-[#4A0D1C] dark:text-[#E8D5A3]'
                  : 'bg-card border-[#D1D5DB] dark:border-border text-[#6B7280]'
              }`}
            >
              {opt === 'Rotating / Variable' ? 'Rotating' : opt}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              set('leaveDays', f.leaveDays === 'Custom' ? '' : 'Custom');
              if (f.leaveDays === 'Custom') set('leaveDaysCustom', []);
            }}
            className={`min-h-[36px] px-3 py-1.5 rounded-full text-[13px] font-medium border transition-colors ${
              f.leaveDays === 'Custom'
                ? 'bg-[#6B142814] dark:bg-[#E8D5A325] border-[#6B1428]/40 dark:border-[#E8D5A3]/40 text-[#4A0D1C] dark:text-[#E8D5A3]'
                : 'bg-card border-dashed border-[#9CA3AF] text-[#6B7280]'
            }`}
          >
            Specific days
          </button>
        </div>
        {f.leaveDays === 'Custom' && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((short, i) => {
              const day = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i];
              const on = (Array.isArray(f.leaveDaysCustom) ? f.leaveDaysCustom : []).includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => {
                    const days = Array.isArray(f.leaveDaysCustom) ? f.leaveDaysCustom : [];
                    set(
                      'leaveDaysCustom',
                      days.includes(day) ? days.filter((d) => d !== day) : [...days, day],
                    );
                  }}
                  className={`min-h-[32px] min-w-[40px] px-2 rounded-full text-[12px] font-semibold border ${
                    on
                      ? 'bg-[#6B1428] border-[#6B1428] text-white'
                      : 'bg-card border-[#D1D5DB] dark:border-border text-[#6B7280]'
                  }`}
                >
                  {short}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Edit Profile Work tab — aligned with Self signup Sector → Profession → Company → Package.
 */
export function EditEmploymentWorkSection({
  f,
  set,
  employments,
  setEmployments,
  businesses,
  setBusinesses,
}) {
  const setEmp = (i, k, v) => setEmployments((p) => p.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const setBiz = (i, k, v) => setBusinesses((p) => p.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  const sector = mapProfileToSignupEmploymentType({
    employmentStatus: f.employmentStatus,
    employments,
  });
  const isWorking = isWorkingEmploymentType(sector);
  const professionGroups = useMemo(() => occupationsForType(sector), [sector]);

  // Legacy Self-Employed: seed business row from occupation / income once.
  useEffect(() => {
    if (f.employmentStatus !== 'Self-Employed') return;
    setBusinesses((prev) => {
      if (prev.some((b) => b.businessName || b.businessNature || b.businessTypeOther)) return prev;
      if (!f.occupation && !f.annualIncome) return prev;
      return [{
        ...EMPTY_BUSINESS,
        businessNature: f.occupation || '',
        businessType: f.occupation ? 'Other' : '',
        businessTypeOther: f.occupation || '',
        annualTurnover: f.annualIncome || '',
        annualTurnoverCurrency: f.annualIncomeCurrency || 'INR',
      }];
    });
  }, [f.employmentStatus, f.occupation, f.annualIncome, f.annualIncomeCurrency, setBusinesses]);

  const applySector = (type) => {
    const mapped = mapSignupEmploymentToProfile(type);
    set('employmentStatus', mapped.employmentStatus || '');

    if (mapped.employmentStatus === 'Student' || mapped.employmentStatus === 'Not Working') {
      set('workType', '');
      set('leaveDays', '');
      set('leaveDaysCustom', []);
      set('annualIncome', '');
      set('occupation', '');
      setEmployments([{ ...EMPTY_EMPLOYMENT }]);
      setBusinesses([{ ...EMPTY_BUSINESS }]);
      return;
    }

    if (mapped.employmentStatus === 'Employed') {
      setEmployments((prev) => {
        const base = prev.length ? prev : [{ ...EMPTY_EMPLOYMENT }];
        return base.map((emp) => ({
          ...emp,
          employerType: mapped.employerType || emp.employerType,
          designation: emp.designation || '',
          companyDomain: mapped.employerType === 'Private Sector' ? emp.companyDomain : '',
          companyLogoUrl: mapped.employerType === 'Private Sector' ? emp.companyLogoUrl : '',
        }));
      });
      setBusinesses([{ ...EMPTY_BUSINESS }]);
      return;
    }

    if (mapped.employmentStatus === 'Business Owner') {
      setBusinesses((prev) => {
        if (prev.some((b) => b.businessName || b.businessNature)) return prev;
        return [{
          ...EMPTY_BUSINESS,
          businessNature: f.occupation || '',
          businessType: f.occupation ? 'Other' : '',
          businessTypeOther: f.occupation || '',
          annualTurnover: f.annualIncome || '',
          annualTurnoverCurrency: f.annualIncomeCurrency || 'INR',
        }];
      });
      setEmployments([{ ...EMPTY_EMPLOYMENT }]);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <Label>Sector</Label>
        <FieldHint>Same choices as signup — which sector do you work in?</FieldHint>
        <div className="flex flex-wrap gap-2 mt-2" role="radiogroup" aria-label="Employment sector">
          {SIGNUP_EMPLOYMENT_WORKING_TYPES.map((opt) => (
            <SectorPill
              key={opt}
              label={opt}
              selected={sector === opt}
              onSelect={() => applySector(opt)}
            />
          ))}
          {SIGNUP_EMPLOYMENT_NON_WORKING_TYPES.map((opt) => (
            <SectorPill
              key={opt}
              label={opt === SIGNUP_EMPLOYMENT_TYPE.NOT_WORKING ? 'Not working currently' : opt}
              selected={sector === opt}
              onSelect={() => applySector(opt)}
            />
          ))}
        </div>
      </div>

      {isWorking ? <WorkTypeAndOffs f={f} set={set} /> : null}

      {f.employmentStatus === 'Student' && (
        <div className="space-y-4 mb-6">
          <div>
            <Label>Course / Programme</Label>
            <input
              type="text"
              value={f.studentCourse}
              onChange={(e) => set('studentCourse', e.target.value)}
              placeholder="e.g. MBA at IIM Ahmedabad"
              className={inputCls}
            />
          </div>
          <div>
            <Label>Expected Completion Year</Label>
            <input
              type="text"
              value={f.expectedYear}
              onChange={(e) => set('expectedYear', e.target.value)}
              placeholder="e.g. 2026"
              className={inputCls}
            />
          </div>
        </div>
      )}

      {f.employmentStatus === 'Not Working' && (
        <div className="mb-5 space-y-4">
          <div>
            <Label>Reason</Label>
            <Select
              value={f.notWorkingReason || ''}
              onValueChange={(v) => set('notWorkingReason', v)}
            >
              <SelectTrigger className="h-[54px] rounded-2xl text-base">
                <SelectValue placeholder="Select a reason" />
              </SelectTrigger>
              <SelectContent>
                {NOT_WORKING_REASON_OPTIONS.map((o) => (
                  <SelectItem key={o} value={o}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {(f.employmentStatus === 'Employed') && (
        <div className="space-y-3">
          {employments.map((emp, idx) => {
            const previousIndex = employments
              .slice(0, idx)
              .filter((row) => row.isCurrent === false).length;
            const isCurrent = emp.isCurrent !== false;
            const isEmpty = !emp.designation && !emp.companyName;
            return (
              <CollapsibleFormSection
                key={`emp-${idx}-${isCurrent ? 'current' : 'prev'}`}
                title={isCurrent ? 'Current job' : `Previous job ${previousIndex + 1}`}
                summary={employmentSummary(emp)}
                defaultOpen={isEmpty}
                done={Boolean(emp.designation || emp.companyName)}
              >
                <div className="pt-3 space-y-4">
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${isCurrent ? 'bg-[#DCFCE7] text-[#16A34A]' : 'bg-[#F3F4F6] dark:bg-muted text-[#9CA3AF]'}`}>
                      {isCurrent ? 'Current' : 'Previous'}
                    </span>
                    {!isCurrent || employments.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => setEmployments((p) => {
                          const next = p.filter((_, j) => j !== idx);
                          return next.length ? next : [{ ...EMPTY_EMPLOYMENT, isCurrent: true }];
                        })}
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"
                        aria-label={isCurrent ? 'Remove job' : 'Remove previous job'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ) : null}
                  </div>

                  <div>
                    <Label>
                      {sector === SIGNUP_EMPLOYMENT_TYPE.GOVERNMENT
                        ? 'Profession / designation'
                        : 'Profession / occupation'}
                    </Label>
                    <ProfessionSearchList
                      groups={professionGroups}
                      value={emp.designation || ''}
                      onChange={(profession) => {
                        setEmp(idx, 'designation', profession);
                        if (isCurrent) set('occupation', profession);
                      }}
                      inputClassName={inputCls}
                    />
                  </div>

                  <div>
                    <Label>
                      {usesCompanyLogoSearch(sector) ? 'Company' : 'Organisation / department'}
                    </Label>
                    {usesCompanyLogoSearch(sector) ? (
                      <CompanyAutocomplete
                        value={emp.companyName || ''}
                        domain={emp.companyDomain || ''}
                        logoUrl={emp.companyLogoUrl || ''}
                        placeholder="Type to search your company"
                        onChange={(name, meta) => {
                          setEmployments((p) => p.map((x, j) => (j === idx ? {
                            ...x,
                            companyName: name,
                            companyDomain: meta?.domain || '',
                            companyLogoUrl: meta?.logoUrl || '',
                            employerType: mapSignupEmploymentToProfile(sector).employerType || x.employerType,
                          } : x)));
                        }}
                      />
                    ) : (
                      <input
                        type="text"
                        value={emp.companyName}
                        onChange={(e) => {
                          setEmp(idx, 'companyName', e.target.value);
                          setEmp(idx, 'employerType', mapSignupEmploymentToProfile(sector).employerType || emp.employerType);
                        }}
                        placeholder="e.g. Municipal Corporation"
                        className={inputCls}
                      />
                    )}
                  </div>

                  <div>
                    <Label>Company Address</Label>
                    <input
                      type="text"
                      value={emp.companyAddress}
                      onChange={(e) => setEmp(idx, 'companyAddress', e.target.value)}
                      placeholder="e.g. Electronic City"
                      className={inputCls}
                    />
                    <FieldHint>Optional office area or landmark — city comes from Personal.</FieldHint>
                  </div>

                  <PackageField
                    label="Package"
                    annualIncome={emp.annualIncome}
                    currency={emp.annualIncomeCurrency || f.annualIncomeCurrency || 'INR'}
                    onCurrencyChange={(code) => {
                      setEmp(idx, 'annualIncomeCurrency', code);
                      if (isCurrent) set('annualIncomeCurrency', code);
                    }}
                    onAnnualIncomeChange={(v, code) => {
                      setEmp(idx, 'annualIncome', v);
                      if (code) setEmp(idx, 'annualIncomeCurrency', code);
                      if (isCurrent) {
                        set('annualIncome', v);
                        set('annualIncomeCurrency', code || emp.annualIncomeCurrency || 'INR');
                        set('occupation', emp.designation || f.occupation);
                      }
                    }}
                  />
                </div>
              </CollapsibleFormSection>
            );
          })}
          <button
            type="button"
            onClick={() => {
              const mapped = mapSignupEmploymentToProfile(sector);
              setEmployments((p) => [
                ...p,
                {
                  ...EMPTY_EMPLOYMENT,
                  isCurrent: false,
                  employerType: mapped.employerType || '',
                },
              ]);
            }}
            className="w-full flex items-center justify-center gap-2 text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] bg-[#FDF8F3] dark:bg-muted border border-dashed border-[#E8D5A3] dark:border-border hover:bg-[#F5E6D3] dark:hover:bg-elevated min-h-[52px] rounded-2xl transition-colors"
          >
            <Plus className="w-4 h-4" /> Add previous job
          </button>
        </div>
      )}

      {(f.employmentStatus === 'Business Owner' || f.employmentStatus === 'Self-Employed') && (
        <div className="space-y-3">
          {businesses.map((biz, idx) => (
            <div
              key={idx}
              className="relative border border-[#E5E7EB] dark:border-border rounded-2xl p-4 bg-[#FAFAFA] dark:bg-card"
            >
              <div className="flex items-center justify-between mb-4">
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${biz.isCurrent ? 'bg-[#DCFCE7] text-[#16A34A]' : 'bg-[#F3F4F6] dark:bg-muted text-[#9CA3AF]'}`}>
                  {biz.isCurrent ? 'Current' : `Previous ${idx}`}
                </span>
                {businesses.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setBusinesses((p) => p.filter((_, j) => j !== idx))}
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="space-y-4">
                <div>
                  <Label>Business category</Label>
                  <ProfessionSearchList
                    groups={professionGroups}
                    value={biz.businessNature || biz.businessTypeOther || ''}
                    onChange={(profession) => {
                      setBiz(idx, 'businessNature', profession);
                      setBiz(idx, 'businessType', 'Other');
                      setBiz(idx, 'businessTypeOther', profession);
                      if (biz.isCurrent !== false) set('occupation', profession);
                    }}
                    inputClassName={inputCls}
                  />
                </div>
                <div>
                  <Label>Business / company name</Label>
                  <input
                    type="text"
                    value={biz.businessName}
                    onChange={(e) => setBiz(idx, 'businessName', e.target.value)}
                    placeholder="e.g. Pooja Enterprises"
                    className={inputCls}
                  />
                </div>
                <div>
                  <Label>Business Address</Label>
                  <input
                    type="text"
                    value={biz.businessAddress}
                    onChange={(e) => setBiz(idx, 'businessAddress', e.target.value)}
                    placeholder="e.g. Cuffe Parade, Mumbai"
                    className={inputCls}
                  />
                </div>
                <PackageField
                  label="Package / turnover"
                  annualIncome={biz.annualTurnover || (idx === 0 ? f.annualIncome : '')}
                  currency={biz.annualTurnoverCurrency || f.annualIncomeCurrency || 'INR'}
                  onCurrencyChange={(code) => {
                    setBiz(idx, 'annualTurnoverCurrency', code);
                    if (biz.isCurrent !== false) set('annualIncomeCurrency', code);
                  }}
                  onAnnualIncomeChange={(v, code) => {
                    setBiz(idx, 'annualTurnover', v);
                    if (code) setBiz(idx, 'annualTurnoverCurrency', code);
                    if (biz.isCurrent !== false) {
                      set('annualIncome', v);
                      set('annualIncomeCurrency', code || biz.annualTurnoverCurrency || 'INR');
                    }
                  }}
                />
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setBusinesses((p) => [...p, { ...EMPTY_BUSINESS, isCurrent: false }])}
            className="w-full flex items-center justify-center gap-2 text-sm font-semibold text-[#6B1428] bg-[#FDF8F3] border border-dashed border-[#E8D5A3] hover:bg-[#F5E6D3] min-h-[52px] rounded-2xl transition-colors"
          >
            <Plus className="w-4 h-4" /> Add Another Business
          </button>
        </div>
      )}
    </div>
  );
}
