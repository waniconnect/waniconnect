import { ChevronLeft, Pencil } from 'lucide-react';

/** Soft pill chip — selected = light brand tint. */
export const softChipClass = (active, { disabled = false } = {}) => {
  if (disabled) {
    return 'opacity-40 border border-border text-muted-foreground bg-card cursor-not-allowed';
  }
  return active
    ? 'bg-[#6B142814] dark:bg-[#E8D5A325] border border-[#6B1428]/35 dark:border-[#E8D5A3]/40 text-[#4A0D1C] dark:text-[#E8D5A3]'
    : 'bg-card border border-[#D1D5DB] dark:border-border text-[#6B7280] dark:text-muted-foreground hover:border-[#6B1428]/40 dark:hover:border-[#E8D5A3]/40';
};

export function SoftChipGroup({ options, value, onChange, multi = false, className = '' }) {
  const selected = multi
    ? (Array.isArray(value) ? value : [])
    : value;

  const isOn = (opt) => (multi ? selected.includes(opt) : selected === opt);

  const toggle = (opt) => {
    if (multi) {
      const next = isOn(opt) ? selected.filter((x) => x !== opt) : [...selected, opt];
      onChange(next);
      return;
    }
    onChange(selected === opt ? '' : opt);
  };

  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {options.map((opt) => {
        const on = isOn(opt);
        return (
          <button
            key={opt}
            type="button"
            onClick={() => toggle(opt)}
            className={`min-h-[40px] px-3.5 py-2 rounded-full text-[13px] font-medium transition-colors ${softChipClass(on)}`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

export const underlineInputClass =
  'w-full bg-transparent border-0 border-b border-[#D1D5DB] dark:border-border rounded-none px-0 py-2.5 text-[15px] text-foreground placeholder:text-[#9CA3AF] dark:placeholder:text-muted-foreground focus:outline-none focus:border-[#6B1428] dark:focus:border-[#E8D5A3] transition-colors';

export const underlineSelectTriggerClass =
  'w-full h-auto min-h-0 bg-transparent border-0 border-b border-[#D1D5DB] dark:border-border rounded-none px-0 py-2.5 text-[15px] shadow-none focus:ring-0 focus:border-[#6B1428] dark:focus:border-[#E8D5A3]';

export function FieldLabel({ children }) {
  return (
    <label className="block text-[13px] font-semibold text-[#4B5563] dark:text-muted-foreground mb-1.5">
      {children}
    </label>
  );
}

export function UnderlineField({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  as = 'input',
  rows = 3,
  className = '',
  ...rest
}) {
  const Comp = as === 'textarea' ? 'textarea' : 'input';
  return (
    <div className={className}>
      {label ? <FieldLabel>{label}</FieldLabel> : null}
      <Comp
        type={as === 'textarea' ? undefined : type}
        rows={as === 'textarea' ? rows : undefined}
        value={value ?? ''}
        onChange={onChange}
        placeholder={placeholder || label}
        className={`${underlineInputClass} ${as === 'textarea' ? 'resize-none min-h-[72px]' : ''}`}
        {...rest}
      />
    </div>
  );
}

export function SectionEditHeader({ title, subtitle, onClose }) {
  return (
    <header className="shrink-0 pt-[env(safe-area-inset-top)] border-b border-[#E8DDD4] dark:border-border">
      <div className="h-14 px-1 flex items-center gap-0.5">
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 inline-flex items-center justify-center min-h-[44px] min-w-[44px] text-foreground active:opacity-70"
          aria-label="Go back"
        >
          <ChevronLeft className="w-7 h-7" strokeWidth={2.25} />
        </button>
        <div className="min-w-0 flex-1 pr-3">
          <h1 className="text-[#4A0D1C] dark:text-foreground font-bold text-[1.35rem] leading-none tracking-tight truncate">
            {title}
          </h1>
        </div>
      </div>
      {subtitle ? (
        <p className="px-4 pb-3 -mt-1 text-[13px] text-[#9CA3AF] dark:text-muted-foreground leading-snug">
          {subtitle}
        </p>
      ) : null}
    </header>
  );
}

export function FixedSaveBar({ onSave, saving, saved, label = 'Save', error }) {
  return (
    <div className="shrink-0 border-t border-[#F3F4F6] dark:border-border bg-card px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {error ? <p className="text-xs text-[#EF4444] mb-2">{error}</p> : null}
      <button
        type="button"
        onClick={onSave}
        disabled={saving}
        className="w-full min-h-[52px] rounded-xl text-[16px] font-bold text-white bg-[#6B1428] hover:bg-[#5A1020] active:scale-[0.99] disabled:opacity-60 transition-all shadow-sm"
      >
        {saving ? 'Saving…' : saved ? 'Saved' : label}
      </button>
    </div>
  );
}

export function OverviewSectionCard({
  title,
  subtitle,
  onEdit,
  rows = [],
  missingLabel,
  onAddMissing,
  children,
}) {
  return (
    <div className="bg-card rounded-2xl border border-[#E8DDD4] dark:border-border shadow-[0_1px_8px_rgba(0,0,0,0.04)] dark:shadow-none overflow-hidden">
      <div className="flex items-start gap-3 px-4 pt-4 pb-2">
        <div className="flex-1 min-w-0">
          <h3 className="text-[17px] font-bold text-foreground leading-tight">{title}</h3>
          {subtitle ? (
            <p className="text-[12px] text-[#9CA3AF] dark:text-muted-foreground mt-0.5">{subtitle}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full text-[#9CA3AF] hover:bg-black/[0.05] dark:hover:bg-white/10 flex-shrink-0"
          aria-label={`Edit ${title}`}
        >
          <Pencil className="w-4 h-4" />
        </button>
      </div>

      {rows.length > 0 ? (
        <div className="px-4 pb-2 space-y-3">
          {rows.map((row) => (
            <button
              key={row.id}
              type="button"
              onClick={row.onClick || onEdit}
              className="w-full flex items-start gap-3 text-left"
            >
              {row.icon ? (
                <span className="w-9 h-9 rounded-full bg-[#F3F4F6] dark:bg-muted inline-flex items-center justify-center flex-shrink-0 text-[#6B7280]">
                  {row.icon}
                </span>
              ) : null}
              <span className="flex-1 min-w-0 pt-1">
                <span className="block text-[14px] font-semibold text-foreground leading-snug">
                  {row.primary}
                </span>
                {row.secondary ? (
                  <span className="block text-[12px] text-[#9CA3AF] dark:text-muted-foreground mt-0.5">
                    {row.secondary}
                  </span>
                ) : null}
              </span>
            </button>
          ))}
        </div>
      ) : null}

      {missingLabel ? (
        <div className="px-4 py-2 flex items-center justify-between gap-3">
          <p className="text-[13px] text-[#6B7280] dark:text-muted-foreground flex-1 min-w-0 truncate">
            {missingLabel}
          </p>
          <button
            type="button"
            onClick={onAddMissing || onEdit}
            className="text-[13px] font-bold text-[#6B1428] dark:text-[#E8D5A3] flex-shrink-0"
          >
            Add
          </button>
        </div>
      ) : null}

      {children}
    </div>
  );
}

export function EditProfileHero({
  displayName,
  photoUrl,
  onBack,
  onAddPhotos,
  onPreview,
}) {
  return (
    <div
      className="relative overflow-hidden text-white"
      style={{ background: 'linear-gradient(180deg, #1A0A10 0%, #4A0D1C 55%, #6B1428 100%)' }}
    >
      <div className="flex items-center justify-between px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full hover:bg-white/10"
          aria-label="Back"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <button
          type="button"
          onClick={onAddPhotos}
          className="min-h-[36px] px-3 rounded-lg border border-white/70 text-[12px] font-semibold inline-flex items-center gap-1.5 hover:bg-white/10"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <path d="M21 15l-5-5L5 21" />
          </svg>
          Add Photos
        </button>
        <button
          type="button"
          onClick={onPreview}
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full hover:bg-white/10"
          aria-label="Preview profile"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </button>
      </div>

      <div className="flex flex-col items-center px-5 pb-6 pt-2">
        <div className="w-28 h-28 rounded-full overflow-hidden bg-white/10 border border-white/20 flex items-center justify-center">
          {photoUrl ? (
            <img src={photoUrl} alt="" className="w-full h-full object-cover" />
          ) : (
            <svg width="64" height="64" viewBox="0 0 24 24" fill="currentColor" className="text-white/40" aria-hidden>
              <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v1.2h19.2v-1.2c0-3.2-6.4-4.8-9.6-4.8z" />
            </svg>
          )}
        </div>
        <p className="mt-3 text-[20px] font-bold tracking-tight">{displayName}</p>
      </div>
    </div>
  );
}
