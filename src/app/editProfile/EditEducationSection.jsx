import { useMemo, useState } from 'react';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import { LocationSelect } from '../components/LocationSelect';
import {
  EducationPill,
  SearchableOptionList,
} from '../auth/signup/SignupEducationFlow';
import {
  EDUCATION_LEVEL_OPTIONS,
  EDUCATION_SPECIALIZATION_OPTIONS,
  EDUCATION_SPECIALIZATION_MOST_SELECTED,
  SCHOOL_STREAM_OPTIONS,
  MAX_EDUCATIONS,
  degreesForLevel,
  isSchoolLevel,
  mostSelectedDegreesForLevel,
} from '../../config/educationOptions';
import { EMPTY_EDUCATION } from './profileFormMappers';
import { educationSummary } from './editProfileHelpers';

const inputCls = 'w-full min-h-[54px] box-border py-3 px-4 rounded-2xl border border-[#E5E7EB] dark:border-border text-base text-foreground placeholder:text-[#9CA3AF] dark:placeholder:text-muted-foreground bg-[#F8F9FB] dark:bg-muted focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/10 transition-all';

function Label({ children }) {
  return <label className="block text-[15px] font-semibold text-[#374151] dark:text-muted-foreground mb-2">{children}</label>;
}

function CollapsibleFormSection({ title, summary, defaultOpen = false, done = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`rounded-2xl border ${open ? 'border-[#6B1428]/30 dark:border-[#E8D5A3]/30 overflow-visible' : 'border-[#E5E7EB] dark:border-border overflow-hidden'} bg-[#FAFAFA] dark:bg-card`}>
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

function EducationEntryForm({ edu, idx, educationsLength, setEdu, onRemove }) {
  const school = isSchoolLevel(edu.level);
  const degreeOptions = useMemo(() => degreesForLevel(edu.level), [edu.level]);
  const mostDegrees = useMemo(() => mostSelectedDegreesForLevel(edu.level), [edu.level]);

  return (
    <CollapsibleFormSection
      title={`Education ${idx + 1}`}
      summary={educationSummary(edu)}
      defaultOpen={idx === educationsLength - 1}
      done={Boolean(edu.level || edu.collegeName)}
    >
      <div className="pt-3 space-y-5">
        {educationsLength > 1 ? (
          <div className="flex justify-end -mt-1">
            <button
              type="button"
              onClick={onRemove}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"
              aria-label={`Remove education ${idx + 1}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ) : null}

        <div>
          <Label>Highest qualification</Label>
          <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Highest qualification">
            {EDUCATION_LEVEL_OPTIONS.map((opt) => (
              <EducationPill
                key={opt}
                label={opt}
                selected={edu.level === opt}
                onSelect={() => setEdu(idx, {
                  ...EMPTY_EDUCATION,
                  level: opt,
                  collegeName: edu.collegeName,
                  collegeCity: edu.collegeCity,
                  collegeCityOther: edu.collegeCityOther,
                  collegeState: edu.collegeState,
                  collegeStateOther: edu.collegeStateOther,
                  collegeCountry: edu.collegeCountry,
                  collegeCountryOther: edu.collegeCountryOther,
                })}
              />
            ))}
          </div>
        </div>

        {edu.level && school ? (
          <div>
            <Label>Stream</Label>
            <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="School stream">
              {SCHOOL_STREAM_OPTIONS.map((opt) => (
                <EducationPill
                  key={opt}
                  label={opt}
                  selected={edu.fieldOfStudy === opt}
                  onSelect={() => setEdu(idx, {
                    fieldOfStudy: opt,
                    fieldOfStudyOther: opt === 'Other' ? (edu.fieldOfStudyOther || '') : '',
                  })}
                />
              ))}
            </div>
            {edu.fieldOfStudy === 'Other' ? (
              <input
                type="text"
                value={edu.fieldOfStudyOther || ''}
                onChange={(e) => setEdu(idx, 'fieldOfStudyOther', e.target.value)}
                placeholder="Enter stream"
                className={`${inputCls} mt-2`}
              />
            ) : null}
          </div>
        ) : null}

        {edu.level && !school ? (
          <>
            <div>
              <Label>Degree</Label>
              <SearchableOptionList
                options={degreeOptions}
                mostSelected={mostDegrees}
                value={edu.degreeType}
                onChange={(v) => setEdu(idx, {
                  degreeType: v,
                  degreeTypeOther: v === 'Other' ? (edu.degreeTypeOther || '') : '',
                })}
                searchPlaceholder="Search degree"
                inputClassName={inputCls}
                listClassName="max-h-[220px]"
              />
              {edu.degreeType === 'Other' ? (
                <input
                  type="text"
                  value={edu.degreeTypeOther || ''}
                  onChange={(e) => setEdu(idx, 'degreeTypeOther', e.target.value)}
                  placeholder="Enter degree name"
                  className={`${inputCls} mt-2`}
                />
              ) : null}
            </div>
            <div>
              <Label>Specialization</Label>
              <SearchableOptionList
                options={EDUCATION_SPECIALIZATION_OPTIONS}
                mostSelected={EDUCATION_SPECIALIZATION_MOST_SELECTED}
                value={edu.fieldOfStudy}
                onChange={(v) => setEdu(idx, {
                  fieldOfStudy: v,
                  fieldOfStudyOther: v === 'Other' ? (edu.fieldOfStudyOther || '') : '',
                })}
                searchPlaceholder="Search specialization"
                inputClassName={inputCls}
                listClassName="max-h-[220px]"
              />
              {edu.fieldOfStudy === 'Other' ? (
                <input
                  type="text"
                  value={edu.fieldOfStudyOther || ''}
                  onChange={(e) => setEdu(idx, 'fieldOfStudyOther', e.target.value)}
                  placeholder="Enter specialization"
                  className={`${inputCls} mt-2`}
                />
              ) : null}
            </div>
          </>
        ) : null}

        {edu.level ? (
          <>
            <div>
              <Label>College / Institute / University / Board</Label>
              <input
                type="text"
                value={edu.collegeName || ''}
                onChange={(e) => setEdu(idx, 'collegeName', e.target.value)}
                placeholder={school ? 'e.g. Fergusson Junior College' : 'e.g. COEP / Pune University'}
                className={inputCls}
              />
            </div>
            <div>
              <Label>{school ? 'School location' : 'College location'}</Label>
              <LocationSelect
                prefix="college"
                values={edu}
                onChange={(field, value) => setEdu(idx, field, value)}
              />
            </div>
          </>
        ) : null}
      </div>
    </CollapsibleFormSection>
  );
}

/**
 * Edit Profile education — signup-style level / degree / specialization (or stream),
 * plus institution free-text and location. No year / CGPA / separate university.
 */
export function EditEducationSection({ educations, setEducations }) {
  const setEdu = (i, keyOrPatch, value) => {
    setEducations((prev) => prev.map((row, j) => {
      if (j !== i) return row;
      if (typeof keyOrPatch === 'object' && keyOrPatch !== null) {
        return { ...row, ...keyOrPatch };
      }
      return { ...row, [keyOrPatch]: value };
    }));
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-semibold text-[#4A0D1C] dark:text-foreground">Education history</p>
        <button
          type="button"
          disabled={educations.length >= MAX_EDUCATIONS}
          onClick={() => setEducations((p) => (
            p.length >= MAX_EDUCATIONS ? p : [...p, { ...EMPTY_EDUCATION }]
          ))}
          className="flex items-center gap-1.5 text-sm font-semibold text-[#6B1428] bg-[#FDF8F3] border border-[#F5E6D3] hover:bg-[#F5E6D3] px-3 py-2 rounded-xl transition-colors disabled:opacity-40 disabled:pointer-events-none"
        >
          <Plus className="w-4 h-4" /> Add
        </button>
      </div>
      <div className="space-y-2">
        {educations.map((edu, idx) => (
          <EducationEntryForm
            key={idx}
            edu={edu}
            idx={idx}
            educationsLength={educations.length}
            setEdu={setEdu}
            onRemove={() => setEducations((p) => p.filter((_, j) => j !== idx))}
          />
        ))}
      </div>
    </div>
  );
}
