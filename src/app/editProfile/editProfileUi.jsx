import { ChevronDown, ChevronRight, Eye, Sparkles } from 'lucide-react';
import { MultiSelectWithOtherInput } from '../components/ui/select';
import { PARTNER_PREF_OPTIONS } from './editProfileHelpers';

const inputCls = 'w-full min-h-[54px] box-border py-3 px-4 rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] text-base text-[#1A1A1A] dark:text-[#e8e9f3] placeholder:text-[#9CA3AF] dark:placeholder:text-[#8b8fa8] bg-[#F8F9FB] dark:bg-[#252840] focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/10 transition-all';

export function FieldImpact({ children, tone = 'match' }) {
  const cls = tone === 'private'
    ? 'text-[#6B7280] dark:text-[#8b8fa8]'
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
      className="mt-4 w-full min-h-[44px] flex items-center justify-center gap-1.5 rounded-2xl border border-[#E8DDD4] dark:border-[#2d3148] text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] bg-[#FDF8F3] dark:bg-[#252840] hover:bg-[#F5E6D3] dark:hover:bg-[#2a1f14] transition-colors"
    >
      Next: {label} <ChevronRight className="w-4 h-4" />
    </button>
  );
}

export function PillFormShell({ tabs, activeTab, children, footer = null }) {
  const active = tabs.find((tab) => tab.id === activeTab);
  return (
    <div className="rounded-[28px] border border-[#E8DDD4] dark:border-[#2d3148] bg-white dark:bg-[#1c1f2e] px-4 py-4 shadow-[0_2px_12px_rgba(0,0,0,0.04)] dark:shadow-none">
      {active?.hint ? (
        <p className="text-xs text-[#9CA3AF] dark:text-[#6b7280] mb-4">{active.hint}</p>
      ) : null}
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
    <div className="grid grid-cols-3 gap-2 px-5 pb-4 border-t border-[#F3F4F6] dark:border-[#2d3148] pt-3">
      {stats.map((stat) => (
        <div key={stat.label} className="text-center">
          <p className="text-base font-bold text-[#1A1A1A] dark:text-[#e8e9f3] tabular-nums">{stat.value}</p>
          <p className="text-[10px] text-[#9CA3AF] dark:text-[#6b7280] mt-0.5">{stat.label}</p>
        </div>
      ))}
    </div>
  );
}

export function WhatsLeftCard({ items, minutes, onSelect }) {
  if (!items.length) return null;
  return (
    <div className="bg-white dark:bg-[#1c1f2e] rounded-3xl border border-[#E8DDD4] dark:border-[#2d3148] px-4 py-4 shadow-[0_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none">
      <div className="flex items-center justify-between gap-2 mb-3">
        <p className="text-sm font-bold text-[#1A1A1A] dark:text-[#e8e9f3]">What&apos;s left?</p>
        <span className="text-[11px] font-semibold text-[#6B1428] dark:text-[#E8D5A3]">~{minutes} min</span>
      </div>
      <div className="space-y-1">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.action)}
            className="w-full flex items-center gap-3 min-h-[44px] px-3 rounded-2xl text-left hover:bg-[#FDF8F3] dark:hover:bg-[#252840] transition-colors"
          >
            <span className="w-5 h-5 rounded-md border border-[#D1D5DB] dark:border-[#3c425e] flex-shrink-0" />
            <span className="text-sm text-[#374151] dark:text-[#c8cade] flex-1">{item.label}</span>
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
      className={`w-full flex items-center gap-4 bg-white dark:bg-[#1c1f2e] rounded-3xl px-4 py-4 border shadow-[0_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none active:scale-[0.99] transition-transform text-left ${
        done ? 'border-[#E8DDD4] dark:border-[#2d3148]' : 'border-[#6B1428]/25 dark:border-[#E8D5A3]/25'
      }`}
    >
      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 ${done ? 'bg-[#FDF1E8] dark:bg-[#2a2218]' : 'bg-[#6B142812] dark:bg-[#E8D5A325]'}`}>
        <Sparkles className={`w-5 h-5 ${done ? 'text-[#6B1428] dark:text-[#E8D5A3]' : 'text-[#6B1428] dark:text-[#E8D5A3]'}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-bold text-[#1A1A1A] dark:text-[#e8e9f3]">Partner Preferences</p>
        <p className="text-[11px] text-[#9CA3AF] dark:text-[#6b7280] mt-0.5">Who you&apos;re looking for — separate from your profile</p>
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

export function PartnerPreferencesForm({ f, set, onPreview }) {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-[#FDF8F3] dark:bg-[#252840] border border-[#E8DDD4] dark:border-[#2d3148] px-4 py-3">
        <p className="text-sm text-[#6B7280] dark:text-[#c8cade] leading-relaxed">
          This is about the person you hope to meet — not about you. Matches use these preferences alongside compatibility signals.
        </p>
      </div>
      <div>
        <label className="block text-[15px] font-semibold text-[#374151] dark:text-[#c8cade] mb-2">Partner Preferences</label>
        <MultiSelectWithOtherInput
          values={Array.isArray(f.expectations) ? f.expectations : []}
          onValuesChange={(v) => { set('expectations', v); if (!v.includes('Other')) set('expectationsOther', ''); }}
          options={PARTNER_PREF_OPTIONS}
          placeholder="Select preferences"
          otherValue="Other"
          otherInputValue={f.expectationsOther}
          onOtherInputChange={(v) => set('expectationsOther', v)}
          otherInputPlaceholder="Describe what you're looking for..."
        />
        <FieldImpact tone="match">Helps us surface compatible profiles in Discover.</FieldImpact>
      </div>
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

export function CollapsibleBioField({ value, onChange, expanded, onToggleExpand }) {
  return (
    <div>
      <label className="block text-[15px] font-semibold text-[#374151] dark:text-[#c8cade] mb-2">Bio / About Yourself</label>
      <textarea
        value={value}
        onChange={onChange}
        rows={expanded ? 5 : 3}
        placeholder="Tell potential matches about yourself — your personality, values, what you enjoy..."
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

export function HoroscopePreview({ f }) {
  if (!f.birthPlace && !f.birthTime && !f.birthName) return null;
  return (
    <div className="rounded-2xl border border-[#E8DDD4] dark:border-[#2d3148] bg-[#FDF8F3] dark:bg-[#252840] px-4 py-3 space-y-1">
      <p className="text-xs font-bold uppercase tracking-wide text-[#6B1428] dark:text-[#E8D5A3]">Kundali preview</p>
      {f.birthName ? <p className="text-sm text-[#374151] dark:text-[#c8cade]">Birth name: {f.birthName}</p> : null}
      {f.birthPlace ? <p className="text-sm text-[#374151] dark:text-[#c8cade]">Birth place: {f.birthPlace}</p> : null}
      {f.birthTime ? <p className="text-sm text-[#374151] dark:text-[#c8cade]">Birth time: {f.birthTime}</p> : null}
      <p className="text-[11px] text-[#9CA3AF] dark:text-[#6b7280]">Rashi, Nakshatra & Manglik are calculated automatically after save.</p>
    </div>
  );
}

export const PHOTO_SLOT_LABELS = ['Main Photo', 'Verified Selfie (optional)', 'Family Photo (optional)', 'Additional Photo'];
