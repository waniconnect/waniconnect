import { ChevronRight, Mic, Search, X } from 'lucide-react';

const ICON_TONES = {
  maroon: { bg: '#6B1428', fg: '#FFFFFF' },
  gold: { bg: '#C4A052', fg: '#FFFFFF' },
  green: { bg: '#2F8A4E', fg: '#FFFFFF' },
  blue: { bg: '#2F6FAD', fg: '#FFFFFF' },
  teal: { bg: '#1F7A72', fg: '#FFFFFF' },
  amber: { bg: '#C47B1A', fg: '#FFFFFF' },
  rose: { bg: '#B4234A', fg: '#FFFFFF' },
  slate: { bg: '#5C534C', fg: '#FFFFFF' },
  danger: { bg: '#EF4444', fg: '#FFFFFF' },
};

export function SettingsIcon({ icon: Icon, tone = 'maroon' }) {
  const colors = ICON_TONES[tone] || ICON_TONES.maroon;
  return (
    <span
      className="wani-settings-icon"
      style={{ background: colors.bg, color: colors.fg }}
      aria-hidden="true"
    >
      {Icon ? <Icon className="w-[15px] h-[15px]" strokeWidth={2.35} /> : null}
    </span>
  );
}

export function SettingsToggle({ enabled, onToggle, disabled = false, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label={label}
      onClick={(event) => {
        event.stopPropagation();
        onToggle?.();
      }}
      disabled={disabled}
      className={`wani-settings-toggle ${enabled ? 'is-on' : ''} ${disabled ? 'is-disabled' : ''}`}
    >
      <span className="wani-settings-toggle-knob" />
    </button>
  );
}

export function SettingsGroup({ children, footer, className = '' }) {
  return (
    <section className={`wani-settings-group ${className}`.trim()}>
      <div className="wani-settings-group-body">{children}</div>
      {footer ? <p className="wani-settings-group-footer">{footer}</p> : null}
    </section>
  );
}

export function SettingsSectionLabel({ children }) {
  return <p className="wani-settings-section-label">{children}</p>;
}

export function SettingsFootnote({ children }) {
  return <p className="wani-settings-footnote">{children}</p>;
}

export function SettingsRow({
  icon,
  tone = 'maroon',
  label,
  sublabel,
  value,
  onClick,
  trailing,
  toggle,
  danger = false,
  disabled = false,
  focusId,
  chevron,
}) {
  const showChevron = chevron ?? Boolean(onClick && !toggle && !trailing);
  const content = (
    <>
      {icon ? <SettingsIcon icon={icon} tone={danger ? 'danger' : tone} /> : null}
      <span className="wani-settings-row-copy">
        <span className={`wani-settings-row-label ${danger ? 'is-danger' : ''}`}>{label}</span>
        {sublabel ? <span className="wani-settings-row-sub">{sublabel}</span> : null}
      </span>
      {value ? <span className="wani-settings-row-value">{value}</span> : null}
      {toggle || null}
      {trailing || null}
      {showChevron ? <ChevronRight className="wani-settings-chevron" strokeWidth={2.2} /> : null}
    </>
  );

  const shared = {
    className: `wani-settings-row ${onClick ? 'is-button' : ''} ${disabled ? 'is-disabled' : ''}`,
    'data-settings-focus': focusId || undefined,
  };

  if (onClick) {
    return (
      <button type="button" onClick={onClick} disabled={disabled} {...shared}>
        {content}
      </button>
    );
  }

  return <div {...shared}>{content}</div>;
}

export function SettingsProfileCard({ initials, name, subtitle, onClick }) {
  return (
    <button type="button" onClick={onClick} className="wani-settings-profile">
      <span className="wani-settings-profile-avatar" aria-hidden="true">
        {initials}
      </span>
      <span className="wani-settings-profile-copy">
        <span className="wani-settings-profile-name">{name}</span>
        {subtitle ? <span className="wani-settings-profile-sub">{subtitle}</span> : null}
      </span>
      <ChevronRight className="wani-settings-chevron" strokeWidth={2.2} />
    </button>
  );
}

export function SettingsLargeTitle({ children }) {
  return <h1 className="wani-settings-large-title">{children}</h1>;
}

export function SettingsSearchBar({
  value,
  onChange,
  placeholder,
  clearLabel,
  micLabel,
  onMic,
  micSupported = false,
  listening = false,
}) {
  return (
    <div className="wani-settings-search-dock">
      <label className="wani-settings-search">
        <Search className="wani-settings-search-icon" strokeWidth={2.2} aria-hidden="true" />
        <input
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          enterKeyHint="search"
          aria-label={placeholder}
        />
        {value ? (
          <button
            type="button"
            className="wani-settings-search-action"
            onClick={() => onChange('')}
            aria-label={clearLabel}
          >
            <X className="w-4 h-4" strokeWidth={2.3} />
          </button>
        ) : micSupported ? (
          <button
            type="button"
            className={`wani-settings-search-action ${listening ? 'is-listening' : ''}`}
            onClick={onMic}
            aria-label={micLabel}
          >
            <Mic className="w-4 h-4" strokeWidth={2.3} />
          </button>
        ) : null}
      </label>
    </div>
  );
}
