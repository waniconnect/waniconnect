/** Shared height for Matches section chips and Home Matrimony/Wedding chips. */
export const SECTION_CHIP_HEIGHT_CLASS = 'h-16';

/** Outer row under page headers (Matches tabs / Home mode switcher). */
export const SECTION_CHIP_ROW_WRAP_CLASS = 'mt-3.5';
export const SECTION_CHIP_ROW_CLASS = 'flex items-stretch gap-1.5';

/** Base chip layout — icon above label, equal flex width. */
export const SECTION_CHIP_BASE_CLASS =
  `relative flex-1 basis-0 min-w-0 ${SECTION_CHIP_HEIGHT_CLASS} box-border flex flex-col items-center justify-center gap-1.5 rounded-xl px-1 border transition-colors`;

export const SECTION_CHIP_ICON_CLASS = 'w-6 h-6 shrink-0';
export const SECTION_CHIP_LABEL_STYLE = { fontSize: 'clamp(0.625rem, 2.7vw, 0.75rem)' };
