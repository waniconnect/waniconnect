import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from './ui/select';
import { CURRENCY_OPTIONS } from '../../config/constants';

const inputCls = 'w-full py-3 px-4 rounded-xl border border-[#E5E7EB] text-sm text-[#1A1A1A] placeholder:text-[#9CA3AF] bg-[#F8F9FB] focus:outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10 transition-all';

function Label({ children }) {
  return <label className="block text-xs font-semibold text-[#374151] mb-1.5">{children}</label>;
}

export function IncomeInput({
  label,
  amount,
  currency,
  onAmountChange,
  onCurrencyChange,
  placeholder = 'e.g. 800000',
  className = '',
}) {
  return (
    <div className={className}>
      {label && <Label>{label}</Label>}
      <div className="flex gap-2">
        <Select value={currency || 'INR'} onValueChange={onCurrencyChange}>
          <SelectTrigger className="w-[118px] flex-shrink-0 py-3 h-auto rounded-xl border-[#E5E7EB] bg-[#F8F9FB] text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CURRENCY_OPTIONS.map((c) => (
              <SelectItem key={c.code} value={c.code}>{c.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <input
          type="text"
          inputMode="decimal"
          value={amount || ''}
          onChange={(e) => onAmountChange(e.target.value)}
          placeholder={placeholder}
          className={inputCls}
        />
      </div>
    </div>
  );
}
