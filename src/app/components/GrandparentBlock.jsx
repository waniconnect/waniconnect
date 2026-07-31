import { User } from 'lucide-react';
import { StoredPhoneInput } from './PhoneInput';
import { DeceasedToggle } from './DeceasedToggle';

const inputCls = 'w-full h-[46px] box-border py-0 px-4 rounded-xl border border-[#E5E7EB] text-sm text-[#1A1A1A] placeholder:text-[#9CA3AF] bg-[#F8F9FB] focus:outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10 transition-all';

function Label({ children }) {
  return <label className="block text-xs font-semibold text-[#374151] mb-1.5">{children}</label>;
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
          onChange={(checked) => set(isDeceasedKey, checked)}
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label>Full Name</Label>
          <input type="text" value={f[`${prefix}Name`] || ''} onChange={(e) => set(`${prefix}Name`, e.target.value)} placeholder="Full name" className={inputCls} />
        </div>
        {!isDeceased && (
          <div>
            <StoredPhoneInput label="Mobile Number" value={f[`${prefix}Mobile`] || ''} onChange={(v) => set(`${prefix}Mobile`, v)} placeholder="Phone number" />
          </div>
        )}
        <div className={isDeceased ? 'sm:col-span-2' : ''}>
          <Label>City / Native Place</Label>
          <input type="text" value={f[`${prefix}City`] || ''} onChange={(e) => set(`${prefix}City`, e.target.value)} placeholder="e.g. Manmad" className={inputCls} />
        </div>
      </div>
    </div>
  );
}
