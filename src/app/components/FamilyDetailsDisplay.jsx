import { formatPersonName } from '../../config/constants';

const RELATIVE_SECTIONS = [
  { key: 'KAKA', label: 'Kaka (Paternal Uncle)' },
  { key: 'MAMA', label: 'Mama (Maternal Uncle)' },
  { key: 'FUVA', label: "Fuva (Paternal Aunt's Husband)" },
  { key: 'MAVSA', label: "Mavsa (Maternal Aunt's Husband)" },
  { key: 'CUSTOM', label: 'Other Relative' },
];

function displayValue(value) {
  const clean = String(value ?? '').trim();
  return clean || '—';
}

function PersonField({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-xs text-[#9CA3AF]">{label}</p>
      <p className="break-words text-sm font-medium leading-snug text-[#1A1A1A] dark:text-[#e8e9f3]">
        {displayValue(value)}
      </p>
    </div>
  );
}

function PersonCard({ heading, person, mobileLabel = 'Mobile', status = null }) {
  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] p-3 dark:border-[#2d3148] dark:bg-[#252a3f]">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-sm text-[#9CA3AF]">{heading}</p>
        {status}
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-2">
        <PersonField
          label="Name"
          value={formatPersonName(person.title, person.name, person.isDeceased)}
        />
        <PersonField label="Occupation" value={person.occupation} />
        <PersonField label="City" value={person.city} />
        <PersonField
          label={mobileLabel}
          value={person.isDeceased ? 'Not applicable' : person.mobile}
        />
        {'education' in person && <PersonField label="Education" value={person.education} />}
      </div>
    </div>
  );
}

function siblingTypeLabel(sibling) {
  if (sibling.typeLabel) return sibling.typeLabel;
  if (String(sibling.type || '').toUpperCase() === 'SISTER') return 'Sister';
  if (String(sibling.type || '').toUpperCase() === 'BROTHER') return 'Brother';
  return 'Sibling';
}

function hasPersonDetails(person) {
  return Object.values(person).some((value) => value !== '' && value !== null && value !== undefined && value !== false);
}

export function SiblingDetailsCards({ siblings = [], className = '' }) {
  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      {siblings.map((sibling, index) => {
        const spouse = {
          title: sibling.spouseTitle,
          name: sibling.spouseName,
          occupation: sibling.spouseOccupation,
          city: sibling.spouseCity,
          mobile: sibling.spouseMobile,
          education: sibling.spouseEducation,
          isDeceased: sibling.spouseIsDeceased,
        };
        const fatherInLaw = {
          title: sibling.filTitle,
          name: sibling.filName,
          occupation: sibling.filOccupation,
          city: sibling.filCity,
          mobile: sibling.filMobile,
          isDeceased: sibling.filIsDeceased,
        };
        const showSpouse = Boolean(sibling.isMarried) || hasPersonDetails(spouse);
        const showFatherInLaw = hasPersonDetails(fatherInLaw);
        return (
          <div key={sibling.id || `${sibling.name || 'sibling'}-${index}`} className="flex flex-col gap-2">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <PersonCard
                heading={siblingTypeLabel(sibling)}
                person={sibling}
                status={(
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    sibling.isMarried
                      ? 'bg-green-50 text-green-700 dark:bg-[#163227] dark:text-[#86EFAC]'
                      : 'border border-[#E5E7EB] bg-white text-[#6B7280] dark:border-[#2d3148] dark:bg-[#1c1f2e] dark:text-[#9CA3AF]'
                  }`}>
                    {sibling.isMarried ? 'Married' : 'Unmarried'}
                  </span>
                )}
              />
              {showSpouse && <PersonCard heading="Spouse" person={spouse} />}
            </div>
            {showFatherInLaw && <PersonCard heading="Father-in-law" person={fatherInLaw} />}
          </div>
        );
      })}
    </div>
  );
}

export function RelativeDetailsCards({ relatives = [], className = '' }) {
  const ordered = RELATIVE_SECTIONS.flatMap((section) => relatives
    .filter((relative) => String(relative.category || 'CUSTOM').toUpperCase() === section.key)
    .map((relative) => ({ relative, section })));

  return (
    <div className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${className}`}>
      {ordered.map(({ relative, section }, index) => (
        <PersonCard
          key={relative.id || `${section.key}-${relative.name || index}-${index}`}
          heading={section.key === 'CUSTOM' && relative.customRelation
            ? `${section.label} · ${relative.customRelation}`
            : section.label}
          person={relative}
        />
      ))}
    </div>
  );
}
