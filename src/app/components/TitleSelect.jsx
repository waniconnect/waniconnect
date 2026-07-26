import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from './ui/select';
import { cn } from './ui/utils';
import { TITLES } from '../../config/constants';

/** Matches `flowInputCls` height via parent `items-stretch` (signup account name row). */
export const flowTitleTriggerCls = cn(
  'w-[96px] flex-shrink-0 self-stretch h-auto min-h-0 rounded-2xl border border-[#E8DDD4] bg-white',
  'px-2.5 py-0 text-base text-[#1A1A1A] shadow-none',
  'hover:border-[#6B1428] focus-visible:border-[#6B1428] focus-visible:ring-2 focus-visible:ring-[#6B1428]/12',
  'data-[placeholder]:text-[#A69384]',
  'disabled:cursor-not-allowed disabled:opacity-70',
);

/**
 * Matches standard form inputs (`py-3` + `text-sm` + border ≈ 46px)
 * used in family / edit-profile title columns.
 */
export const formTitleTriggerCls = cn(
  'w-full h-[46px] min-h-[46px] box-border rounded-xl border border-[#E5E7EB] bg-white',
  'px-2 py-0 text-sm text-[#1A1A1A] shadow-none',
  'hover:border-[#6B1428] focus-visible:border-[#6B1428] focus-visible:ring-2 focus-visible:ring-[#6B1428]/10',
  'data-[placeholder]:text-[#9CA3AF]',
  'disabled:cursor-not-allowed disabled:opacity-70',
);

/**
 * Title / alias dropdown aligned with adjacent name inputs.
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
        className={cn(
          variant === 'flow' ? flowTitleTriggerCls : formTitleTriggerCls,
          className,
        )}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent position="popper" sideOffset={6}>
        {TITLES.map((t) => (
          <SelectItem key={t} value={t}>{t}</SelectItem>
        ))}
        {includeOther ? <SelectItem value="Other">Other</SelectItem> : null}
      </SelectContent>
    </Select>
  );
}
