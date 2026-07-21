export function DeceasedToggle({ checked, onChange, compact = false }) {
  return (
    <label className="flex cursor-pointer select-none items-center gap-2">
      <span className={`${compact ? 'text-[11px]' : 'text-xs'} font-medium text-[#6B7280]`}>
        Late / Deceased
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-[#6B1428]' : 'bg-[#E5E7EB]'
        }`}
      >
        <span
          className={`inline-block size-3.5 rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-[18px]' : 'translate-x-0.5'
          }`}
        />
      </button>
    </label>
  );
}

export function setDeceasedWithLateTitle(setField, titleField, deceasedField, nextChecked) {
  setField(deceasedField, nextChecked);
  if (nextChecked) {
    setField(titleField, 'Late.');
  } else {
    setField(titleField, '');
  }
}
