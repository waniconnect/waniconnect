import { User } from 'lucide-react';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../components/ui/select';
import { StoredPhoneInput } from './PhoneInput';
import { DeceasedToggle, setDeceasedWithLateTitle } from './DeceasedToggle';
import { TITLES } from '../../config/constants';

const inputCls = 'w-full py-3 px-4 rounded-xl border border-[#E5E7EB] text-sm text-[#1A1A1A] placeholder:text-[#9CA3AF] bg-[#F8F9FB] focus:outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10 transition-all';

function Label({ children }) {
  return <label className="block text-xs font-semibold text-[#374151] mb-1.5">{children}</label>;
}

function TitleSelect({ value, onChange, disabled = false }) {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger className="w-[90px] flex-shrink-0 disabled:cursor-not-allowed disabled:opacity-70">
        <SelectValue placeholder="Title" />
      </SelectTrigger>
      <SelectContent>
        {TITLES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

export function GrandparentBlock({ f, set, prefix, title }) {
  const isDeceasedKey = `${prefix}IsDeceased`;
  const isDeceased = Boolean(f[isDeceasedKey]);

  return (
    <div>
      <div className="flex items-center gap-2.5 mb-4">
        <div className="w-7 h-7 rounded-lg bg-[#F5F3FF] flex items-center justify-center flex-shrink-0">
          <User className="w-3.5 h-3.5 text-[#6C5CE7]" />
        </div>
        <span className="text-sm font-bold text-[#1A1A1A] flex-1">{title}</span>
        <DeceasedToggle
          checked={isDeceased}
          onChange={(checked) => setDeceasedWithLateTitle(
            set,
            `${prefix}Title`,
            isDeceasedKey,
            checked,
          )}
        />
      </div>
      <div className="grid grid-cols-[90px_1fr_1fr] gap-2">
        <div>
          <Label>Title</Label>
          <TitleSelect value={f[`${prefix}Title`]} onChange={(v) => set(`${prefix}Title`, v)} disabled={isDeceased} />
        </div>
        <div>
          <Label>Full Name</Label>
          <input type="text" value={f[`${prefix}Name`] || ''} onChange={(e) => set(`${prefix}Name`, e.target.value)} placeholder="Full name" className={inputCls} />
        </div>
        <div>
          <Label>Occupation</Label>
          <input type="text" value={f[`${prefix}Occupation`] || ''} onChange={(e) => set(`${prefix}Occupation`, e.target.value)} placeholder="e.g. Retired Farmer" className={inputCls} />
        </div>
        {!isDeceased && (
          <div className="col-span-2">
            <StoredPhoneInput label="Mobile Number" value={f[`${prefix}Mobile`] || ''} onChange={(v) => set(`${prefix}Mobile`, v)} placeholder="Phone number" />
          </div>
        )}
        <div className={isDeceased ? 'col-span-3' : ''}>
          <Label>City / Native Place</Label>
          <input type="text" value={f[`${prefix}City`] || ''} onChange={(e) => set(`${prefix}City`, e.target.value)} placeholder="e.g. Manmad" className={inputCls} />
        </div>
      </div>
    </div>
  );
}
