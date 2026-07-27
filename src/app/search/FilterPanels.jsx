import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { LayoutGrid, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { SearchableSelect } from '../components/LocationSelect';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { isFiltersEmpty } from './filterHelpers';

const shellBorder = 'border-[#E5E7EB] dark:border-[#2d3148]';
const surfaceCard = `bg-white dark:bg-[#1c1f2e] border ${shellBorder}`;
const textHeading = 'text-[#4A0D1C] dark:text-[#e8e9f3]';
const textBody = 'text-[#7A5C20] dark:text-[#8b8fa8]';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const innerWell = 'bg-[#F8F9FB] dark:bg-[#252a3f]';
const hoverRow = 'hover:bg-[#FDF8F3] dark:hover:bg-[#252a3f]';
const brandChipActive = 'bg-[#6B1428] dark:bg-[#8B2540] text-white border-[#6B1428] dark:border-[#8B2540]';
const brandChipIdle = `${innerWell} ${textBody} border-[#E5E7EB] dark:border-[#2d3148]`;
const PRIMARY_BTN_GRADIENT = 'linear-gradient(135deg, #6B1428, #8B2540)';

function SectionLabel({ children }) {
  return <p className={`text-sm font-semibold ${textBody} mb-2`}>{children}</p>;
}

function FilterChip({ label, active, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-sm font-medium border transition-all ${
        active ? brandChipActive : `${brandChipIdle} hover:border-[#6B1428] dark:hover:border-[#E8D5A3]`
      }`}
    >
      {label}
    </button>
  );
}

function PreviewChip({ label, active }) {
  return (
    <span
      className={`inline-flex min-h-[36px] items-center px-3.5 py-1.5 rounded-full text-sm font-medium border ${
        active ? brandChipActive : `${brandChipIdle} opacity-35`
      }`}
    >
      {label}
    </span>
  );
}

function SingleSelect({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <FilterChip key={opt} label={opt} active={value === opt} onToggle={() => onChange(value === opt ? '' : opt)} />
      ))}
    </div>
  );
}

function PreviewSingleSelect({ options, value }) {
  return (
    <div className="flex flex-wrap gap-2 pointer-events-none select-none">
      {options.map((opt) => (
        <PreviewChip key={opt} label={opt} active={value === opt} />
      ))}
    </div>
  );
}

const RANGE_ANY = '__any__';

function rangeOptionValue(o) {
  return typeof o === 'object' ? String(o.value) : String(o);
}

function rangeOptionLabel(o) {
  return typeof o === 'object' ? o.label : String(o);
}

function RangeSelect({ value, options, onChange, allowEmpty, disabled, placeholder = 'Any' }) {
  const selectValue = value ? String(value) : (allowEmpty ? RANGE_ANY : undefined);
  return (
    <Select
      value={selectValue}
      disabled={disabled}
      onValueChange={(next) => onChange?.(next === RANGE_ANY ? '' : next)}
    >
      <SelectTrigger
        className={`flex-1 min-h-[44px] py-2.5 dark:bg-[#252a3f] dark:border-[#2d3148] dark:text-[#e8e9f3] hover:border-[#6B1428] focus-visible:border-[#6B1428] focus-visible:ring-[#6B1428]/15 ${
          disabled ? 'opacity-90' : ''
        }`}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className="z-[80]" position="popper">
        {allowEmpty && (
          <SelectItem value={RANGE_ANY}>{placeholder}</SelectItem>
        )}
        {options.map((o) => {
          const v = rangeOptionValue(o);
          return (
            <SelectItem key={v} value={v}>
              {rangeOptionLabel(o)}
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}

function RangeRow({ label, minVal, maxVal, options, onMin, onMax, allowEmpty = false, readOnly = false }) {
  return (
    <div>
      <SectionLabel>{label}</SectionLabel>
      <div className={`flex items-center gap-2 ${readOnly ? 'pointer-events-none' : ''}`}>
        <RangeSelect
          value={minVal}
          options={options}
          onChange={onMin}
          allowEmpty={allowEmpty}
          disabled={readOnly}
          placeholder="Any"
        />
        <span className={`text-sm ${textBody} flex-shrink-0`}>to</span>
        <RangeSelect
          value={maxVal}
          options={options}
          onChange={onMax}
          allowEmpty={allowEmpty}
          disabled={readOnly}
          placeholder="Any"
        />
      </div>
    </div>
  );
}

function ChipGroup({ options, selected = [], editable, onToggle }) {
  if (!editable) {
    if (!selected.length) return null;
    return (
      <div className="flex flex-wrap gap-2 pointer-events-none select-none">
        {selected.map((o) => (
          <PreviewChip key={o} label={o} active />
        ))}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <FilterChip key={o} label={o} active={selected.includes(o)} onToggle={() => onToggle(o)} />
      ))}
    </div>
  );
}

function PreviewField({ label, children }) {
  if (children == null) return null;
  return (
    <div>
      <SectionLabel>{label}</SectionLabel>
      {children}
    </div>
  );
}

function PreviewRangeText({ label, minVal, maxVal, options }) {
  if (!minVal && !maxVal) return null;
  const findLabel = (v) => {
    if (!v) return 'Any';
    const hit = options.find((o) => (typeof o === 'object' ? o.value : o) === v);
    if (!hit) return String(v);
    return typeof hit === 'object' ? hit.label : hit;
  };
  return (
    <PreviewField label={label}>
      <span className={`inline-flex min-h-[36px] items-center px-3.5 py-1.5 rounded-full text-sm font-medium border ${brandChipActive}`}>
        {findLabel(minVal)} - {findLabel(maxVal)}
      </span>
    </PreviewField>
  );
}

function PreviewSingleValue({ label, value }) {
  if (!value) return null;
  return (
    <PreviewField label={label}>
      <div className="flex flex-wrap gap-2 pointer-events-none select-none">
        <PreviewChip label={value} active />
      </div>
    </PreviewField>
  );
}

function PreviewChipField({ label, selected }) {
  if (!selected?.length) return null;
  return (
    <PreviewField label={label}>
      <ChipGroup options={selected} selected={selected} editable={false} />
    </PreviewField>
  );
}

function buildPreviewSections(filters, options) {
  const { ageOptions, heightOptions } = options;

  const pushIf = (list, node) => {
    if (node) list.push(node);
  };

  const wrap = (id, title, nodes) => {
    if (!nodes.length) return null;
    return {
      id,
      title,
      content: <div className="space-y-4">{nodes}</div>,
    };
  };

  const essentials = [];
  pushIf(essentials, (filters.ageMin || filters.ageMax)
    ? <PreviewRangeText key="age" label="Age" minVal={filters.ageMin} maxVal={filters.ageMax} options={ageOptions} />
    : null);
  pushIf(essentials, (filters.heightMin || filters.heightMax)
    ? <PreviewRangeText key="height" label="Height" minVal={filters.heightMin} maxVal={filters.heightMax} options={heightOptions} />
    : null);
  pushIf(essentials, filters.locations?.length
    ? <PreviewChipField key="city" label="City" selected={filters.locations} />
    : null);
  pushIf(essentials, filters.countries?.length
    ? <PreviewChipField key="country" label="Country" selected={filters.countries} />
    : null);
  pushIf(essentials, filters.marital?.length
    ? <PreviewChipField key="marital" label="Marital Status" selected={filters.marital} />
    : null);

  const career = [];
  pushIf(career, filters.education?.length
    ? <PreviewChipField key="edu" label="Education" selected={filters.education} />
    : null);
  pushIf(career, filters.occupation?.length
    ? <PreviewChipField key="occ" label="Occupation" selected={filters.occupation} />
    : null);
  pushIf(career, filters.empStatus?.length
    ? <PreviewChipField key="emp" label="Employment Status" selected={filters.empStatus} />
    : null);
  pushIf(career, filters.income
    ? <PreviewSingleValue key="income" label="Income" value={filters.income} />
    : null);

  const heritage = [];
  pushIf(heritage, filters.gotra?.length
    ? <PreviewChipField key="gotra" label="Gotra" selected={filters.gotra} />
    : null);
  pushIf(heritage, filters.kuldevi?.length
    ? <PreviewChipField key="kuldevi" label="Kuldevi" selected={filters.kuldevi} />
    : null);
  pushIf(heritage, filters.manglik
    ? <PreviewSingleValue key="manglik" label="Manglik" value={filters.manglik} />
    : null);

  const physical = [];
  pushIf(physical, filters.complexion?.length
    ? <PreviewChipField key="comp" label="Complexion" selected={filters.complexion} />
    : null);
  pushIf(physical, filters.bloodGroup?.length
    ? <PreviewChipField key="blood" label="Blood Group" selected={filters.bloodGroup} />
    : null);

  const lifestyle = [];
  pushIf(lifestyle, filters.diet?.length
    ? <PreviewChipField key="diet" label="Diet" selected={filters.diet} />
    : null);
  pushIf(lifestyle, filters.smoking
    ? <PreviewSingleValue key="smoke" label="Smoking" value={filters.smoking} />
    : null);
  pushIf(lifestyle, filters.drinking
    ? <PreviewSingleValue key="drink" label="Drinking" value={filters.drinking} />
    : null);
  pushIf(lifestyle, filters.exercise
    ? <PreviewSingleValue key="ex" label="Exercise" value={filters.exercise} />
    : null);
  pushIf(lifestyle, filters.hobbies?.length
    ? <PreviewChipField key="hobbies" label="Hobbies & Interests" selected={filters.hobbies} />
    : null);

  const family = [];
  pushIf(family, filters.familyType?.length
    ? <PreviewChipField key="family" label="Family Type" selected={filters.familyType} />
    : null);

  const basic = [
    wrap('essentials', 'Essentials', essentials),
    wrap('career', 'Education & Career', career),
  ].filter(Boolean);

  const advanced = [
    wrap('heritage', 'Heritage', heritage),
    wrap('physical', 'Physical', physical),
    wrap('lifestyle', 'Lifestyle', lifestyle),
    wrap('family', 'Family', family),
  ].filter(Boolean);

  return { basic, advanced };
}

function buildSections(filters, options, editable, handlers = {}) {
  const {
    ageOptions, heightOptions, indianCities, allCountries, maritalOptions,
    educationLevels, occupations, employmentStatusOptions, incomeRanges,
    gotraOptions, kuldeviOptions, manglikOptions,
    complexionOptions, bloodGroupOptions, dietOptions, smokingOptions,
    drinkingOptions, exerciseOptions, hobbiesOptions, familyTypeOptions,
  } = options;

  const basic = [
    {
      id: 'essentials',
      title: 'Essentials',
      content: (
        <div className="space-y-4">
          <RangeRow label="Age" minVal={filters.ageMin} maxVal={filters.ageMax} options={ageOptions} allowEmpty
            readOnly={!editable} onMin={(v) => handlers.onRangeChange?.('ageMin', v)} onMax={(v) => handlers.onRangeChange?.('ageMax', v)} />
          {editable ? (
            <label className="flex items-center justify-between gap-3 py-2">
              <span className={`text-sm ${textBody}`}>Widen age by ±2 years if I run out</span>
              <input
                type="checkbox"
                checked={Boolean(filters.softExpandAge)}
                onChange={(e) => handlers.onSingleSelect?.('softExpandAge', e.target.checked)}
                className="w-5 h-5 accent-[#6B1428]"
              />
            </label>
          ) : null}
          <RangeRow label="Height" minVal={filters.heightMin} maxVal={filters.heightMax} options={heightOptions} allowEmpty
            readOnly={!editable} onMin={(v) => handlers.onRangeChange?.('heightMin', v)} onMax={(v) => handlers.onRangeChange?.('heightMax', v)} />
          {editable ? (
            <label className="flex items-center justify-between gap-3 py-2">
              <span className={`text-sm ${textBody}`}>Include nearby areas if I run out</span>
              <input
                type="checkbox"
                checked={Boolean(filters.softExpandLocation)}
                onChange={(e) => handlers.onSingleSelect?.('softExpandLocation', e.target.checked)}
                className="w-5 h-5 accent-[#6B1428]"
              />
            </label>
          ) : null}
          <div>
            <SectionLabel>City</SectionLabel>
            <ChipGroup options={indianCities} selected={filters.locations} editable={editable}
              onToggle={(c) => handlers.onToggleChip?.('locations', c)} />
          </div>
          <div>
            <SectionLabel>Country</SectionLabel>
            {editable ? (
              <SearchableSelect
                value=""
                onValueChange={(c) => {
                  if (c && !filters.countries.includes(c)) handlers.onToggleChip?.('countries', c);
                }}
                options={allCountries}
                placeholder="Search and add country"
              />
            ) : null}
            {filters.countries.length > 0 ? (
              <div className={editable ? 'mt-2' : ''}>
                <ChipGroup options={filters.countries} selected={filters.countries} editable={editable}
                  onToggle={(c) => handlers.onToggleChip?.('countries', c)} />
              </div>
            ) : (!editable ? <p className={`text-sm ${textBody}`}>None selected</p> : null)}
          </div>
          <div>
            <SectionLabel>Marital Status</SectionLabel>
            <ChipGroup options={maritalOptions} selected={filters.marital} editable={editable}
              onToggle={(o) => handlers.onToggleChip?.('marital', o)} />
          </div>
        </div>
      ),
    },
    {
      id: 'career',
      title: 'Education & Career',
      content: (
        <div className="space-y-4">
          <div>
            <SectionLabel>Education</SectionLabel>
            <ChipGroup options={educationLevels} selected={filters.education} editable={editable}
              onToggle={(o) => handlers.onToggleChip?.('education', o)} />
          </div>
          <div>
            <SectionLabel>Occupation</SectionLabel>
            <ChipGroup options={occupations} selected={filters.occupation} editable={editable}
              onToggle={(o) => handlers.onToggleChip?.('occupation', o)} />
          </div>
          <div>
            <SectionLabel>Employment Status</SectionLabel>
            <ChipGroup options={employmentStatusOptions} selected={filters.empStatus} editable={editable}
              onToggle={(o) => handlers.onToggleChip?.('empStatus', o)} />
          </div>
          <div>
            <SectionLabel>Income</SectionLabel>
            {editable ? (
              <SingleSelect options={incomeRanges} value={filters.income} onChange={(v) => handlers.onSingleSelect?.('income', v)} />
            ) : (
              <PreviewSingleSelect options={incomeRanges} value={filters.income} />
            )}
          </div>
        </div>
      ),
    },
  ];

  const advanced = [
    {
      id: 'heritage',
      title: 'Heritage',
      content: (
        <div className="space-y-4">
          <div>
            <SectionLabel>Gotra</SectionLabel>
            <ChipGroup options={gotraOptions} selected={filters.gotra} editable={editable}
              onToggle={(o) => handlers.onToggleChip?.('gotra', o)} />
          </div>
          <div>
            <SectionLabel>Kuldevi</SectionLabel>
            <ChipGroup options={kuldeviOptions} selected={filters.kuldevi} editable={editable}
              onToggle={(o) => handlers.onToggleChip?.('kuldevi', o)} />
          </div>
          <div>
            <SectionLabel>Manglik</SectionLabel>
            {editable ? (
              <SingleSelect options={manglikOptions} value={filters.manglik} onChange={(v) => handlers.onSingleSelect?.('manglik', v)} />
            ) : (
              <PreviewSingleSelect options={manglikOptions} value={filters.manglik} />
            )}
          </div>
        </div>
      ),
    },
    {
      id: 'physical',
      title: 'Physical',
      content: (
        <div className="space-y-4">
          <div>
            <SectionLabel>Complexion</SectionLabel>
            <ChipGroup options={complexionOptions} selected={filters.complexion} editable={editable}
              onToggle={(o) => handlers.onToggleChip?.('complexion', o)} />
          </div>
          <div>
            <SectionLabel>Blood Group</SectionLabel>
            <ChipGroup options={bloodGroupOptions} selected={filters.bloodGroup} editable={editable}
              onToggle={(o) => handlers.onToggleChip?.('bloodGroup', o)} />
          </div>
        </div>
      ),
    },
    {
      id: 'lifestyle',
      title: 'Lifestyle',
      content: (
        <div className="space-y-4">
          <div>
            <SectionLabel>Diet</SectionLabel>
            <ChipGroup options={dietOptions} selected={filters.diet} editable={editable}
              onToggle={(o) => handlers.onToggleChip?.('diet', o)} />
          </div>
          <div>
            <SectionLabel>Smoking</SectionLabel>
            {editable ? (
              <SingleSelect options={smokingOptions} value={filters.smoking} onChange={(v) => handlers.onSingleSelect?.('smoking', v)} />
            ) : (
              <PreviewSingleSelect options={smokingOptions} value={filters.smoking} />
            )}
          </div>
          <div>
            <SectionLabel>Drinking</SectionLabel>
            {editable ? (
              <SingleSelect options={drinkingOptions} value={filters.drinking} onChange={(v) => handlers.onSingleSelect?.('drinking', v)} />
            ) : (
              <PreviewSingleSelect options={drinkingOptions} value={filters.drinking} />
            )}
          </div>
          <div>
            <SectionLabel>Exercise</SectionLabel>
            {editable ? (
              <SingleSelect options={exerciseOptions} value={filters.exercise} onChange={(v) => handlers.onSingleSelect?.('exercise', v)} />
            ) : (
              <PreviewSingleSelect options={exerciseOptions} value={filters.exercise} />
            )}
          </div>
          <div>
            <SectionLabel>Hobbies & Interests</SectionLabel>
            <ChipGroup options={hobbiesOptions} selected={filters.hobbies} editable={editable}
              onToggle={(o) => handlers.onToggleChip?.('hobbies', o)} />
          </div>
        </div>
      ),
    },
    {
      id: 'family',
      title: 'Family',
      content: (
        <div className="space-y-4">
          <div>
            <SectionLabel>Family Type</SectionLabel>
            <ChipGroup options={familyTypeOptions} selected={filters.familyType} editable={editable}
              onToggle={(o) => handlers.onToggleChip?.('familyType', o)} />
          </div>
        </div>
      ),
    },
  ];

  return { basic, advanced };
}

function FiltersShell({
  title,
  subtitle,
  category,
  onCategoryChange,
  sections,
  activeSection,
  onSectionChange,
  footer,
  onClose,
  availableCategories = ['basic', 'advanced'],
  emptyContent = null,
  headerAction = null,
}) {
  const showCategoryTabs = availableCategories.length > 1;
  const showSectionNav = sections.length > 1;
  const activeContent = sections.find((s) => s.id === activeSection)?.content
    || sections[0]?.content
    || emptyContent;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4" style={{ backdropFilter: 'blur(6px)', backgroundColor: 'rgba(0,0,0,0.45)' }}>
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={{ duration: 0.18 }}
        className={`${surfaceCard} rounded-t-2xl sm:rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.2)] w-full max-w-5xl h-[94vh] sm:h-auto sm:max-h-[90vh] flex flex-col overflow-hidden`}
      >
        <div className={`flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b ${shellBorder} flex-shrink-0`}>
          <div className="min-w-0">
            <h3 className={`font-semibold ${textHeading} text-lg`}>{title}</h3>
            <p className={`text-sm ${textBody} mt-0.5`}>{subtitle}</p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {headerAction}
            <button type="button" onClick={onClose} className="text-[#7A5C20] dark:text-[#8b8fa8] hover:text-[#4A0D1C] dark:hover:text-[#e8e9f3] transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {showCategoryTabs && (
          <div className={`px-5 sm:px-6 py-3 border-b ${shellBorder} flex-shrink-0`}>
            <div className={`inline-flex ${innerWell} rounded-xl p-1 gap-1`}>
              {availableCategories.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onCategoryChange(key)}
                  className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold capitalize transition-colors ${
                    category === key
                      ? 'bg-white dark:bg-[#1c1f2e] text-[#6B1428] dark:text-[#E8D5A3] shadow-sm'
                      : `${textBody} hover:text-[#4A0D1C] dark:hover:text-[#e8e9f3]`
                  }`}
                >
                  {key === 'basic' ? 'Basic' : key === 'advanced' ? 'Advanced' : key}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-1 min-h-0 flex-col sm:flex-row">
          {showSectionNav && (
            <div className={`sm:w-48 flex-shrink-0 border-b sm:border-b-0 sm:border-r ${shellBorder} py-2 sm:py-3 overflow-x-auto sm:overflow-y-auto`}>
              <div className="flex sm:flex-col gap-1 px-2 sm:px-0 min-w-max sm:min-w-0">
                {sections.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onSectionChange(s.id)}
                    className={`text-left px-4 py-2.5 sm:py-3 text-sm font-medium transition-colors rounded-lg sm:rounded-none whitespace-nowrap ${
                      activeSection === s.id
                        ? 'bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3] sm:border-r-2 border-[#6B1428] dark:border-[#E8D5A3]'
                        : `${textBody} ${hoverRow} hover:text-[#4A0D1C] dark:hover:text-[#e8e9f3]`
                    }`}
                  >
                    {s.title}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6">
            {showSectionNav ? null : sections[0] ? (
              <div className="mb-3">
                <p className={`text-sm font-semibold ${textBrand}`}>{sections[0].title}</p>
              </div>
            ) : null}
            {activeContent}
          </div>
        </div>

        <div className={`flex-shrink-0 border-t ${shellBorder} px-5 sm:px-6 py-4`}>
          {footer}
        </div>
      </motion.div>
    </div>
  );
}


export function FilterModal({
  filters,
  onToggleChip,
  onSingleSelect,
  onRangeChange,
  onClear,
  onClose,
  onShowMatches,
  onPublishAsPreferences,
  totalCount,
  options,
  rememberDefault = false,
}) {
  const [category, setCategory] = useState('basic');
  const [activeSection, setActiveSection] = useState('essentials');
  const [remember, setRemember] = useState(rememberDefault);
  const [busy, setBusy] = useState(false);
  const [publishBusy, setPublishBusy] = useState(false);

  useEffect(() => {
    setRemember(rememberDefault);
  }, [rememberDefault]);

  const { basic, advanced } = useMemo(
    () => buildSections(filters, options, true, { onToggleChip, onSingleSelect, onRangeChange }),
    [filters, options, onToggleChip, onSingleSelect, onRangeChange],
  );
  const sections = category === 'basic' ? basic : advanced;

  const switchCategory = (next) => {
    setCategory(next);
    setActiveSection(next === 'basic' ? 'essentials' : 'heritage');
  };

  const handleShowMatches = async () => {
    setBusy(true);
    try {
      await onShowMatches(Boolean(remember));
    } finally {
      setBusy(false);
    }
  };

  return (
    <FiltersShell
      title="Discovery filters"
      subtitle={`${totalCount} profiles match right now`}
      category={category}
      onCategoryChange={switchCategory}
      sections={sections}
      activeSection={activeSection}
      onSectionChange={setActiveSection}
      onClose={onClose}
      footer={(
        <div className="space-y-4">
          <label
            className={`flex items-start gap-3 cursor-pointer select-none rounded-xl border-2 px-4 py-3.5 transition-colors ${
              isFiltersEmpty(filters)
                ? `opacity-50 ${shellBorder}`
                : remember
                  ? 'border-[#6B1428] dark:border-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325]'
                  : 'border-[#6B1428]/55 dark:border-[#E8D5A3]/55 bg-[#FDF8F3] dark:bg-[#252a3f]'
            }`}
          >
            <input
              type="checkbox"
              checked={remember && !isFiltersEmpty(filters)}
              disabled={isFiltersEmpty(filters) || busy}
              onChange={(e) => setRemember(e.target.checked)}
              className="mt-0.5 w-6 h-6 rounded border-2 border-[#6B1428] text-[#6B1428] focus:ring-[#6B1428] focus:ring-offset-0 accent-[#6B1428]"
            />
            <span>
              <span className={`block text-base font-semibold ${textHeading}`}>
                Remember these filters next time
              </span>
              <span className={`block text-sm mt-1 ${textBody}`}>
                Saves them under Saved filters so you do not have to choose again.
              </span>
            </span>
          </label>

          {typeof onPublishAsPreferences === 'function' && !isFiltersEmpty(filters) ? (
            <button
              type="button"
              disabled={publishBusy || busy}
              onClick={async () => {
                setPublishBusy(true);
                try {
                  await onPublishAsPreferences(filters);
                } finally {
                  setPublishBusy(false);
                }
              }}
              className={`w-full min-h-[44px] rounded-xl border ${shellBorder} text-sm font-semibold ${textHeading} bg-[#FDF8F3] dark:bg-[#252a3f] disabled:opacity-60`}
            >
              {publishBusy ? 'Saving…' : 'Also save as my partner preferences'}
            </button>
          ) : null}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <button type="button" onClick={onClear} className="text-sm font-medium text-[#EF4444] hover:underline text-left">
              Clear
            </button>
            <div className="flex flex-wrap gap-2 sm:gap-3 justify-end">
              <button type="button" onClick={onClose} className={`min-h-[48px] px-5 border ${shellBorder} rounded-xl text-sm font-medium ${textBody}`}>
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleShowMatches}
                className="min-h-[48px] px-6 text-white rounded-xl text-base font-semibold disabled:opacity-60"
                style={{ background: PRIMARY_BTN_GRADIENT }}
              >
                {busy ? 'Updating...' : 'Show matches'}
              </button>
            </div>
          </div>
        </div>
      )}
    />
  );
}

export function MyFiltersPanel({
  filters,
  options,
  onClose,
  onChangeFilters,
  onShowMatches,
  onShowAll,
  onForget,
}) {
  const empty = isFiltersEmpty(filters);
  const { basic, advanced } = useMemo(
    () => buildPreviewSections(filters, options),
    [filters, options],
  );

  const availableCategories = useMemo(() => {
    const cats = [];
    if (basic.length) cats.push('basic');
    if (advanced.length) cats.push('advanced');
    return cats;
  }, [basic, advanced]);

  const [category, setCategory] = useState(() => availableCategories[0] || 'basic');
  const sections = category === 'basic' ? basic : advanced;
  const [activeSection, setActiveSection] = useState(() => sections[0]?.id || '');

  useEffect(() => {
    if (!availableCategories.length) return;
    if (!availableCategories.includes(category)) {
      setCategory(availableCategories[0]);
    }
  }, [availableCategories, category]);

  useEffect(() => {
    if (!sections.length) {
      setActiveSection('');
      return;
    }
    if (!sections.some((s) => s.id === activeSection)) {
      setActiveSection(sections[0].id);
    }
  }, [sections, activeSection]);

  const switchCategory = (next) => {
    setCategory(next);
    const nextSections = next === 'basic' ? basic : advanced;
    setActiveSection(nextSections[0]?.id || '');
  };

  const safeActive = sections.some((s) => s.id === activeSection)
    ? activeSection
    : (sections[0]?.id || '');

  return (
    <FiltersShell
      title="Saved filters"
      subtitle={empty ? 'Nothing remembered yet' : 'What you asked us to remember'}
      category={category}
      onCategoryChange={switchCategory}
      availableCategories={availableCategories}
      sections={sections}
      activeSection={safeActive}
      onSectionChange={setActiveSection}
      onClose={onClose}
      headerAction={(
        <button
          type="button"
          onClick={onChangeFilters}
          className={`min-h-[36px] px-3.5 border ${shellBorder} rounded-lg text-sm font-medium ${textBrand} inline-flex items-center gap-1.5 ${hoverRow}`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          {empty ? 'Open Filters' : 'Edit filters'}
        </button>
      )}
      emptyContent={(
        <p className={`text-sm ${textBody}`}>
          Nothing saved here yet. Open Filters, choose what you want, tick Remember these filters, then tap Show matches.
        </p>
      )}
      footer={(
        <div className="space-y-3">
          {!empty && (
            <p className={`text-xs ${textBody}`}>
              Only your selected filters are shown here.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            {!empty ? (
              <button
                type="button"
                onClick={onForget}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#EF4444] hover:underline min-h-[36px]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete My Saved filters
              </button>
            ) : (
              <span />
            )}
            <div className="flex flex-wrap items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onShowAll}
                className={`min-h-[36px] px-3.5 border ${shellBorder} rounded-lg text-sm font-medium ${textBrand} inline-flex items-center gap-1.5 ${hoverRow}`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Show all profiles
              </button>
              {!empty && (
                <button
                  type="button"
                  onClick={onShowMatches}
                  className="min-h-[36px] px-4 rounded-lg text-sm font-semibold text-white"
                  style={{ background: PRIMARY_BTN_GRADIENT }}
                >
                  Show matches
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    />
  );
}
