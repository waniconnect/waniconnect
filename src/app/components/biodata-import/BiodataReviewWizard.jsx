import { useMemo, useState } from 'react';
import {
  AlertTriangle, Check, ChevronDown, ChevronRight, Eye, Sparkles, Users,
} from 'lucide-react';
import { CityAutocomplete } from '../CityAutocomplete';
import { locationCompanions } from './biodataImportUtils';
import { hydrateProfileCollections } from '../../editProfile/profileFormMappers';

export const BIODATA_REVIEW_STEPS = [
  { id: 1, label: 'Personal', short: 'Personal' },
  { id: 2, label: 'Career & Education', short: 'Career' },
  { id: 3, label: 'Family', short: 'Family' },
];

const inputCls = 'min-h-11 w-full rounded-xl border border-[#DCCFC5] bg-white px-3 py-2.5 text-[15px] text-[#1A1A1A] outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/10 dark:border-[#3a3d5c] dark:bg-[#202334] dark:text-[#e8e9f3]';
const inputDenseCls = 'min-h-10 w-full rounded-lg border border-[#DCCFC5] bg-white px-2.5 py-2 text-[15px] text-[#1A1A1A] outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/10 dark:border-[#3a3d5c] dark:bg-[#202334] dark:text-[#e8e9f3]';

const RELATIVE_SECTION_META = [
  { category: 'KAKA', title: 'Kaka (Paternal Uncle)', short: 'Kaka' },
  { category: 'MAMA', title: 'Mama (Maternal Uncle)', short: 'Mama' },
  { category: 'FUVA', title: "Fuva (Father's Sister's Husband)", short: 'Fuva' },
  { category: 'MAVSA', title: "Mavsa (Mother's Sister's Husband)", short: 'Mavsa' },
  { category: 'CUSTOM', title: 'Other Relatives', short: 'Other' },
];

const TITLE_OPTIONS = ['Mr.', 'Ms.', 'Mrs.', 'Chi.', 'Ku.', 'Shri. ', 'Smt. ', 'Dr.', 'Er.', 'Ar.', 'Prof.', 'Late.'];
const SIBLING_TYPE_OPTIONS = ['BROTHER', 'SISTER'];
const RELATIVE_CATEGORY_OPTIONS = ['KAKA', 'MAMA', 'FUVA', 'MAVSA', 'CUSTOM'];

/** Edit Profile field sets — always shown once a person/section appears, even if OCR left them blank. */
const PARENT_FIELD_SUFFIXES = [
  { key: 'IsDeceased', label: 'is deceased', control: 'toggle', valueType: 'boolean' },
  { key: 'Title', label: 'title', control: 'select', valueType: 'string', options: TITLE_OPTIONS },
  { key: 'Name', label: 'name', control: 'text', valueType: 'string' },
  { key: 'Occupation', label: 'occupation', control: 'text', valueType: 'string' },
  { key: 'Mobile', label: 'mobile', control: 'phone', valueType: 'phone' },
  { key: 'City', label: 'city', control: 'text', valueType: 'string' },
];

const RELATIVE_FIELD_TEMPLATES = [
  { suffix: 'isDeceased', label: 'is deceased', control: 'toggle', valueType: 'boolean' },
  { suffix: 'title', label: 'title', control: 'select', valueType: 'string', options: TITLE_OPTIONS },
  { suffix: 'name', label: 'name', control: 'text', valueType: 'string' },
  { suffix: 'occupation', label: 'occupation', control: 'text', valueType: 'string' },
  { suffix: 'mobile', label: 'mobile', control: 'phone', valueType: 'phone' },
  { suffix: 'city', label: 'city', control: 'text', valueType: 'string' },
];

const SIBLING_FIELD_TEMPLATES = [
  { suffix: 'type', label: 'Sibling type', control: 'button-group', valueType: 'string', options: SIBLING_TYPE_OPTIONS },
  ...RELATIVE_FIELD_TEMPLATES,
  { suffix: 'education', label: 'Sibling education', control: 'text', valueType: 'string' },
  { suffix: 'isMarried', label: 'Sibling is married', control: 'toggle', valueType: 'boolean' },
  { suffix: 'spouseIsDeceased', label: 'Spouse is deceased', control: 'toggle', valueType: 'boolean' },
  { suffix: 'spouseTitle', label: 'Spouse title', control: 'select', valueType: 'string', options: TITLE_OPTIONS },
  { suffix: 'spouseName', label: 'Spouse name', control: 'text', valueType: 'string' },
  { suffix: 'spouseOccupation', label: 'Spouse occupation', control: 'text', valueType: 'string' },
  { suffix: 'spouseMobile', label: 'Spouse mobile', control: 'phone', valueType: 'phone' },
  { suffix: 'spouseCity', label: 'Spouse city', control: 'text', valueType: 'string' },
  { suffix: 'spouseEducation', label: 'Spouse education', control: 'text', valueType: 'string' },
  { suffix: 'filIsDeceased', label: 'Father-in-law is deceased', control: 'toggle', valueType: 'boolean' },
  { suffix: 'filTitle', label: 'Father-in-law title', control: 'select', valueType: 'string', options: TITLE_OPTIONS },
  { suffix: 'filName', label: 'Father-in-law name', control: 'text', valueType: 'string' },
  { suffix: 'filOccupation', label: 'Father-in-law occupation', control: 'text', valueType: 'string' },
  { suffix: 'filMobile', label: 'Father-in-law mobile', control: 'phone', valueType: 'phone' },
  { suffix: 'filCity', label: 'Father-in-law city', control: 'text', valueType: 'string' },
];

const LOOKS_LIKE_EDUCATION = /\b(?:M\.?\s*E\.?|M\.?\s*Tech\.?|B\.?\s*Tech\.?|B\.?\s*E\.?|B\.?\s*H\.?\s*M\.?\s*S\.?|B\.?\s*Sc\.?|M\.?\s*Sc\.?|M\.?\s*D\.?|MBA|DMLT|E\s*&\s*TC|E\s*&\s*C|Civil|Mechanical|Electronics|Engg|Engineering)\b/i;

function looksLikeEducation(value) {
  const text = String(value || '').trim();
  return Boolean(text) && LOOKS_LIKE_EDUCATION.test(text) && text.length <= 80;
}

function blankProposal({ path, label, group, control = 'text', valueType = 'string', options = [] }) {
  return {
    path,
    label,
    section: 4,
    group,
    control,
    valueType,
    options,
    value: valueType === 'boolean' ? 'false' : '',
    currentValue: null,
    confidence: 0,
    sourceText: '',
    placeholder: true,
  };
}

function fillParentFields(prefix, label, group, fields) {
  const byPath = new Map(fields.map((field) => [field.path, { ...field }]));
  const nameField = byPath.get(`${prefix}Name`);
  const titlePath = `${prefix}Title`;
  if (nameField && !String(byPath.get(titlePath)?.value || '').trim()) {
    const inferred = inferHonorificTitleFromText(`${nameField.sourceText || ''} ${nameField.value || ''}`);
    if (inferred) {
      byPath.set(titlePath, {
        ...(byPath.get(titlePath) || blankProposal({
          path: titlePath,
          label: `${label} title`,
          group,
          control: 'select',
          options: TITLE_OPTIONS,
        })),
        value: inferred,
        confidence: Math.max(nameField.confidence || 0, 0.9),
        sourceText: nameField.sourceText,
        placeholder: false,
      });
    }
  }
  return PARENT_FIELD_SUFFIXES.map((template) => {
    const path = `${prefix}${template.key}`;
    return byPath.get(path) || blankProposal({
      path,
      label: `${label} ${template.label}`,
      group,
      control: template.control,
      valueType: template.valueType,
      options: template.options || [],
    });
  });
}

function inferHonorificTitleFromText(text = '') {
  const trimmed = String(text || '').trim();
  if (!trimmed) return undefined;
  if (/(?:^|[\s:.\-–—])(?:कै\.?|Late\.?)\b/i.test(trimmed) || /^कै\.?/.test(trimmed)) return 'Late.';
  if (/(?:डॉ\.?\s*सौ\.?|Dr\.?\s*(?:Mrs|Smt)\.?)/i.test(trimmed)) return 'Dr.';
  if (/(?:^|[\s:.\-–—])(?:सौ\.?|Smt\.?|Mrs\.?)\b/i.test(trimmed) || /सौ\./.test(trimmed)) return 'Smt. ';
  if (/(?:^|[\s:.\-–—])(?:कु\.?|Ku\.?|Ms\.?)\b/i.test(trimmed)) return 'Ku.';
  if (/(?:^|[\s:.\-–—])(?:चि\.?|Chi\.?)\b/i.test(trimmed)) return 'Chi.';
  if (/(?:^|[\s:.\-–—])(?:इंजी\.?\s*)?(?:श्री\.?|Shri\.?|Mr\.?)\b/i.test(trimmed) || /श्री\./.test(trimmed)) return 'Shri. ';
  if (/(?:^|[\s:.\-–—])(?:डॉ\.?|Dr\.?)\b/i.test(trimmed)) return 'Dr.';
  if (/(?:^|[\s:.\-–—])(?:इंजी\.?|Er\.?|Eng(?:r|ineer)?\.?)\b/i.test(trimmed)) return 'Er.';
  return undefined;
}

function fillCollectionPersonFields(prefix, templates, group, personLabel, fields) {
  const byPath = new Map(fields.map((field) => [field.path, { ...field }]));

  const nameField = byPath.get(`${prefix}name`);
  const titlePath = `${prefix}title`;
  if (nameField && !String(byPath.get(titlePath)?.value || '').trim()) {
    const inferred = inferHonorificTitleFromText(`${nameField.sourceText || ''} ${nameField.value || ''}`);
    if (inferred) {
      byPath.set(titlePath, {
        ...(byPath.get(titlePath) || blankProposal({
          path: titlePath,
          label: `${personLabel} title`,
          group,
          control: 'select',
          options: TITLE_OPTIONS,
        })),
        value: inferred,
        confidence: Math.max(nameField.confidence || 0, 0.9),
        sourceText: nameField.sourceText,
        placeholder: false,
      });
    }
  }
  const spouseName = byPath.get(`${prefix}spouseName`);
  const spouseTitlePath = `${prefix}spouseTitle`;
  if (spouseName && !String(byPath.get(spouseTitlePath)?.value || '').trim()) {
    const inferred = inferHonorificTitleFromText(`${spouseName.sourceText || ''} ${spouseName.value || ''}`);
    if (inferred) {
      byPath.set(spouseTitlePath, {
        ...(byPath.get(spouseTitlePath) || blankProposal({
          path: spouseTitlePath,
          label: 'Spouse title',
          group,
          control: 'select',
          options: TITLE_OPTIONS,
        })),
        value: inferred,
        confidence: Math.max(spouseName.confidence || 0, 0.9),
        sourceText: spouseName.sourceText,
        placeholder: false,
      });
    }
  }

  // Recover education wrongly mapped into city (common OCR mistake for "M.E. (E & TC)").
  const cityPath = `${prefix}city`;
  const educationPath = `${prefix}education`;
  const spouseCityPath = `${prefix}spouseCity`;
  const spouseEducationPath = `${prefix}spouseEducation`;
  const city = byPath.get(cityPath);
  const education = byPath.get(educationPath);
  if (city && looksLikeEducation(city.value) && !String(education?.value || '').trim()) {
    byPath.set(educationPath, {
      ...(education || blankProposal({ path: educationPath, label: `${personLabel} education`, group })),
      value: city.value,
      confidence: city.confidence,
      sourceText: city.sourceText,
      placeholder: false,
    });
    byPath.set(cityPath, {
      ...city,
      value: '',
      discardedValue: city.value,
      confidence: 0,
      sourceText: '',
      placeholder: true,
    });
  }
  const spouseCity = byPath.get(spouseCityPath);
  const spouseEducation = byPath.get(spouseEducationPath);
  if (spouseCity && looksLikeEducation(spouseCity.value) && !String(spouseEducation?.value || '').trim()) {
    byPath.set(spouseEducationPath, {
      ...(spouseEducation || blankProposal({ path: spouseEducationPath, label: 'Spouse education', group })),
      value: spouseCity.value,
      confidence: spouseCity.confidence,
      sourceText: spouseCity.sourceText,
      placeholder: false,
    });
    byPath.set(spouseCityPath, {
      ...spouseCity,
      value: '',
      discardedValue: spouseCity.value,
      confidence: 0,
      sourceText: '',
      placeholder: true,
    });
  }

  return templates.map((template) => {
    const path = `${prefix}${template.suffix}`;
    return byPath.get(path) || blankProposal({
      path,
      label: template.label.startsWith('Sibling') || template.label.startsWith('Spouse') || template.label.startsWith('Father')
        ? template.label
        : `${personLabel} ${template.label}`,
      group,
      control: template.control,
      valueType: template.valueType,
      options: template.options || [],
    });
  });
}

function proposalHasUsableValue(proposal, values) {
  const raw = fieldDisplayValue(proposal, values);
  if (proposal.placeholder) {
    if (proposal.valueType === 'boolean' || proposal.control === 'toggle') return false;
    return String(raw ?? '').trim() !== '';
  }
  if (proposal.valueType === 'boolean' || proposal.control === 'toggle') {
    return raw === true || raw === false || raw === 'true' || raw === 'false';
  }
  return String(raw ?? '').trim() !== '';
}

function fieldDisplayValue(proposal, values) {
  const live = values?.[proposal.path];
  if (proposal.discardedValue != null && live === proposal.discardedValue) return proposal.value;
  if (live !== undefined) return live;
  return proposal.value;
}

const parseList = (value) => String(value || '')
  .split(/[,;|]/)
  .map((item) => item.trim())
  .filter(Boolean);
const optionLabel = (option) => ({
  BROTHER: 'Brother',
  SISTER: 'Sister',
  KAKA: 'Kaka',
  MAMA: 'Mama',
  FUVA: 'Fuva',
  MAVSA: 'Mavsa',
  CUSTOM: 'Other',
}[option] || option);

function collectionIdentity(path) {
  const match = path.match(/^([a-zA-Z]+)\[(\d+)]\./);
  return match ? { root: match[1], index: Number(match[2]), key: `${match[1]}:${match[2]}` } : null;
}

function sortPersonFields(fields) {
  const rank = (path) => {
    if (path.endsWith('.type') || path.endsWith('.category')) return 0;
    if (path.endsWith('.customRelation')) return 1;
    if (path.endsWith('IsDeceased') || path.endsWith('.isDeceased')) return 2;
    if (path.endsWith('Title') || path.endsWith('.title')) return 3;
    if (path.endsWith('Name') || path.endsWith('.name')) return 4;
    if (path.endsWith('Occupation') || path.endsWith('.occupation')) return 5;
    if (path.endsWith('Mobile') || path.endsWith('.mobile')) return 6;
    if (path.endsWith('City') || path.endsWith('.city')) return 7;
    if (path.endsWith('.education') || path.endsWith('Education')) return 8;
    if (path.endsWith('.isMarried')) return 9;
    if (path.includes('.spouse')) return 10;
    if (path.includes('.fil')) return 11;
    return 20;
  };
  return [...fields].sort((a, b) => rank(a.path) - rank(b.path));
}

function compactFieldLabel(proposal) {
  let label = String(proposal.label || '');
  const path = proposal.path || '';
  if (/\.spouse|spouse/i.test(path) || /^Spouse\b/i.test(label)) {
    label = label.replace(/^Sibling\s+/i, '');
    if (/^title$/i.test(label)) return 'Spouse title';
    if (/^name$/i.test(label) || /^full name$/i.test(label)) return 'Spouse name';
    if (/^education$/i.test(label)) return 'Spouse education';
    if (/^city$/i.test(label)) return 'Spouse city';
    if (/^mobile$/i.test(label)) return 'Spouse mobile';
    if (/^occupation$/i.test(label)) return 'Spouse occupation';
    if (/deceased/i.test(label)) return 'Spouse deceased';
    return label;
  }
  if (/\.fil|father-in-law/i.test(path) || /^Father-in-law\b/i.test(label)) {
    label = label.replace(/^Sibling\s+/i, '');
    if (/^title$/i.test(label)) return 'Father-in-law title';
    if (/^name$/i.test(label) || /^full name$/i.test(label)) return 'Father-in-law name';
    if (/^city$/i.test(label)) return 'Father-in-law city';
    if (/^mobile$/i.test(label)) return 'Father-in-law mobile';
    if (/^occupation$/i.test(label)) return 'Father-in-law occupation';
    if (/deceased/i.test(label)) return 'Father-in-law deceased';
    return label;
  }
  label = label
    .replace(/^(Father|Mother|Paternal grandfather|Maternal grandfather|Sibling|Relative)\s+/i, '')
    .replace(/^is deceased$/i, 'Deceased')
    .replace(/^Relationship category$/i, 'Relationship')
    .replace(/^Sibling education$/i, 'Education')
    .trim();
  if (/^name$/i.test(label)) return 'Full name';
  if (/^title$/i.test(label)) return 'Title';
  if (/^mobile$/i.test(label)) return 'Mobile';
  if (/^city$/i.test(label)) return 'City';
  if (/^occupation$/i.test(label)) return 'Occupation';
  if (/^education$/i.test(label)) return 'Education';
  if (/^type$/i.test(label) || /^sibling type$/i.test(label)) return 'Brother / Sister';
  if (/^is married$/i.test(label) || /^sibling is married$/i.test(label)) return 'Married';
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function denseFieldClass(path) {
  if (/IsDeceased|\.isDeceased|\.isMarried/.test(path)) {
    return 'col-span-12 sm:col-span-6';
  }
  if (/Title$|\.title$|\.type$|\.category$/.test(path)) {
    return 'col-span-12 sm:col-span-4';
  }
  if (/Name$|\.name$|occupation|Occupation|about|expectations/.test(path)) {
    return 'col-span-12 sm:col-span-8';
  }
  return 'col-span-12 sm:col-span-6';
}

/** Sliding switch — clearer than a radio-looking Yes/No pill. */
function ToggleSwitch({ enabled, onToggle, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label={label}
      onClick={onToggle}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors ${
        enabled ? 'bg-[#6B1428]' : 'bg-[#D1D5DB] dark:bg-[#3a3d5c]'
      }`}
    >
      <span
        className={`size-6 rounded-full bg-white shadow transition-transform ${
          enabled ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

function personCardTitle(fields, values, fallback) {
  const nameField = fields.find((field) => /(?:\.name|Name)$/.test(field.path) && !/\.(spouse|fil)/.test(field.path));
  const typeField = fields.find((field) => field.path.endsWith('.type'));
  const name = nameField ? String(values[nameField.path] ?? nameField.value ?? '').trim() : '';
  const type = typeField ? optionLabel(values[typeField.path] ?? typeField.value) : '';
  if (name && type) return `${type}: ${name}`;
  if (name) return name;
  if (type) return `${type} ${fallback}`;
  return fallback;
}

function FieldControl({ proposal, value, onChange, onLocationChange, compact = false }) {
  const options = proposal.options || [];
  const type = proposal.valueType;
  const [chipInput, setChipInput] = useState('');
  const fieldClass = compact ? inputDenseCls : inputCls;

  if (proposal.control === 'location') {
    return (
      <CityAutocomplete
        value={value || ''}
        ariaLabel={proposal.label}
        onClear={() => onChange(proposal.path, '')}
        onSelect={(location) => {
          onChange(proposal.path, location.city);
          onLocationChange?.(proposal.path, location);
          const companions = locationCompanions(proposal.path);
          if (companions.state) onChange(companions.state, location.state);
          if (companions.country) onChange(companions.country, location.country);
        }}
      />
    );
  }

  if (type === 'boolean' || proposal.control === 'toggle') {
    const enabled = String(value) === 'true';
    return (
      <div className="flex items-center gap-2.5">
        <ToggleSwitch
          enabled={enabled}
          label={proposal.label}
          onToggle={() => onChange(proposal.path, enabled ? 'false' : 'true')}
        />
        <span className={`text-sm font-semibold ${enabled ? 'text-[#6B1428]' : 'text-[#6B7280]'}`}>
          {enabled ? 'Yes' : 'No'}
        </span>
      </div>
    );
  }

  if (proposal.control === 'button-group' && options.length) {
    return (
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onChange(proposal.path, option)}
            className={`min-h-10 rounded-lg border px-3 text-sm font-semibold ${
              value === option
                ? 'border-[#6B1428] bg-[#F8ECEF] text-[#6B1428] dark:text-[#E8D5A3]'
                : 'border-[#D1D5DB] text-[#6B7280] dark:border-[#3a3d5c]'
            }`}
          >
            {optionLabel(option)}
          </button>
        ))}
      </div>
    );
  }

  if (proposal.control === 'chips' && !options.length) {
    const chips = parseList(value);
    const addChip = () => {
      const next = chipInput.trim();
      if (!next || chips.includes(next)) return;
      onChange(proposal.path, [...chips, next].join(', '));
      setChipInput('');
    };
    return (
      <div>
        <div className="mb-1.5 flex flex-wrap gap-1.5">
          {chips.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => onChange(proposal.path, chips.filter((item) => item !== chip).join(', '))}
              className="rounded-full bg-[#F8ECEF] px-2.5 py-1 text-xs font-semibold text-[#6B1428] dark:bg-[#2a1d26] dark:text-[#E8D5A3]"
              title={`Remove ${chip}`}
            >
              {chip} ×
            </button>
          ))}
        </div>
        <input
          className={fieldClass}
          aria-label={`Add ${proposal.label}`}
          value={chipInput}
          placeholder="Type a value and press Enter"
          onChange={(event) => setChipInput(event.target.value)}
          onBlur={addChip}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              addChip();
            }
          }}
        />
      </div>
    );
  }

  if ((proposal.control === 'multi-select' || proposal.control === 'chips') && options.length) {
    const selectedOptions = new Set(parseList(value));
    return (
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => {
              if (selectedOptions.has(option)) selectedOptions.delete(option);
              else selectedOptions.add(option);
              onChange(proposal.path, [...selectedOptions].join(', '));
            }}
            className={`min-h-9 rounded-full border px-3 text-xs font-semibold ${
              selectedOptions.has(option)
                ? 'border-[#6B1428] bg-[#6B1428] text-white'
                : 'border-[#D1D5DB] text-[#6B7280] dark:border-[#3a3d5c]'
            }`}
          >
            {selectedOptions.has(option) && <Check className="mr-1 inline size-3" />}
            {optionLabel(option)}
          </button>
        ))}
      </div>
    );
  }

  if (proposal.control === 'select' && options.length) {
    return (
      <select aria-label={proposal.label} className={fieldClass} value={value || ''} onChange={(event) => onChange(proposal.path, event.target.value)}>
        <option value="">Select</option>
        {options.map((option) => <option key={option} value={option}>{optionLabel(option)}</option>)}
      </select>
    );
  }

  if (proposal.control === 'textarea') {
    return <textarea aria-label={proposal.label} className={`${fieldClass} min-h-20 resize-y`} value={value || ''} onChange={(event) => onChange(proposal.path, event.target.value)} />;
  }

  return (
    <input
      className={fieldClass}
      aria-label={proposal.label}
      type={proposal.control === 'phone' ? 'tel' : proposal.control === 'time' ? 'time' : 'text'}
      value={value || ''}
      onChange={(event) => onChange(proposal.path, event.target.value)}
    />
  );
}

function syncSelectionToggle({ selected, display, path, onChange, onToggle }) {
  // changeValue also updates selection; calling onToggle after it undoes the select in the same click.
  if (selected) {
    onToggle(path);
    return;
  }
  if (display !== '' && display != null) {
    onChange(path, display);
    return;
  }
  onToggle(path);
}

function DetectedField({ proposal, selected, value, onToggle, onChange, onLocationChange, compactLabel = false, dense = false }) {
  const display = value ?? '';
  const changed = !proposal.placeholder
    && String(proposal.currentValue ?? '') !== String(display ?? '')
    && String(display ?? '').trim() !== '';
  const label = compactLabel ? compactFieldLabel(proposal) : proposal.label;
  const isBoolean = proposal.valueType === 'boolean' || proposal.control === 'toggle';

  const keepControl = (
    <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-[#6B5344]" title={selected ? 'Keep this field' : 'Skip this field'}>
      <input
        type="checkbox"
        checked={selected}
        onChange={() => syncSelectionToggle({
          selected,
          display,
          path: proposal.path,
          onChange,
          onToggle,
        })}
        className="size-4 accent-[#6B1428]"
        aria-label={`Keep ${label}`}
      />
      <span className="hidden sm:inline">Keep</span>
    </label>
  );

  const sourceBlock = (proposal.sourceText || proposal.warning) ? (
    <details className="text-[10px] text-[#6B7280]">
      <summary className="flex cursor-pointer list-none items-center gap-1 font-semibold">
        <Eye className="size-3" />
        <span className="sr-only sm:not-sr-only">Source</span>
      </summary>
      {proposal.sourceText && (
        <p className="mt-1 leading-snug">“{proposal.sourceText}” · {Math.round(proposal.confidence * 100)}%</p>
      )}
      {proposal.warning && (
        <p className="mt-1 flex gap-1 text-amber-700 dark:text-amber-300">
          <AlertTriangle className="size-3 shrink-0" />
          {proposal.warning}
        </p>
      )}
    </details>
  ) : null;

  if (dense) {
    if (isBoolean) {
      return (
        <div className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 ${selected ? 'border-[#6B1428]/30 bg-white' : 'border-[#E8DDD4] bg-[#FAF7F4]'} ${denseFieldClass(proposal.path)}`}>
          <div className="flex min-w-0 items-center gap-2">
            {keepControl}
            <span className="truncate text-sm font-semibold text-[#1A1A1A]">{label}</span>
            {changed && <Sparkles className="size-3 shrink-0 text-[#8B2540]" aria-label="Detected" />}
          </div>
          <FieldControl proposal={proposal} value={value} onChange={onChange} onLocationChange={onLocationChange} compact />
        </div>
      );
    }

    return (
      <div className={`rounded-xl border px-3 py-2 ${selected ? 'border-[#6B1428]/30 bg-white' : 'border-[#E8DDD4] bg-[#FAF7F4]'} ${denseFieldClass(proposal.path)}`}>
        <div className="mb-1.5 flex items-center gap-2">
          {keepControl}
          <span className="min-w-0 truncate text-sm font-semibold text-[#1A1A1A]">{label}</span>
          {changed && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#F8ECEF] px-1.5 py-0.5 text-[9px] font-bold text-[#8B2540]">
              <Sparkles className="size-2.5" />
              <span className="hidden xs:inline sm:inline">Detected</span>
            </span>
          )}
          <div className="ml-auto">{sourceBlock}</div>
        </div>
        {proposal.currentValue != null && proposal.currentValue !== '' && (
          <p className="mb-1 truncate text-[10px] text-[#6B7280]">
            Current: {Array.isArray(proposal.currentValue) ? proposal.currentValue.join(', ') : String(proposal.currentValue)}
          </p>
        )}
        <FieldControl proposal={proposal} value={value} onChange={onChange} onLocationChange={onLocationChange} compact />
      </div>
    );
  }

  return (
    <div className={`rounded-2xl border p-4 ${selected ? 'border-[#6B1428]/35 bg-white dark:border-[#E8D5A340] dark:bg-[#1c1f2e]' : 'border-[#E5E7EB] bg-[#FAF7F4] dark:border-[#2d3148] dark:bg-[#181b27]'}`}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-sm font-bold text-[#1A1A1A] dark:text-[#e8e9f3]">{label}</label>
            {changed && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F8ECEF] px-2 py-0.5 text-[10px] font-bold text-[#8B2540] dark:bg-[#2a1d26] dark:text-[#E8D5A3]">
                <Sparkles className="size-3" /> Detected
              </span>
            )}
          </div>
          {proposal.currentValue != null && proposal.currentValue !== '' && (
            <p className="mt-1 text-xs text-[#6B7280]">Current: {Array.isArray(proposal.currentValue) ? proposal.currentValue.join(', ') : String(proposal.currentValue)}</p>
          )}
        </div>
        <label className="flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full px-2 text-sm font-semibold text-[#6B5344]">
          <input
            type="checkbox"
            checked={selected}
            onChange={() => syncSelectionToggle({
              selected,
              display,
              path: proposal.path,
              onChange,
              onToggle,
            })}
            className="size-5 accent-[#6B1428]"
          />
          Keep
        </label>
      </div>
      <div>
        <FieldControl proposal={proposal} value={value} onChange={onChange} onLocationChange={onLocationChange} />
      </div>
      {(proposal.sourceText || proposal.warning) && (
        <details className="mt-3 text-xs text-[#6B7280]">
          <summary className="flex cursor-pointer list-none items-center gap-1 font-semibold"><Eye className="size-3.5" /> View source</summary>
          {proposal.sourceText && <p className="mt-2">“{proposal.sourceText}” · {Math.round(proposal.confidence * 100)}% confidence</p>}
          {proposal.warning && <p className="mt-1 flex gap-1 text-amber-700 dark:text-amber-300"><AlertTriangle className="size-3.5 shrink-0" />{proposal.warning}</p>}
        </details>
      )}
    </div>
  );
}

function ExistingRows({ rows, label }) {
  if (!rows?.length) return null;
  return (
    <div className="mb-3 rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] p-3 dark:border-[#2d3148] dark:bg-[#181b27]">
      <p className="text-xs font-bold uppercase tracking-wide text-[#6B7280]">Already in your profile</p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {rows.map((row, index) => (
          <div key={row.id || index} className="rounded-xl bg-white p-3 text-sm dark:bg-[#202334]">
            <p className="font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">
              {row.degreeType || row.designation || row.businessName || row.name || row.label || row.source || `${label} ${index + 1}`}
            </p>
            <p className="mt-0.5 line-clamp-2 text-xs text-[#6B7280]">
              {[row.fieldOfStudy, row.collegeName, row.companyName, row.occupation, row.city, row.line1, row.customRelation].filter(Boolean).join(' · ') || 'Saved details'}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function shouldHideFamilyField(proposal, values, options = {}) {
  const path = proposal.path;
  if (options.hideCategory && path.endsWith('.category')) return true;
  if (path.endsWith('.customRelation')) {
    const categoryPath = path.replace(/customRelation$/, 'category');
    if (String(values[categoryPath] ?? options.fieldValue?.(categoryPath) ?? '') !== 'CUSTOM') return true;
  }
  const personField = path.match(/^(.*?)(Title|Mobile)$/);
  if (personField) {
    const deceasedPath = `${personField[1]}IsDeceased`;
    const deceasedAlt = `${personField[1]}isDeceased`;
    const deceased = values[deceasedPath] ?? values[deceasedAlt] ?? options.fieldValue?.(deceasedPath) ?? options.fieldValue?.(deceasedAlt);
    if (String(deceased) === 'true') return true;
  }
  const sibling = path.match(/^(siblings\[\d+]\.)(spouse|fil)/);
  if (sibling) {
    const marriedPath = `${sibling[1]}isMarried`;
    const married = values[marriedPath] ?? options.fieldValue?.(marriedPath);
    if (String(married) !== 'true') return true;
  }
  return false;
}

function groupDefaultProposals(active) {
  const groups = new Map();
  for (const proposal of active) {
    const identity = collectionIdentity(proposal.path);
    const key = identity?.key || `scalar:${proposal.group}`;
    const entry = groups.get(key) || {
      key,
      label: identity ? `${proposal.group} ${identity.index + 1}` : proposal.group,
      root: identity?.root,
      fields: [],
    };
    entry.fields.push(proposal);
    groups.set(key, entry);
  }
  return [...groups.values()];
}

/** Family step follows Edit Profile Step 4 order and groups Kakas/Mamas/etc. under one heading. */
function groupFamilyProposals(active, values) {
  const sections = [];
  const used = new Set();

  const take = (predicate) => {
    const fields = active.filter((proposal) => !used.has(proposal.path) && predicate(proposal));
    fields.forEach((proposal) => used.add(proposal.path));
    return fields;
  };

  const pushParent = (id, title, prefix, label) => {
    const detected = take((proposal) => proposal.path.startsWith(prefix) && !proposal.path.startsWith(`${prefix}In`));
    // Only open a parent/grandparent block when OCR found something for them.
    if (!detected.length) return;
    const fields = sortPersonFields(fillParentFields(prefix, label, detected[0]?.group || 'Parents', detected));
    sections.push({ id, type: 'scalar', title, fields });
  };

  // Family type is edited in the profile form; skip it in import review.
  take((proposal) => proposal.path === 'familyType');

  pushParent('father', "Father's Details", 'father', 'Father');
  pushParent('mother', "Mother's Details", 'mother', 'Mother');
  pushParent('paternalGrand', 'Paternal Grandfather', 'paternalGrand', 'Paternal grandfather');
  pushParent('maternalGrand', 'Maternal Grandfather', 'maternalGrand', 'Maternal grandfather');

  const siblingFields = take((proposal) => proposal.path.startsWith('siblings['));
  if (siblingFields.length) {
    const byPerson = new Map();
    for (const proposal of siblingFields) {
      const identity = collectionIdentity(proposal.path);
      const key = identity?.key || proposal.path;
      const entry = byPerson.get(key) || {
        key,
        index: identity?.index ?? 0,
        fields: [],
      };
      entry.fields.push(proposal);
      byPerson.set(key, entry);
    }
    sections.push({
      id: 'siblings',
      type: 'people',
      title: 'Siblings',
      root: 'siblings',
      people: [...byPerson.values()]
        .sort((a, b) => a.index - b.index)
        .map((person, index) => {
          const prefix = `siblings[${person.index}].`;
          const fields = sortPersonFields(
            fillCollectionPersonFields(prefix, SIBLING_FIELD_TEMPLATES, 'Siblings', 'Sibling', person.fields),
          );
          return {
            ...person,
            fields,
            title: personCardTitle(fields, values, `Sibling ${index + 1}`),
          };
        }),
    });
  }

  for (const meta of RELATIVE_SECTION_META) {
    const matching = active.filter((proposal) => {
      if (used.has(proposal.path) || !proposal.path.startsWith('relatives[')) return false;
      const identity = collectionIdentity(proposal.path);
      if (!identity) return false;
      const categoryPath = `relatives[${identity.index}].category`;
      const categoryProposal = active.find((item) => item.path === categoryPath);
      const category = String(values[categoryPath] ?? categoryProposal?.value ?? 'CUSTOM');
      return category === meta.category;
    });
    if (!matching.length) continue;
    matching.forEach((proposal) => used.add(proposal.path));

    const byPerson = new Map();
    for (const proposal of matching) {
      const identity = collectionIdentity(proposal.path);
      const key = identity?.key || proposal.path;
      const entry = byPerson.get(key) || {
        key,
        index: identity?.index ?? 0,
        fields: [],
      };
      entry.fields.push(proposal);
      byPerson.set(key, entry);
    }

    sections.push({
      id: `relative-${meta.category}`,
      type: 'relatives',
      title: meta.title,
      short: meta.short,
      category: meta.category,
      root: 'relatives',
      people: [...byPerson.values()]
        .sort((a, b) => a.index - b.index)
        .map((person, index) => {
          const prefix = `relatives[${person.index}].`;
          const templates = [
            { suffix: 'category', label: 'Relationship category', control: 'select', valueType: 'string', options: RELATIVE_CATEGORY_OPTIONS },
            { suffix: 'customRelation', label: 'Other relationship', control: 'text', valueType: 'string' },
            ...RELATIVE_FIELD_TEMPLATES,
          ];
          const fields = sortPersonFields(
            fillCollectionPersonFields(prefix, templates, 'Extended family', 'Relative', person.fields),
          );
          return {
            ...person,
            fields,
            title: personCardTitle(fields, values, `${meta.short} ${index + 1}`),
          };
        }),
    });
  }

  const leftoverRelatives = take((proposal) => proposal.path.startsWith('relatives['));
  if (leftoverRelatives.length) {
    const byPerson = new Map();
    for (const proposal of leftoverRelatives) {
      const identity = collectionIdentity(proposal.path);
      const key = identity?.key || proposal.path;
      const entry = byPerson.get(key) || { key, index: identity?.index ?? 0, fields: [] };
      entry.fields.push(proposal);
      byPerson.set(key, entry);
    }
    sections.push({
      id: 'relative-leftover',
      type: 'relatives',
      title: 'Other Relatives',
      short: 'Other',
      category: 'CUSTOM',
      root: 'relatives',
      people: [...byPerson.values()]
        .sort((a, b) => a.index - b.index)
        .map((person, index) => {
          const prefix = `relatives[${person.index}].`;
          const templates = [
            { suffix: 'category', label: 'Relationship category', control: 'select', valueType: 'string', options: RELATIVE_CATEGORY_OPTIONS },
            { suffix: 'customRelation', label: 'Other relationship', control: 'text', valueType: 'string' },
            ...RELATIVE_FIELD_TEMPLATES,
          ];
          const fields = sortPersonFields(
            fillCollectionPersonFields(prefix, templates, 'Extended family', 'Relative', person.fields),
          );
          return {
            ...person,
            fields,
            title: personCardTitle(fields, values, `Relative ${index + 1}`),
          };
        }),
    });
  }

  const addressFields = take((proposal) => proposal.path.startsWith('addresses['));
  if (addressFields.length) {
    const byPerson = new Map();
    for (const proposal of addressFields) {
      const identity = collectionIdentity(proposal.path);
      const key = identity?.key || proposal.path;
      const entry = byPerson.get(key) || { key, index: identity?.index ?? 0, fields: [] };
      entry.fields.push(proposal);
      byPerson.set(key, entry);
    }
    sections.push({
      id: 'addresses',
      type: 'people',
      title: 'Addresses',
      root: 'addresses',
      people: [...byPerson.values()]
        .sort((a, b) => a.index - b.index)
        .map((person, index) => {
          const labelField = person.fields.find((field) => field.path.endsWith('.label'));
          const label = labelField ? String(values[labelField.path] ?? labelField.value ?? '').trim() : '';
          return {
            ...person,
            fields: sortPersonFields(person.fields),
            title: label || `Address ${index + 1}`,
          };
        }),
    });
  }

  const leftovers = take(() => true);
  if (leftovers.length) {
    sections.push({
      id: 'other-family',
      type: 'scalar',
      title: 'Other family details',
      fields: sortPersonFields(leftovers),
    });
  }

  return sections;
}

function PersonBundle({
  person,
  selected,
  values,
  onToggle,
  onChange,
  onLocationChange,
  hideCategory = false,
}) {
  const fieldValue = (path) => {
    const proposal = person.fields.find((item) => item.path === path);
    return proposal ? fieldDisplayValue(proposal, values) : values[path];
  };
  const visibleFields = person.fields.filter((proposal) => !shouldHideFamilyField(proposal, values, {
    hideCategory,
    fieldValue,
  }));
  if (!visibleFields.length) return null;
  const supportFields = person.fields.filter((proposal) => (
    hideCategory && proposal.path.endsWith('.category')
  ));
  const usableFields = visibleFields.filter((proposal) => proposalHasUsableValue(proposal, values));
  const selectedCount = visibleFields.filter((proposal) => selected.has(proposal.path)).length;
  const allUsableSelected = usableFields.length > 0
    && usableFields.every((proposal) => selected.has(proposal.path));
  const unresolved = hideCategory === false && visibleFields.some((proposal) => (
    proposal.path.endsWith('.category')
    && fieldDisplayValue(proposal, values) === 'CUSTOM'
    && proposal.warning
  ));

  const coreFields = visibleFields.filter((proposal) => !/\.(spouse|fil)/i.test(proposal.path));
  const spouseFields = visibleFields.filter((proposal) => /\.spouse/i.test(proposal.path));
  const filFields = visibleFields.filter((proposal) => /\.fil/i.test(proposal.path));
  const marriageField = coreFields.find((proposal) => proposal.path.endsWith('.isMarried'));
  const isMarried = marriageField
    ? String(fieldDisplayValue(marriageField, values)) === 'true'
    : spouseFields.some((proposal) => Boolean(String(fieldDisplayValue(proposal, values) || '').trim()));
  const [expanded, setExpanded] = useState(unresolved);

  const renderDenseGrid = (fields) => (
    <div className="grid grid-cols-12 gap-1.5">
      {fields.map((proposal) => (
        <DetectedField
          key={proposal.path}
          proposal={proposal}
          selected={selected.has(proposal.path)}
          value={fieldDisplayValue(proposal, values)}
          onToggle={onToggle}
          onChange={onChange}
          onLocationChange={onLocationChange}
          compactLabel
          dense
        />
      ))}
    </div>
  );

  return (
    <article className="rounded-2xl border border-[#E8DDD4] bg-white p-2.5 dark:border-[#2d3148] dark:bg-[#181b27]">
      <div className={`flex flex-wrap items-center justify-between gap-2 ${expanded ? 'mb-2' : ''}`}>
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          className="flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-xl px-1.5 text-left hover:bg-[#F8F1ED]"
          aria-expanded={expanded}
        >
          <ChevronDown className={`size-4 shrink-0 text-[#6B1428] transition-transform ${expanded ? 'rotate-180' : ''}`} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold text-[#1A1A1A] dark:text-[#e8e9f3]">{person.title}</span>
            <span className="block text-[11px] text-[#6B7280]">{selectedCount}/{visibleFields.length} kept · {expanded ? 'Hide' : 'Review'}</span>
          </span>
        </button>
        <label className="flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#FAF7F4] px-2.5 text-[11px] font-semibold text-[#6B5344] dark:border-[#3a3d5c] dark:bg-[#202334]">
          <input
            type="checkbox"
            checked={allUsableSelected}
            onChange={() => {
              if (allUsableSelected) {
                [...visibleFields, ...supportFields].forEach((proposal) => {
                  if (selected.has(proposal.path)) onToggle(proposal.path);
                });
                return;
              }
              usableFields.forEach((proposal) => {
                syncSelectionToggle({
                  selected: selected.has(proposal.path),
                  display: fieldDisplayValue(proposal, values),
                  path: proposal.path,
                  onChange,
                  onToggle,
                });
              });
              supportFields.forEach((proposal) => {
                if (proposalHasUsableValue(proposal, values)) {
                  syncSelectionToggle({
                    selected: selected.has(proposal.path),
                    display: fieldDisplayValue(proposal, values),
                    path: proposal.path,
                    onChange,
                    onToggle,
                  });
                }
              });
            }}
            className="size-4 accent-[#6B1428]"
          />
          Keep all
        </label>
      </div>
      <div className={expanded ? '' : 'hidden'} aria-hidden={!expanded}>
      {unresolved && (
        <div className="mb-2 flex gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
          <p><strong>Relationship needs confirmation.</strong> Choose Kaka, Mama, Fuva, Mavsa, or Other.</p>
        </div>
      )}
      {renderDenseGrid(coreFields)}
      {isMarried && spouseFields.length > 0 && (
        <div className="mt-2 border-t border-[#F0E7E0] pt-2 dark:border-[#2d3148]">
          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF]">Spouse</p>
          {renderDenseGrid(spouseFields)}
        </div>
      )}
      {isMarried && filFields.length > 0 && (
        <div className="mt-2 border-t border-[#F0E7E0] pt-2 dark:border-[#2d3148]">
          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF]">Father-in-law</p>
          {renderDenseGrid(filFields)}
        </div>
      )}
      </div>
    </article>
  );
}

export function BiodataReviewWizard({
  proposals = [],
  existingRows = {},
  selected,
  values,
  step,
  onStepChange,
  onToggle,
  onChange,
  onLocationChange,
}) {
  const active = proposals.filter((proposal) => proposal.section === step);
  const familySections = useMemo(
    () => (step === 3 ? groupFamilyProposals(active, values) : []),
    [active, step, values],
  );
  const grouped = useMemo(
    () => (step === 3 ? [] : groupDefaultProposals(active)),
    [active, step],
  );

  const selectedInStep = active.filter((proposal) => selected.has(proposal.path)).length;
  const hydratedExisting = useMemo(
    () => hydrateProfileCollections(existingRows),
    [existingRows],
  );

  return (
    <div>
      <nav className="mb-4 grid grid-cols-3 gap-1 rounded-2xl bg-[#F8F1ED] p-1 dark:bg-[#252840]" aria-label="Biodata review steps">
        {BIODATA_REVIEW_STEPS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onStepChange(item.id)}
            className={`min-h-10 rounded-xl px-2 text-xs font-bold transition-colors sm:text-sm ${
              step === item.id ? 'bg-white text-[#6B1428] shadow-sm dark:bg-[#1c1f2e] dark:text-[#E8D5A3]' : 'text-[#6B7280]'
            }`}
          >
            <span className="mr-1 hidden sm:inline">{item.id}.</span>{item.short}
          </button>
        ))}
      </nav>

      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#8B2540] dark:text-[#E8D5A3]">Step {step} of {BIODATA_REVIEW_STEPS.length}</p>
          <h3 className="mt-0.5 text-lg font-bold text-[#1A1A1A] dark:text-[#e8e9f3]">{BIODATA_REVIEW_STEPS[step - 1].label}</h3>
        </div>
        <span className="shrink-0 rounded-full bg-green-50 px-2.5 py-1 text-[11px] font-bold text-green-700 dark:bg-green-950/30 dark:text-green-300">{selectedInStep} kept</span>
      </div>

      {step === 3 ? (
        familySections.length ? (
          <div className="space-y-5">
            {familySections.map((section) => (
              <section key={section.id}>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="size-4 text-[#6B1428] dark:text-[#E8D5A3]" />
                    <h4 className="text-sm font-bold text-[#6B1428] dark:text-[#E8D5A3]">{section.title}</h4>
                    {section.type === 'relatives' && (
                      <span className="rounded-full bg-[#F8ECEF] px-2 py-0.5 text-[10px] font-bold text-[#8B2540] dark:bg-[#2a1d26] dark:text-[#E8D5A3]">
                        {section.people.length} {section.people.length === 1 ? 'person' : 'people'}
                      </span>
                    )}
                  </div>
                </div>

                {section.root === 'siblings' && (
                  <ExistingRows rows={hydratedExisting.siblings} label="Sibling" />
                )}
                {section.root === 'addresses' && (
                  <ExistingRows rows={existingRows.addresses} label="Address" />
                )}
                {section.root === 'relatives' && (
                  <ExistingRows
                    rows={(existingRows.relatives || []).filter((row) => (
                      section.category === 'CUSTOM'
                        ? !row.category || row.category === 'CUSTOM'
                        : row.category === section.category
                    ))}
                    label={section.short || 'Relative'}
                  />
                )}

                {section.type === 'scalar' && (
                  <div className="grid grid-cols-12 gap-1.5">
                    {section.fields.filter((proposal) => !shouldHideFamilyField(proposal, values, {
                      fieldValue: (path) => {
                        const match = section.fields.find((item) => item.path === path);
                        return match ? fieldDisplayValue(match, values) : values[path];
                      },
                    })).map((proposal) => (
                      <DetectedField
                        key={proposal.path}
                        proposal={proposal}
                        selected={selected.has(proposal.path)}
                        value={fieldDisplayValue(proposal, values)}
                        onToggle={onToggle}
                        onChange={onChange}
                        onLocationChange={onLocationChange}
                        compactLabel
                        dense
                      />
                    ))}
                  </div>
                )}

                {(section.type === 'people' || section.type === 'relatives') && (
                  <div className="space-y-2.5">
                    {section.people.map((person) => (
                      <PersonBundle
                        key={person.key}
                        person={person}
                        selected={selected}
                        values={values}
                        onToggle={onToggle}
                        onChange={onChange}
                        onLocationChange={onLocationChange}
                        hideCategory={section.type === 'relatives' && section.category !== 'CUSTOM'}
                      />
                    ))}
                  </div>
                )}
              </section>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#D7C6BA] px-5 py-12 text-center dark:border-[#3a3d5c]">
            <Check className="mx-auto size-8 text-green-600" />
            <p className="mt-3 font-bold text-[#1A1A1A] dark:text-[#e8e9f3]">No new family details detected</p>
            <p className="mt-1 text-sm text-[#6B7280]">Your existing profile information will remain unchanged.</p>
          </div>
        )
      ) : grouped.length ? (
        <div className="space-y-5">
          {grouped.map((group) => (
            <section key={group.key}>
              <div className="mb-2 flex items-center gap-2">
                <h4 className="text-sm font-bold text-[#6B1428] dark:text-[#E8D5A3]">{group.label}</h4>
                {group.root && <ChevronRight className="size-4 text-[#9CA3AF]" />}
              </div>
              {group.root && (
                <ExistingRows
                  rows={group.root === 'relatives'
                    ? existingRows.relatives
                    : (existingRows[group.root]?.length ? hydratedExisting[group.root] : [])}
                  label={group.root}
                />
              )}
              <div className="grid grid-cols-12 gap-1.5">
                {group.fields.map((proposal) => (
                  <DetectedField
                    key={proposal.path}
                    proposal={proposal}
                    selected={selected.has(proposal.path)}
                    value={values[proposal.path] ?? proposal.value}
                    onToggle={onToggle}
                    onChange={onChange}
                    onLocationChange={onLocationChange}
                    dense
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#D7C6BA] px-5 py-12 text-center dark:border-[#3a3d5c]">
          <Check className="mx-auto size-8 text-green-600" />
          <p className="mt-3 font-bold text-[#1A1A1A] dark:text-[#e8e9f3]">No new details detected in this section</p>
          <p className="mt-1 text-sm text-[#6B7280]">Your existing profile information will remain unchanged.</p>
        </div>
      )}
    </div>
  );
}

export function BiodataReviewSummary({ proposals = [], selected, values }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wider text-[#8B2540] dark:text-[#E8D5A3]">Final check</p>
      <h3 className="mt-1 text-xl font-bold text-[#1A1A1A] dark:text-[#e8e9f3]">Ready to update your profile</h3>
      <p className="mt-1 text-sm text-[#6B7280]">Only the confirmed details below will be saved. You can go back to any section.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {BIODATA_REVIEW_STEPS.map((item) => {
          const fields = proposals.filter((proposal) => proposal.section === item.id && selected.has(proposal.path));
          return (
            <div key={item.id} className="rounded-2xl border border-[#E5E7EB] p-4 dark:border-[#2d3148]">
              <div>
                <p className="font-bold text-[#1A1A1A] dark:text-[#e8e9f3]">{item.label}</p>
                <p className="mt-1 text-xs text-[#6B7280]">{fields.length} confirmed {fields.length === 1 ? 'detail' : 'details'}</p>
              </div>
              {fields.length > 0 && (
                <ul className="mt-3 space-y-1 text-xs text-[#6B7280]">
                  {fields.slice(0, 4).map((field) => <li key={field.path}>• {field.label}: {String(values[field.path] ?? field.value)}</li>)}
                  {fields.length > 4 && <li>• and {fields.length - 4} more</li>}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
