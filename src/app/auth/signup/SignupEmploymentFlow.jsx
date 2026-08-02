import { useMemo, useState } from 'react';
import {
  SIGNUP_EMPLOYMENT_TYPE,
  SIGNUP_EMPLOYMENT_WORKING_TYPES,
  SIGNUP_EMPLOYMENT_NON_WORKING_TYPES,
  isWorkingEmploymentType,
  usesCompanyLogoSearch,
  occupationsForType,
} from '../../../config/employmentOptions';
import { currencyUsesLpa, parseAmountNumber } from '../../../config/currencyOptions';
import CompanyAutocomplete from '../../components/CompanyAutocomplete';
import { PackageIncomeField } from '../../components/PackageIncomeField';
import { FlowField, flowInputCls, flowInputErrorCls } from './SignupFlowShell';
import { childPlain, childWhose, normalizeCreatorSignupLang } from './signupCreatorI18n';

export const EMP_STAGE = {
  TYPE: 'type',
  PROFESSION: 'profession',
  COMPANY: 'company',
  PACKAGE: 'package',
};

export function emptyEmploymentDraft() {
  return {
    employmentType: '',
    profession: '',
    companyName: '',
    companyDomain: '',
    companyLogoUrl: '',
    packageCurrency: 'INR',
    packageValue: '',
  };
}

export function nextEmploymentStage(stage, draft) {
  const type = draft?.employmentType;
  switch (stage) {
    case EMP_STAGE.TYPE:
      return isWorkingEmploymentType(type) ? EMP_STAGE.PROFESSION : null;
    case EMP_STAGE.PROFESSION:
      return EMP_STAGE.COMPANY;
    case EMP_STAGE.COMPANY:
      return EMP_STAGE.PACKAGE;
    case EMP_STAGE.PACKAGE:
      return null;
    default:
      return null;
  }
}

export function prevEmploymentStage(stage) {
  switch (stage) {
    case EMP_STAGE.PROFESSION:
      return EMP_STAGE.TYPE;
    case EMP_STAGE.COMPANY:
      return EMP_STAGE.PROFESSION;
    case EMP_STAGE.PACKAGE:
      return EMP_STAGE.COMPANY;
    default:
      return null;
  }
}

export function getEmploymentStageCopy(stage, draft, {
  lang = 'en',
  profileFor = 'Self',
  profileForOther,
} = {}) {
  const isSelf = profileFor === 'Self';
  const resolvedLang = (!isSelf && normalizeCreatorSignupLang(lang) === 'mr') ? 'mr' : 'en';
  const who = childPlain(profileFor, profileForOther, resolvedLang);
  const whose = childWhose(profileFor, profileForOther, resolvedLang);
  const isBusiness = draft?.employmentType === SIGNUP_EMPLOYMENT_TYPE.BUSINESS;

  if (resolvedLang === 'mr') {
    switch (stage) {
      case EMP_STAGE.TYPE:
        return {
          title: `${who} कोणत्या क्षेत्रात काम करतात?`,
          subtitle: '',
        };
      case EMP_STAGE.PROFESSION:
        return {
          title: isBusiness
            ? `${whose} व्यवसाय श्रेणी निवडा`
            : `${whose} व्यवसाय / नोकरी निवडा`,
          subtitle: '',
        };
      case EMP_STAGE.COMPANY:
        if (draft?.employmentType === SIGNUP_EMPLOYMENT_TYPE.PRIVATE) {
          return { title: `${who} कोणत्या कंपनीत काम करतात?`, subtitle: 'कंपनी शोधा आणि निवडा.' };
        }
        if (isBusiness) {
          return { title: 'व्यवसाय / कंपनीचे नाव', subtitle: `${whose} व्यवसायाचे नाव लिहा.` };
        }
        return { title: 'संस्था / विभाग', subtitle: `${who} कुठे काम करतात ते लिहा.` };
      case EMP_STAGE.PACKAGE:
        return { title: `${whose} वार्षिक उत्पन्न किती आहे?`, subtitle: 'चलन निवडा, मग रक्कम लिहा.' };
      default:
        return { title: 'रोजगार', subtitle: '' };
    }
  }

  if (!isSelf) {
    switch (stage) {
      case EMP_STAGE.TYPE:
        return {
          title: `Which sector does ${who} work in?`,
          subtitle: '',
        };
      case EMP_STAGE.PROFESSION:
        return {
          title: isBusiness
            ? `Select ${whose} business category`
            : `Select ${whose} profession / occupation`,
          subtitle: '',
        };
      case EMP_STAGE.COMPANY:
        if (draft?.employmentType === SIGNUP_EMPLOYMENT_TYPE.PRIVATE) {
          return { title: `Which company does ${who} work for?`, subtitle: 'Search and select their company.' };
        }
        if (isBusiness) {
          return { title: 'Business / company name', subtitle: `Enter the name of ${whose} business.` };
        }
        return { title: 'Organisation / department', subtitle: `Enter where ${who} works.` };
      case EMP_STAGE.PACKAGE:
        return { title: `What is ${whose} annual income?`, subtitle: 'Choose currency, then enter amount.' };
      default:
        return { title: 'Employment', subtitle: '' };
    }
  }

  switch (stage) {
    case EMP_STAGE.TYPE:
      return {
        title: 'Which sector do you work in?',
        subtitle: '',
      };
    case EMP_STAGE.PROFESSION:
      return {
        title: isBusiness
          ? 'Select your business category'
          : 'Select your profession / occupation',
        subtitle: '',
      };
    case EMP_STAGE.COMPANY:
      if (draft?.employmentType === SIGNUP_EMPLOYMENT_TYPE.PRIVATE) {
        return { title: 'Which company do you work for?', subtitle: 'Search and select your company.' };
      }
      if (isBusiness) {
        return { title: 'Business / company name', subtitle: 'Enter the name of your business.' };
      }
      return { title: 'Organisation / department', subtitle: 'Enter where you work.' };
    case EMP_STAGE.PACKAGE:
      return { title: "What's your annual income?", subtitle: 'Choose currency, then enter amount.' };
    default:
      return { title: 'Employment', subtitle: '' };
  }
}

export function validateEmploymentStage(stage, draft) {
  switch (stage) {
    case EMP_STAGE.TYPE:
      if (!draft.employmentType) return { employmentType: 'Please select your employment type.' };
      return null;
    case EMP_STAGE.PROFESSION:
      if (!String(draft.profession || '').trim()) {
        return { profession: 'Please select a profession / occupation.' };
      }
      return null;
    case EMP_STAGE.COMPANY:
      if (!String(draft.companyName || '').trim()) {
        return { companyName: 'Please enter a company or organisation name.' };
      }
      return null;
    case EMP_STAGE.PACKAGE: {
      const currency = draft.packageCurrency || 'INR';
      const raw = draft.packageValue != null && draft.packageValue !== ''
        ? draft.packageValue
        : draft.packageLpa;
      const n = parseAmountNumber(raw);
      if (!Number.isFinite(n) || n <= 0) {
        return {
          packageValue: currencyUsesLpa(currency)
            ? 'Please enter your package in LPA.'
            : 'Please enter your annual package.',
        };
      }
      return null;
    }
    default:
      return null;
  }
}

function EmploymentPill({ label, selected, onSelect }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`inline-flex items-center justify-center px-4 py-2.5 rounded-full border text-[15px] font-medium transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] focus-visible:ring-offset-2 ${
        selected
          ? 'border-[#6B1428] bg-[#6B1428]/10 text-[#6B1428]'
          : 'border-[#DACDC1] bg-white text-[#1A1A1A] hover:border-[#6B1428]/40'
      }`}
    >
      {label}
    </button>
  );
}

export function ProfessionSearchList({ groups, value, onChange, error, inputClassName }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const query = q.trim().toLowerCase();

  const filteredGroups = useMemo(() => {
    if (!query) return groups;
    return groups
      .map((group) => ({
        ...group,
        options: group.options.filter((opt) => opt.toLowerCase().includes(query)),
      }))
      .filter((group) => group.options.length > 0);
  }, [groups, query]);

  const showList = open || query.length > 0;

  return (
    <div className="space-y-3">
      {value && !showList ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="w-full flex items-center justify-between gap-2 min-h-[48px] px-0 border-b border-[#D1D5DB] dark:border-border text-left"
        >
          <span className="text-[15px] font-medium text-foreground truncate">{value}</span>
          <span className="text-[13px] font-semibold text-[#6B1428] dark:text-[#E8D5A3] flex-shrink-0">Change</span>
        </button>
      ) : (
        <input
          type="search"
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder={value || 'Type to search'}
          className={`${inputClassName || flowInputCls} ${error ? flowInputErrorCls : ''}`}
          aria-label="Search profession"
          autoFocus={open && !value}
        />
      )}
      {error ? <p className="text-[13px] text-[#DC2626]" role="alert">{error}</p> : null}
      {showList ? (
        <div className="max-h-[min(40vh,280px)] overflow-y-auto -mx-1 px-1 space-y-4 border border-[#E8DDD4] dark:border-border rounded-xl p-2">
          {filteredGroups.map((group) => (
            <div key={group.category}>
              <p className="text-[12px] font-bold text-muted-foreground mb-1 px-1">{group.category}</p>
              {group.options.map((opt) => {
                const selected = value === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      onChange(opt);
                      setQ('');
                      setOpen(false);
                    }}
                    className="w-full flex items-center gap-3 py-2.5 px-1 text-left border-b border-[#F0E8E0] dark:border-border last:border-0"
                  >
                    <span
                      className={`flex-shrink-0 w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        selected ? 'border-[#6B1428]' : 'border-[#DACDC1] dark:border-border'
                      }`}
                      aria-hidden
                    >
                      {selected ? <span className="w-2 h-2 rounded-full bg-[#6B1428]" /> : null}
                    </span>
                    <span className="text-[15px] text-foreground leading-snug">{opt}</span>
                  </button>
                );
              })}
            </div>
          ))}
          {filteredGroups.length === 0 ? (
            <p className="py-4 text-center text-[14px] text-muted-foreground">No matches</p>
          ) : null}
          {value ? (
            <button
              type="button"
              onClick={() => { setOpen(false); setQ(''); }}
              className="w-full text-center text-[13px] font-semibold text-[#6B1428] dark:text-[#E8D5A3] py-2"
            >
              Done
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Self-signup employment sub-flow (stages driven by parent).
 */
export default function SignupEmploymentFlow({
  stage,
  draft,
  fieldErrors = {},
  onDraftChange,
}) {
  const set = (patch) => onDraftChange({ ...draft, ...patch });
  const groups = useMemo(
    () => occupationsForType(draft.employmentType),
    [draft.employmentType],
  );

  if (stage === EMP_STAGE.TYPE) {
    return (
      <FlowField fieldKey="employmentType" error={fieldErrors.employmentType}>
        <div className="space-y-4" role="radiogroup" aria-label="Employment type">
          <div className="flex flex-wrap gap-2.5">
            {SIGNUP_EMPLOYMENT_WORKING_TYPES.map((opt) => (
              <EmploymentPill
                key={opt}
                label={opt}
                selected={draft.employmentType === opt}
                onSelect={() => set({
                  employmentType: opt,
                  profession: '',
                  companyName: '',
                  companyDomain: '',
                  companyLogoUrl: '',
                })}
              />
            ))}
          </div>
          <div className="border-t border-[#E8DDD4]" />
          <div className="flex flex-wrap gap-2.5">
            {SIGNUP_EMPLOYMENT_NON_WORKING_TYPES.map((opt) => (
              <EmploymentPill
                key={opt}
                label={opt === SIGNUP_EMPLOYMENT_TYPE.NOT_WORKING ? 'Not working currently' : opt}
                selected={draft.employmentType === opt}
                onSelect={() => set({
                  employmentType: opt,
                  profession: '',
                  companyName: '',
                  companyDomain: '',
                  companyLogoUrl: '',
                })}
              />
            ))}
          </div>
        </div>
      </FlowField>
    );
  }

  if (stage === EMP_STAGE.PROFESSION) {
    return (
      <ProfessionSearchList
        groups={groups}
        value={draft.profession}
        onChange={(profession) => set({ profession })}
        error={fieldErrors.profession}
      />
    );
  }

  if (stage === EMP_STAGE.COMPANY) {
    if (usesCompanyLogoSearch(draft.employmentType)) {
      return (
        <FlowField fieldKey="companyName" error={fieldErrors.companyName}>
          <CompanyAutocomplete
            value={draft.companyName}
            domain={draft.companyDomain}
            logoUrl={draft.companyLogoUrl}
            error={fieldErrors.companyName}
            onChange={(name, meta) => set({
              companyName: name,
              companyDomain: meta?.domain || '',
              companyLogoUrl: meta?.logoUrl || '',
            })}
          />
        </FlowField>
      );
    }

    const label = draft.employmentType === SIGNUP_EMPLOYMENT_TYPE.BUSINESS
      ? 'Business name'
      : 'Organisation / department';
    return (
      <FlowField fieldKey="companyName" error={fieldErrors.companyName} label={label}>
        <input
          type="text"
          value={draft.companyName || ''}
          onChange={(e) => set({
            companyName: e.target.value,
            companyDomain: '',
            companyLogoUrl: '',
          })}
          placeholder={label}
          className={`${flowInputCls} ${fieldErrors.companyName ? flowInputErrorCls : ''}`}
        />
      </FlowField>
    );
  }

  if (stage === EMP_STAGE.PACKAGE) {
    const currency = draft.packageCurrency || 'INR';
    const value = draft.packageValue != null && String(draft.packageValue) !== ''
      ? String(draft.packageValue)
      : (draft.packageLpa != null ? String(draft.packageLpa) : '');
    return (
      <FlowField fieldKey="packageValue" error={fieldErrors.packageValue}>
        <PackageIncomeField
          currency={currency}
          value={value}
          variant="flow"
          onCurrencyChange={(packageCurrency) => set({
            packageCurrency,
            packageValue: '',
          })}
          onValueChange={(packageValue) => set({ packageValue })}
          error={fieldErrors.packageValue}
        />
      </FlowField>
    );
  }

  return null;
}
