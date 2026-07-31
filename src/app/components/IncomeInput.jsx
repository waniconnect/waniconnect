import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from './ui/select';
import { CurrencySelect } from './CurrencySelect';
import { CURRENCY_OPTIONS } from '../../config/constants';
import {
  currencyUsesLpa,
  sanitizeAmountInput,
  storedIncomeToPackageValue,
  packageValueToStoredIncome,
} from '../../config/currencyOptions';
import { PackageIncomeField } from './PackageIncomeField';

/**
 * Legacy income row — prefers international PackageIncomeField when `mode="package"`.
 * Default keeps simple amount + currency for additional income sources.
 */
export function IncomeInput({
  label,
  amount,
  currency,
  onAmountChange,
  onCurrencyChange,
  placeholder = 'e.g. 800000',
  className = '',
  mode = 'absolute',
}) {
  if (mode === 'package') {
    const code = currency || 'INR';
    return (
      <PackageIncomeField
        className={className}
        label={label}
        currency={code}
        value={storedIncomeToPackageValue(amount, code)}
        onCurrencyChange={(next) => {
          onCurrencyChange?.(next);
          onAmountChange?.('');
        }}
        onValueChange={(v) => onAmountChange?.(packageValueToStoredIncome(v, code))}
      />
    );
  }

  return (
    <div className={className}>
      {label ? (
        <label className="block text-xs font-semibold text-[#374151] dark:text-muted-foreground mb-1.5">
          {label}
        </label>
      ) : null}
      <div className="flex gap-2">
        <CurrencySelect
          value={currency || 'INR'}
          onChange={onCurrencyChange}
          wrapperClassName="relative w-[88px] flex-shrink-0"
        />
        <input
          type="text"
          inputMode="decimal"
          value={amount || ''}
          onChange={(e) => onAmountChange(sanitizeAmountInput(e.target.value))}
          placeholder={currencyUsesLpa(currency) ? 'e.g. absolute rupees or use Package mode' : placeholder}
          className="w-full py-3 px-4 rounded-xl border border-[#E5E7EB] dark:border-border text-sm text-foreground placeholder:text-[#9CA3AF] bg-[#F8F9FB] dark:bg-muted focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/10 transition-all"
        />
      </div>
    </div>
  );
}

/** @deprecated Prefer CurrencySelect — kept for rare Select-only call sites */
export function CurrencyCodeSelect({ value, onChange }) {
  return (
    <Select value={value || 'INR'} onValueChange={onChange}>
      <SelectTrigger className="w-[118px] flex-shrink-0 py-3 h-auto rounded-xl">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {CURRENCY_OPTIONS.map((c) => (
          <SelectItem key={c.code} value={c.code}>{c.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
