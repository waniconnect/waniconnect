import { useMemo, useState } from 'react';
import {
  EDUCATION_LEVEL_OPTIONS,
  EDUCATION_SPECIALIZATION_OPTIONS,
  EDUCATION_SPECIALIZATION_MOST_SELECTED,
  SCHOOL_STREAM_OPTIONS,
  degreesForLevel,
  degreeDisplayLabel,
  isSchoolLevel,
  mostSelectedDegreesForLevel,
} from '../../../config/educationOptions';
import CompanyAutocomplete from '../../components/CompanyAutocomplete';
import { FlowField, FlowOptionCard, flowInputCls, flowInputErrorCls } from './SignupFlowShell';
import {
  childWhose, nameGenitiveMr, normalizeCreatorSignupLang,
} from './signupCreatorI18n';

export const EDU_STAGE = {
  LEVEL: 'level',
  DEGREE: 'degree',
  SPECIALIZATION: 'specialization',
  STREAM: 'stream',
  INSTITUTION: 'institution',
};

export const INSTITUTION_WEBSITE_HINT =
  'Enter your website name of College/Institute/University/Board';

export function emptyEducationDraft() {
  return {
    level: '',
    degreeType: '',
    degreeTypeOther: '',
    fieldOfStudy: '',
    fieldOfStudyOther: '',
    collegeName: '',
    collegeDomain: '',
    collegeLogoUrl: '',
  };
}

export function educationEntryFromDraft(draft) {
  const school = isSchoolLevel(draft.level);
  const field = draft.fieldOfStudy === 'Other'
    ? (draft.fieldOfStudyOther || 'Other')
    : draft.fieldOfStudy;
  const degree = draft.degreeType === 'Other'
    ? (draft.degreeTypeOther || 'Other')
    : draft.degreeType;
  return {
    level: draft.level,
    degreeType: school ? '' : degree,
    degreeTypeOther: !school && draft.degreeType === 'Other' ? (draft.degreeTypeOther || '') : '',
    fieldOfStudy: field || '',
    collegeName: String(draft.collegeName || '').trim(),
    collegeDomain: String(draft.collegeDomain || '').trim(),
    collegeLogoUrl: String(draft.collegeLogoUrl || '').trim(),
  };
}

export function formatEducationEntry(entry) {
  if (!entry?.level) return '';
  const parts = [entry.level];
  if (entry.degreeType) {
    const deg = degreeDisplayLabel(entry.degreeType, entry.degreeTypeOther);
    if (entry.fieldOfStudy) parts.push(`${deg} (${entry.fieldOfStudy})`);
    else parts.push(deg);
  } else if (entry.fieldOfStudy) {
    parts.push(entry.fieldOfStudy);
  }
  if (entry.collegeName) parts.push(entry.collegeName);
  return parts.join(' · ');
}

/** Next stage, or null when the single signup education entry is complete. */
export function nextEducationStage(stage, draft) {
  const school = isSchoolLevel(draft?.level);
  switch (stage) {
    case EDU_STAGE.LEVEL:
      return school ? EDU_STAGE.STREAM : EDU_STAGE.DEGREE;
    case EDU_STAGE.DEGREE:
      return EDU_STAGE.SPECIALIZATION;
    case EDU_STAGE.SPECIALIZATION:
    case EDU_STAGE.STREAM:
      return EDU_STAGE.INSTITUTION;
    case EDU_STAGE.INSTITUTION:
      return null;
    default:
      return null;
  }
}

export function prevEducationStage(stage, draft) {
  const school = isSchoolLevel(draft?.level);
  switch (stage) {
    case EDU_STAGE.DEGREE:
    case EDU_STAGE.STREAM:
      return EDU_STAGE.LEVEL;
    case EDU_STAGE.SPECIALIZATION:
      return EDU_STAGE.DEGREE;
    case EDU_STAGE.INSTITUTION:
      return school ? EDU_STAGE.STREAM : EDU_STAGE.SPECIALIZATION;
    default:
      return null;
  }
}

function educationPossessiveLabel(profileFor, profileForOther, candidateFirstName, lang) {
  const first = String(candidateFirstName || '').trim();
  if (first) {
    return lang === 'mr' ? nameGenitiveMr(first) : (first.endsWith('s') || first.endsWith('S') ? `${first}'` : `${first}'s`);
  }
  return childWhose(profileFor, profileForOther, lang);
}

export function getEducationStageCopy(stage, {
  lang = 'en',
  profileFor = 'Self',
  profileForOther,
  candidateFirstName,
  candidateLastName,
} = {}) {
  const isSelf = profileFor === 'Self';
  const resolvedLang = (!isSelf && normalizeCreatorSignupLang(lang) === 'mr') ? 'mr' : 'en';
  const whose = educationPossessiveLabel(profileFor, profileForOther, candidateFirstName, resolvedLang);

  if (resolvedLang === 'mr') {
    switch (stage) {
      case EDU_STAGE.LEVEL:
        return {
          title: `${whose} सर्वोच्च शिक्षण कोणते आहे?`,
          subtitle: 'नंतर Edit Profile मधून आणखी दोन पात्रता जोडता येतील.',
        };
      case EDU_STAGE.DEGREE:
        return { title: `${whose} पदवी निवडा`, subtitle: '' };
      case EDU_STAGE.SPECIALIZATION:
        return { title: `${whose} specialization निवडा`, subtitle: 'शाखा किंवा अभ्यासक्षेत्र.' };
      case EDU_STAGE.STREAM:
        return { title: 'कोणती शाखा?', subtitle: '' };
      case EDU_STAGE.INSTITUTION:
        return {
          title: 'कॉलेज / संस्थान / विद्यापीठ / बोर्ड',
          subtitle: 'नाव किंवा वेबसाइटने शोधा — उपलब्ध असल्यास लोगो मिळेल.',
        };
      default:
        return { title: 'शिक्षण', subtitle: '' };
    }
  }

  if (!isSelf) {
    switch (stage) {
      case EDU_STAGE.LEVEL:
        return {
          title: `What is ${whose} highest qualification?`,
          subtitle: 'You can add up to 2 more qualifications later from Edit Profile.',
        };
      case EDU_STAGE.DEGREE:
        return { title: `Select ${whose} degree`, subtitle: '' };
      case EDU_STAGE.SPECIALIZATION:
        return { title: `Select ${whose} specialization`, subtitle: 'Branch or field of study.' };
      case EDU_STAGE.STREAM:
        return { title: `What is ${whose} stream?`, subtitle: '' };
      case EDU_STAGE.INSTITUTION:
        return {
          title: 'College / Institute / University / Board',
          subtitle: 'Search by name or website — we’ll fetch the logo when available.',
        };
      default:
        return { title: 'Education', subtitle: '' };
    }
  }

  switch (stage) {
    case EDU_STAGE.LEVEL:
      return {
        title: 'Tell us your highest qualification',
        subtitle: 'You can add upto 2 more qualifications later from Edit Profile.',
      };
    case EDU_STAGE.DEGREE:
      return { title: 'Select your degree', subtitle: '' };
    case EDU_STAGE.SPECIALIZATION:
      return { title: 'Select your specialization', subtitle: 'Branch or field of study.' };
    case EDU_STAGE.STREAM:
      return { title: 'Which stream?', subtitle: '' };
    case EDU_STAGE.INSTITUTION:
      return {
        title: 'College / Institute / University / Board',
        subtitle: 'Search by name or website — we’ll fetch the logo when available.',
      };
    default:
      return { title: 'Education', subtitle: '' };
  }
}

export function validateEducationStage(stage, draft) {
  switch (stage) {
    case EDU_STAGE.LEVEL:
      if (!draft.level) return { level: 'Please select your highest qualification.' };
      return null;
    case EDU_STAGE.DEGREE:
      if (!draft.degreeType) return { degreeType: 'Please select a degree.' };
      if (draft.degreeType === 'Other' && !String(draft.degreeTypeOther || '').trim()) {
        return { degreeTypeOther: 'Please enter your degree.' };
      }
      return null;
    case EDU_STAGE.SPECIALIZATION:
      if (!draft.fieldOfStudy) return { fieldOfStudy: 'Please select a specialization.' };
      if (draft.fieldOfStudy === 'Other' && !String(draft.fieldOfStudyOther || '').trim()) {
        return { fieldOfStudyOther: 'Please enter your specialization.' };
      }
      return null;
    case EDU_STAGE.STREAM:
      if (!draft.fieldOfStudy) return { fieldOfStudy: 'Please select a stream.' };
      if (draft.fieldOfStudy === 'Other' && !String(draft.fieldOfStudyOther || '').trim()) {
        return { fieldOfStudyOther: 'Please enter your stream.' };
      }
      return null;
    case EDU_STAGE.INSTITUTION:
      if (!String(draft.collegeName || '').trim()) {
        return { collegeName: INSTITUTION_WEBSITE_HINT };
      }
      return null;
    default:
      return null;
  }
}

export function EducationPill({ label, selected, onSelect, className = '' }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`inline-flex items-center justify-center px-4 py-2.5 rounded-full border text-[15px] font-medium transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] focus-visible:ring-offset-2 ${
        selected
          ? 'border-[#6B1428] bg-[#6B1428]/10 text-[#6B1428]'
          : 'border-[#DACDC1] bg-white text-[#1A1A1A] hover:border-[#6B1428]/40 dark:bg-muted dark:border-border dark:text-foreground'
      } ${className}`.trim()}
    >
      {label}
    </button>
  );
}

export function SearchableOptionList({
  options,
  mostSelected = [],
  value,
  onChange,
  searchPlaceholder = 'Type to search',
  error,
  inputClassName,
  listClassName = 'max-h-[min(52vh,420px)]',
}) {
  const [q, setQ] = useState('');
  const query = q.trim().toLowerCase();
  const fieldCls = inputClassName || flowInputCls;

  const filtered = useMemo(() => {
    if (!query) return options;
    return options.filter((o) => {
      const label = typeof o === 'string' ? o : o.label;
      const val = typeof o === 'string' ? o : o.value;
      return label.toLowerCase().includes(query) || val.toLowerCase().includes(query);
    });
  }, [options, query]);

  const most = useMemo(() => {
    if (query) return [];
    return mostSelected
      .map((v) => {
        if (typeof v === 'string') {
          return options.find((o) => (typeof o === 'string' ? o : o.value) === v) || { value: v, label: v };
        }
        return v;
      })
      .filter(Boolean);
  }, [mostSelected, options, query]);

  const rest = useMemo(() => {
    if (query || !most.length) return filtered;
    const mostVals = new Set(most.map((o) => (typeof o === 'string' ? o : o.value)));
    return filtered.filter((o) => !mostVals.has(typeof o === 'string' ? o : o.value));
  }, [filtered, most, query]);

  const renderRow = (opt) => {
    const val = typeof opt === 'string' ? opt : opt.value;
    const label = typeof opt === 'string' ? opt : opt.label;
    const selected = value === val;
    return (
      <button
        key={val}
        type="button"
        role="radio"
        aria-checked={selected}
        onClick={() => onChange(val)}
        className="w-full flex items-center gap-3 py-3.5 px-1 text-left border-b border-[#F0E8E0] dark:border-border last:border-0 active:bg-[#FFF9F5] dark:active:bg-muted"
      >
        <span
          className={`flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center ${
            selected ? 'border-[#6B1428]' : 'border-[#DACDC1] dark:border-border'
          }`}
          aria-hidden
        >
          {selected ? <span className="w-2.5 h-2.5 rounded-full bg-[#6B1428]" /> : null}
        </span>
        <span className="text-[16px] text-[#1A1A1A] dark:text-foreground leading-snug break-words">{label}</span>
      </button>
    );
  };

  return (
    <div className="space-y-3">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={searchPlaceholder}
        className={`${fieldCls} ${error ? flowInputErrorCls : ''}`}
        aria-label={searchPlaceholder}
      />
      {error ? <p className="text-[13px] text-[#DC2626]" role="alert">{error}</p> : null}
      <div className={`${listClassName} overflow-y-auto -mx-1 px-1`}>
        {most.length > 0 ? (
          <div className="mb-2">
            <p className="text-[13px] font-bold text-[#1A1A1A] dark:text-foreground mb-1">Most Selected</p>
            {most.map(renderRow)}
          </div>
        ) : null}
        {rest.map(renderRow)}
        {filtered.length === 0 ? (
          <p className="py-6 text-center text-[14px] text-[#6B5344] dark:text-muted-foreground">No matches</p>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Self-signup education sub-flow:
 * level → degree → specialization → institution (logo.dev)
 * or level → stream → institution for school.
 */
export default function SignupEducationFlow({
  stage,
  draft,
  fieldErrors = {},
  onDraftChange,
}) {
  const degreeOptions = useMemo(() => degreesForLevel(draft.level), [draft.level]);
  const mostDegrees = useMemo(() => mostSelectedDegreesForLevel(draft.level), [draft.level]);

  const set = (key, value) => onDraftChange({ ...draft, [key]: value });

  if (stage === EDU_STAGE.LEVEL) {
    return (
      <FlowField fieldKey="level" error={fieldErrors.level}>
        <div
          className="space-y-3"
          role="radiogroup"
          aria-label="Highest qualification"
          aria-invalid={fieldErrors.level ? 'true' : undefined}
        >
          {EDUCATION_LEVEL_OPTIONS.map((opt) => (
            <FlowOptionCard
              key={opt}
              title={opt}
              selected={draft.level === opt}
              onSelect={() => onDraftChange({
                ...emptyEducationDraft(),
                level: opt,
              })}
            />
          ))}
        </div>
      </FlowField>
    );
  }

  if (stage === EDU_STAGE.DEGREE) {
    return (
      <div className="space-y-3">
        <SearchableOptionList
          options={degreeOptions}
          mostSelected={mostDegrees}
          value={draft.degreeType}
          onChange={(v) => onDraftChange({ ...draft, degreeType: v, degreeTypeOther: v === 'Other' ? draft.degreeTypeOther : '' })}
          error={fieldErrors.degreeType}
        />
        {draft.degreeType === 'Other' ? (
          <FlowField fieldKey="degreeTypeOther" error={fieldErrors.degreeTypeOther} label="Degree name">
            <input
              type="text"
              value={draft.degreeTypeOther || ''}
              onChange={(e) => set('degreeTypeOther', e.target.value)}
              placeholder="Enter your degree"
              className={`${flowInputCls} ${fieldErrors.degreeTypeOther ? flowInputErrorCls : ''}`}
            />
          </FlowField>
        ) : null}
      </div>
    );
  }

  if (stage === EDU_STAGE.SPECIALIZATION) {
    return (
      <div className="space-y-3">
        <SearchableOptionList
          options={EDUCATION_SPECIALIZATION_OPTIONS}
          mostSelected={EDUCATION_SPECIALIZATION_MOST_SELECTED}
          value={draft.fieldOfStudy}
          onChange={(v) => onDraftChange({
            ...draft,
            fieldOfStudy: v,
            fieldOfStudyOther: v === 'Other' ? draft.fieldOfStudyOther : '',
          })}
          error={fieldErrors.fieldOfStudy}
        />
        {draft.fieldOfStudy === 'Other' ? (
          <FlowField fieldKey="fieldOfStudyOther" error={fieldErrors.fieldOfStudyOther} label="Specialization">
            <input
              type="text"
              value={draft.fieldOfStudyOther || ''}
              onChange={(e) => set('fieldOfStudyOther', e.target.value)}
              placeholder="Enter specialization"
              className={`${flowInputCls} ${fieldErrors.fieldOfStudyOther ? flowInputErrorCls : ''}`}
            />
          </FlowField>
        ) : null}
      </div>
    );
  }

  if (stage === EDU_STAGE.STREAM) {
    return (
      <FlowField fieldKey="fieldOfStudy" error={fieldErrors.fieldOfStudy}>
        <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="School stream">
          {SCHOOL_STREAM_OPTIONS.map((opt) => (
            <EducationPill
              key={opt}
              label={opt}
              selected={draft.fieldOfStudy === opt}
              onSelect={() => onDraftChange({
                ...draft,
                fieldOfStudy: opt,
                fieldOfStudyOther: opt === 'Other' ? draft.fieldOfStudyOther : '',
              })}
            />
          ))}
        </div>
        {draft.fieldOfStudy === 'Other' ? (
          <div className="mt-3">
            <input
              type="text"
              value={draft.fieldOfStudyOther || ''}
              onChange={(e) => set('fieldOfStudyOther', e.target.value)}
              placeholder="Enter stream"
              className={`${flowInputCls} ${fieldErrors.fieldOfStudyOther ? flowInputErrorCls : ''}`}
            />
            {fieldErrors.fieldOfStudyOther ? (
              <p className="mt-1.5 text-[13px] text-[#DC2626]" role="alert">{fieldErrors.fieldOfStudyOther}</p>
            ) : null}
          </div>
        ) : null}
      </FlowField>
    );
  }

  if (stage === EDU_STAGE.INSTITUTION) {
    return (
      <FlowField fieldKey="collegeName" error={fieldErrors.collegeName}>
        <CompanyAutocomplete
          value={draft.collegeName || ''}
          domain={draft.collegeDomain || ''}
          logoUrl={draft.collegeLogoUrl || ''}
          error={fieldErrors.collegeName}
          placeholder={INSTITUTION_WEBSITE_HINT}
          ariaLabel="College, institute, university, or board"
          resultsLabel="Select an institution"
          onChange={(name, meta) => onDraftChange({
            ...draft,
            collegeName: name,
            collegeDomain: meta?.domain || '',
            collegeLogoUrl: meta?.logoUrl || '',
          })}
        />
      </FlowField>
    );
  }

  return null;
}
