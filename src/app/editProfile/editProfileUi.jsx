import { ChevronRight, Eye, Sparkles } from 'lucide-react';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  MultiSelectWithOtherInput,
} from '../components/ui/select';
import { useEffect } from 'react';
import {
  PARTNER_EXPECTATION_CATEGORIES,
  LOOKING_FOR_TOTAL_MAX,
  HOBBY_CATEGORIES,
  PARTNER_FIT_HEIGHT_OPTIONS,
  PARTNER_FIT_MARITAL_OPTIONS,
  PARTNER_FIT_EDUCATION_OPTIONS,
  PARTNER_FIT_LOCATION_OPTIONS,
  PARTNER_FIT_EDUCATION_MAX,
  PARTNER_FIT_LOCATION_MAX,
  toggleCategorisedExpectation,
  toggleHobbyInCategory,
  toggleCappedMulti,
} from './partnerExpectations';
import { InterestChip, SegmentedTabBar, SoftChipGroup, FieldLabel } from './editProfileChrome';
import { usePersistedTab } from './editProfileHelpers';

const inputCls = 'w-full min-h-[48px] box-border py-2.5 px-0 border-0 border-b border-[#D1D5DB] dark:border-border text-[15px] text-foreground placeholder:text-[#9CA3AF] dark:placeholder:text-muted-foreground bg-transparent focus:outline-none focus:border-[#6B1428] dark:focus:border-[#E8D5A3] transition-colors';

export function FieldImpact({ children, tone = 'match' }) {
  const cls = tone === 'private'
    ? 'text-muted-foreground'
    : tone === 'profile'
      ? 'text-[#6B1428] dark:text-[#E8D5A3]'
      : 'text-[#B45309] dark:text-[#FCD34D]';
  return <p className={`text-[11px] font-medium mt-1 ${cls}`}>{children}</p>;
}

export function NextPillButton({ label, onClick }) {
  if (!label) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-4 w-full min-h-[44px] flex items-center justify-center gap-1.5 rounded-2xl border border-[#E8DDD4] dark:border-border text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] bg-[#FDF8F3] dark:bg-muted hover:bg-[#F5E6D3] dark:hover:bg-[#2a1f14] transition-colors"
    >
      Next: {label} <ChevronRight className="w-4 h-4" />
    </button>
  );
}

export function PillFormShell({ tabs, activeTab, children, footer = null }) {
  return (
    <div className="px-0 py-1">
      {children}
      {footer}
    </div>
  );
}

export function QuickStatsRow({ profileViews, interestsSent, verifiedLabel }) {
  const stats = [
    { label: 'Profile Views', value: profileViews ?? '—' },
    { label: 'Interests', value: interestsSent ?? '—' },
    { label: 'Verified', value: verifiedLabel || 'No' },
  ];
  return (
    <div className="grid grid-cols-3 gap-2 px-5 pb-4 border-t border-[#F3F4F6] dark:border-border pt-3">
      {stats.map((stat) => (
        <div key={stat.label} className="text-center">
          <p className="text-base font-bold text-foreground tabular-nums">{stat.value}</p>
          <p className="text-[10px] text-[#9CA3AF] dark:text-muted-foreground mt-0.5">{stat.label}</p>
        </div>
      ))}
    </div>
  );
}

export function WhatsLeftCard({ items, minutes, onSelect }) {
  if (!items.length) return null;
  return (
    <div className="bg-card rounded-3xl border border-[#E8DDD4] dark:border-border px-4 py-4 shadow-[0_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none">
      <div className="flex items-center justify-between gap-2 mb-3">
        <p className="text-sm font-bold text-foreground">What&apos;s left?</p>
        <span className="text-[11px] font-semibold text-[#6B1428] dark:text-[#E8D5A3]">~{minutes} min</span>
      </div>
      <div className="space-y-1">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.action)}
            className="w-full flex items-center gap-3 min-h-[44px] px-3 rounded-2xl text-left hover:bg-[#FDF8F3] dark:hover:bg-muted transition-colors"
          >
            <span className="w-5 h-5 rounded-md border border-[#D1D5DB] dark:border-border flex-shrink-0" />
            <span className="text-sm text-[#374151] dark:text-muted-foreground flex-1">{item.label}</span>
            <ChevronRight className="w-4 h-4 text-[#9CA3AF] flex-shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function PartnerPreferencesLandingCard({ done, onOpen }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`w-full flex items-center gap-4 bg-card rounded-3xl px-4 py-4 border shadow-[0_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none active:scale-[0.99] transition-transform text-left ${
        done ? 'border-[#E8DDD4] dark:border-border' : 'border-[#6B1428]/25 dark:border-[#E8D5A3]/25'
      }`}
    >
      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 ${done ? 'bg-[#FDF1E8] dark:bg-[#2a2218]' : 'bg-[#6B142812] dark:bg-[#E8D5A325]'}`}>
        <Sparkles className={`w-5 h-5 ${done ? 'text-[#6B1428] dark:text-[#E8D5A3]' : 'text-[#6B1428] dark:text-[#E8D5A3]'}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-bold text-foreground">Partner Preferences</p>
      </div>
      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
        done
          ? 'text-[#16A34A] bg-[#DCFCE7] dark:bg-[#163227] dark:text-[#86EFAC]'
          : 'text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325]'
      }`}>
        {done ? '✓ Set' : 'Set up'}
      </span>
    </button>
  );
}

export function PartnerPreferencesForm({ f, set, pendingTab = null, onConsumePendingTab = null, onPreview }) {
  const expectations = Array.isArray(f.expectations) ? f.expectations : [];
  const [activeTab, setActiveTab] = usePersistedTab('wc-edit-partner-tab', 'fit');

  useEffect(() => {
    if (!pendingTab) return;
    if (pendingTab === 'looking' || pendingTab === 'expectations') setActiveTab('looking');
    else if (pendingTab === 'fit' || pendingTab === 'alignment') setActiveTab('fit');
    onConsumePendingTab?.();
  }, [pendingTab, onConsumePendingTab, setActiveTab]);

  const toggleChip = (option, category) => {
    set('expectations', toggleCategorisedExpectation(expectations, option, category));
  };

  const toggleMulti = (key, value, max = Infinity) => {
    set(key, toggleCappedMulti(f[key], value, max));
  };

  const lookingCount = expectations.length;
  const partnerTabs = [
    { id: 'fit', label: 'Profile fit' },
    { id: 'looking', label: 'Looking for' },
  ];

  return (
    <div className="space-y-4 py-2">
      <div className="sticky top-0 z-10 -mx-1 px-1 py-1 bg-card/95 dark:bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
        <SegmentedTabBar tabs={partnerTabs} activeId={activeTab} onChange={setActiveTab} />
      </div>

      {activeTab === 'fit' ? (
        <section className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel>Age from</FieldLabel>
              <input type="number" min={18} max={80} value={f.prefAgeMin || ''} onChange={(e) => set('prefAgeMin', e.target.value)} placeholder="e.g. 24" className={inputCls} />
            </div>
            <div>
              <FieldLabel>Age to</FieldLabel>
              <input type="number" min={18} max={80} value={f.prefAgeMax || ''} onChange={(e) => set('prefAgeMax', e.target.value)} placeholder="e.g. 30" className={inputCls} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel>Height from</FieldLabel>
              <Select value={f.prefHeightMin || undefined} onValueChange={(v) => set('prefHeightMin', v)}>
                <SelectTrigger className="h-[48px] rounded-2xl text-sm"><SelectValue placeholder="Min" /></SelectTrigger>
                <SelectContent>
                  {PARTNER_FIT_HEIGHT_OPTIONS.map((h) => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <FieldLabel>Height to</FieldLabel>
              <Select value={f.prefHeightMax || undefined} onValueChange={(v) => set('prefHeightMax', v)}>
                <SelectTrigger className="h-[48px] rounded-2xl text-sm"><SelectValue placeholder="Max" /></SelectTrigger>
                <SelectContent>
                  {PARTNER_FIT_HEIGHT_OPTIONS.map((h) => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <FieldLabel>Minimum income (LPA)</FieldLabel>
            <input type="number" min={0} step={0.5} value={f.prefIncomeMinLpa || ''} onChange={(e) => set('prefIncomeMinLpa', e.target.value)} placeholder="e.g. 8" className={inputCls} />
          </div>

          <div>
            <FieldLabel>Marital status</FieldLabel>
            <div className="flex flex-wrap gap-2 mt-1">
              {PARTNER_FIT_MARITAL_OPTIONS.map((opt) => (
                <InterestChip
                  key={opt}
                  label={opt}
                  selected={(f.prefMaritalStatuses || []).includes(opt)}
                  onClick={() => toggleMulti('prefMaritalStatuses', opt)}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2 mb-2">
              <FieldLabel>Education</FieldLabel>
              <span className="text-[11px] text-[#9CA3AF] tabular-nums">{(f.prefEducationLevels || []).length}/{PARTNER_FIT_EDUCATION_MAX}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {PARTNER_FIT_EDUCATION_OPTIONS.map((opt) => {
                const on = (f.prefEducationLevels || []).includes(opt);
                const atMax = !on && (f.prefEducationLevels || []).length >= PARTNER_FIT_EDUCATION_MAX;
                return (
                  <InterestChip
                    key={opt}
                    label={opt}
                    selected={on}
                    disabled={atMax}
                    onClick={() => toggleMulti('prefEducationLevels', opt, PARTNER_FIT_EDUCATION_MAX)}
                  />
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2 mb-2">
              <FieldLabel>Preferred cities</FieldLabel>
              <span className="text-[11px] text-[#9CA3AF] tabular-nums">{(f.prefLocations || []).filter((v) => v !== 'Other').length}/{PARTNER_FIT_LOCATION_MAX}</span>
            </div>
            <MultiSelectWithOtherInput
              values={Array.isArray(f.prefLocations) ? f.prefLocations : []}
              onValuesChange={(v) => {
                const withoutOther = v.filter((x) => x !== 'Other');
                const capped = withoutOther.slice(0, PARTNER_FIT_LOCATION_MAX);
                const next = v.includes('Other') ? [...capped, 'Other'] : capped;
                set('prefLocations', next);
                if (!v.includes('Other')) set('prefLocationsOther', '');
              }}
              options={[...PARTNER_FIT_LOCATION_OPTIONS, 'Other']}
              placeholder="Preferred cities (max 3)"
              otherValue="Other"
              otherInputValue={f.prefLocationsOther || ''}
              onOtherInputChange={(v) => set('prefLocationsOther', v)}
              otherInputPlaceholder="Add another city"
            />
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[13px] text-[#6B7280] dark:text-muted-foreground">One pick per category · max {LOOKING_FOR_TOTAL_MAX}</p>
            <span className="text-[12px] font-semibold text-[#9CA3AF] tabular-nums">{lookingCount}/{LOOKING_FOR_TOTAL_MAX}</span>
          </div>
          {lookingCount >= LOOKING_FOR_TOTAL_MAX ? (
            <p className="text-[13px] text-[#6B7280] dark:text-muted-foreground">
              You&apos;ve chosen all {LOOKING_FOR_TOTAL_MAX}.
            </p>
          ) : null}

          {PARTNER_EXPECTATION_CATEGORIES.map((category) => {
            const selectedInCat = expectations.find((v) => category.options.includes(v));
            const atGlobalMax = !selectedInCat && lookingCount >= LOOKING_FOR_TOTAL_MAX;
            return (
              <div key={category.id}>
                <FieldLabel>{category.label}</FieldLabel>
                <div className="flex flex-wrap gap-2 mt-1">
                  {category.options.map((opt) => {
                    const on = expectations.includes(opt);
                    return (
                      <InterestChip
                        key={opt}
                        label={opt}
                        selected={on}
                        disabled={!on && atGlobalMax}
                        onClick={() => toggleChip(opt, category)}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {onPreview ? (
        <button
          type="button"
          onClick={onPreview}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3]"
        >
          <Eye className="w-4 h-4" /> Preview how this appears on your profile
        </button>
      ) : null}
    </div>
  );
}

/** About you: Lifestyle (habits) | Hobbies (interests). Not partner criteria. */
export function LifestyleInterestsForm({
  f,
  set,
  hobbies = [],
  setHobbies = null,
  pendingTab = null,
  onConsumePendingTab = null,
}) {
  const [activeTab, setActiveTab] = usePersistedTab('wc-edit-lifestyle-interests-tab', 'lifestyle');
  const hobbyList = Array.isArray(hobbies) ? hobbies : [];

  useEffect(() => {
    if (!pendingTab) return;
    if (pendingTab === 'hobbies' || pendingTab === 'interests') setActiveTab('hobbies');
    else setActiveTab('lifestyle');
    onConsumePendingTab?.();
  }, [pendingTab, onConsumePendingTab, setActiveTab]);

  const toggleHobby = (label, category) => {
    if (!setHobbies) return;
    setHobbies((prev) => toggleHobbyInCategory(prev, label, category));
  };

  const mapSmoke = (v) => (v === 'No' ? 'Non-Smoker' : v === 'Yes' ? 'Regular Smoker' : v);
  const mapDrink = (v) => (v === 'No' ? 'Non-Drinker' : v === 'Yes' ? 'Regular Drinker' : v);
  const smokeUi = f.smoking === 'Non-Smoker' ? 'No' : f.smoking === 'Regular Smoker' ? 'Yes' : f.smoking === 'Occasionally' ? 'Occasionally' : '';
  const drinkUi = f.drinking === 'Non-Drinker' ? 'No' : f.drinking === 'Regular Drinker' ? 'Yes' : f.drinking === 'Occasionally' ? 'Occasionally' : '';

  const tabs = [
    { id: 'lifestyle', label: 'Lifestyle' },
    { id: 'hobbies', label: 'Hobbies' },
  ];

  return (
    <div className="space-y-4 py-2">
      <div className="sticky top-0 z-10 -mx-1 px-1 py-1 bg-card/95 dark:bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
        <SegmentedTabBar tabs={tabs} activeId={activeTab} onChange={setActiveTab} />
      </div>

      {activeTab === 'lifestyle' ? (
        <div className="space-y-5">
          <div>
            <FieldLabel>Diet</FieldLabel>
            <SoftChipGroup
              options={['Vegetarian', 'Non-Veg', 'Jain', 'Eggetarian']}
              value={f.diet}
              onChange={(v) => set('diet', v)}
            />
          </div>
          <div>
            <FieldLabel>Exercise / Fitness</FieldLabel>
            <SoftChipGroup
              options={['Never', 'Sometimes', 'Regularly']}
              value={f.exercise}
              onChange={(v) => set('exercise', v)}
            />
          </div>
          <div>
            <FieldLabel>Smoking</FieldLabel>
            <SoftChipGroup
              options={['No', 'Occasionally', 'Yes']}
              value={smokeUi}
              onChange={(v) => set('smoking', mapSmoke(v))}
            />
          </div>
          <div>
            <FieldLabel>Drinking</FieldLabel>
            <SoftChipGroup
              options={['No', 'Occasionally', 'Yes']}
              value={drinkUi}
              onChange={(v) => set('drinking', mapDrink(v))}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {HOBBY_CATEGORIES.map((category) => (
            <div key={category.id}>
              <FieldLabel>{category.label}</FieldLabel>
              <div className="flex flex-wrap gap-2 mt-1">
                {category.options.map((opt) => (
                  <InterestChip
                    key={opt.label}
                    label={opt.label}
                    emoji={opt.emoji}
                    selected={hobbyList.includes(opt.label)}
                    onClick={() => toggleHobby(opt.label, category)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function CollapsibleBioField({ value, onChange, expanded, onToggleExpand }) {
  return (
    <div>
      <label className="block text-[13px] font-semibold text-[#4B5563] dark:text-muted-foreground mb-1.5">Bio</label>
      <textarea
        value={value}
        onChange={onChange}
        rows={expanded ? 5 : 3}
        placeholder="Mention details about yourself, your personality & more"
        className={`${inputCls} resize-none ${expanded ? 'min-h-[120px]' : 'min-h-[84px]'}`}
      />
      <div className="flex items-center justify-between mt-1.5">
        <FieldImpact tone="profile">Shown on your profile — first thing matches read.</FieldImpact>
        <button type="button" onClick={onToggleExpand} className="text-xs font-semibold text-[#6B1428] dark:text-[#E8D5A3]">
          {expanded ? 'Show less' : 'Write more'}
        </button>
      </div>
    </div>
  );
}

function formatBirthDatePreview(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  const iso = /^\d{4}-\d{2}-\d{2}/.test(text) ? text.slice(0, 10) : text;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime()) && !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function HoroscopePreview({ f }) {
  const birthDateLabel = formatBirthDatePreview(f.candidateDateOfBirth || f.dob);
  if (!f.birthPlace && !f.birthTime && !f.birthName && !birthDateLabel) return null;
  return (
    <div className="rounded-2xl border border-[#E8DDD4] dark:border-border bg-[#FDF8F3] dark:bg-muted px-4 py-3 space-y-1">
      <p className="text-xs font-bold uppercase tracking-wide text-[#6B1428] dark:text-[#E8D5A3]">Kundali preview</p>
      {f.birthName ? <p className="text-sm text-[#374151] dark:text-muted-foreground">Birth name: {f.birthName}</p> : null}
      {birthDateLabel ? <p className="text-sm text-[#374151] dark:text-muted-foreground">Birth date: {birthDateLabel}</p> : null}
      {f.birthPlace ? <p className="text-sm text-[#374151] dark:text-muted-foreground">Birth place: {f.birthPlace}</p> : null}
      {f.birthTime ? <p className="text-sm text-[#374151] dark:text-muted-foreground">Birth time: {f.birthTime}</p> : null}
      <p className="text-[11px] text-[#9CA3AF] dark:text-muted-foreground">Rashi, Nakshatra & Manglik are calculated automatically after save.</p>
    </div>
  );
}

export const PHOTO_SLOT_LABELS = ['Main Photo', 'Verified Selfie (optional)', 'Family Photo (optional)', 'Additional Photo'];
