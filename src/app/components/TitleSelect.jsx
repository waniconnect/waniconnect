import {
  Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue,
} from './ui/select';
import { cn } from './ui/utils';
import { TITLES } from '../../config/constants';

/** Matches `flowInputCls` height via parent `items-stretch` (signup account name row). */
export const flowTitleTriggerCls = cn(
  'w-[108px] sm:w-[112px] flex-shrink-0 self-stretch h-auto min-h-0 rounded-2xl',
  'border border-[#E8DDD4] dark:border-[#2d3148] bg-white dark:bg-[#1c1f2e]',
  'px-2.5 py-0 text-base text-[#4A0D1C] dark:text-[#e8e9f3] shadow-none',
  'hover:border-[#6B1428] dark:hover:border-[#E8D5A3]',
  'focus-visible:border-[#6B1428] focus-visible:ring-2 focus-visible:ring-[#6B1428]/12',
  'dark:focus-visible:border-[#E8D5A3] dark:focus-visible:ring-[#E8D5A3]/20',
  'data-[placeholder]:text-[#A69384] dark:data-[placeholder]:text-[#8b8fa8]',
  'disabled:cursor-not-allowed disabled:opacity-70',
  'touch-manipulation',
);

/**
 * Matches standard form inputs used in family / edit-profile title columns.
 */
export const formTitleTriggerCls = cn(
  'w-full h-[46px] min-h-[46px] box-border rounded-xl',
  'border border-[#E8DDD4] dark:border-[#2d3148] bg-white dark:bg-[#1c1f2e]',
  'px-2 py-0 text-sm text-[#4A0D1C] dark:text-[#e8e9f3] shadow-none',
  'hover:border-[#6B1428] dark:hover:border-[#E8D5A3]',
  'focus-visible:border-[#6B1428] focus-visible:ring-2 focus-visible:ring-[#6B1428]/12',
  'dark:focus-visible:border-[#E8D5A3] dark:focus-visible:ring-[#E8D5A3]/20',
  'data-[placeholder]:text-[#A69384] dark:data-[placeholder]:text-[#8b8fa8]',
  'disabled:cursor-not-allowed disabled:opacity-70',
  'touch-manipulation',
);

/**
 * Title / alias dropdown aligned with adjacent name inputs.
 * Themed for cream/maroon PWA surfaces; portal + safe padding so it clears
 * mobile chrome and signup overlays.
 * @param {'flow' | 'form'} variant
 */
export function TitleSelect({
  value,
  onChange,
  disabled = false,
  includeOther = false,
  variant = 'form',
  className,
  placeholder = 'Title',
}) {
  return (
    <Select value={value || undefined} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger
        aria-label={placeholder}
        className={cn(
          variant === 'flow' ? flowTitleTriggerCls : formTitleTriggerCls,
          className,
        )}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent
        position="popper"
        side="bottom"
        align="start"
        sideOffset={8}
        collisionPadding={{ top: 16, bottom: 24, left: 12, right: 12 }}
        className={cn(
          'min-w-[9.5rem]',
          variant === 'flow' && 'min-w-[11rem]',
        )}
      >
        <SelectGroup>
          <SelectLabel>Title</SelectLabel>
          {TITLES.map((t) => (
            <SelectItem key={t} value={t}>
              {t.trim()}
            </SelectItem>
          ))}
          {includeOther ? <SelectItem value="Other">Other</SelectItem> : null}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
