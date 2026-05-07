import { Home, Users, User, Plus, Trash2 } from 'lucide-react';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../../components/ui/select';
import { TITLES, FAMILY_TYPE_OPTIONS, SIBLING_TYPE_OPTIONS } from '../../../config/constants';

const inputCls = 'w-full py-3 px-4 rounded-xl border border-[#E5E7EB] text-sm text-[#1A1A1A] placeholder:text-[#9CA3AF] bg-[#F8F9FB] focus:outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10 transition-all';

function Label({ children }) {
  return <label className="block text-xs font-semibold text-[#374151] mb-1.5">{children}</label>;
}

function ButtonGroup({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(value === opt ? '' : opt)}
          className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-all border ${
            value === opt
              ? 'bg-[#6C5CE7] border-[#6C5CE7] text-white'
              : 'bg-white border-[#E5E7EB] text-[#6B7280] hover:border-[#6C5CE7] hover:text-[#6C5CE7]'
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

function TitleSelect({ value, onChange }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-[90px] flex-shrink-0">
        <SelectValue placeholder="Title" />
      </SelectTrigger>
      <SelectContent>
        {TITLES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

function SectionHeader({ icon: Icon, title }) {
  return (
    <div className="flex items-center gap-2.5 mb-4">
      <div className="w-7 h-7 rounded-lg bg-[#F5F3FF] flex items-center justify-center flex-shrink-0">
        <Icon className="w-3.5 h-3.5 text-[#6C5CE7]" />
      </div>
      <span className="text-sm font-bold text-[#1A1A1A]">{title}</span>
    </div>
  );
}

export function SignupStep5({
  f, set,
  siblings, setSib, addSibling, removeSibling,
  kakas, setKaka, addKaka, removeKaka,
  mamas, setMama, addMama, removeMama,
  fuvas, setFuva, addFuva, removeFuva,
  mavsas, setMavsa, addMavsa, removeMavsa,
  customRelatives, setCustomRel, addCustomRelative, removeCustomRelative,
  addresses, setAddr, addAddress, removeAddress,
}) {
  return (
    <div className="space-y-6">

      {/* â”€â”€ Family Overview â”€â”€ */}
      <div className="space-y-4">
        <SectionHeader icon={Users} title="Family Overview" />
        <div>
          <Label>Family Type</Label>
          <ButtonGroup options={FAMILY_TYPE_OPTIONS} value={f.familyType} onChange={(v) => set('familyType', v)} />
        </div>
      </div>

      <div className="h-px bg-[#F3F4F6]" />

      {/* â”€â”€ Father's Details â”€â”€ */}
      <div>
        <SectionHeader icon={User} title="Father's Details" />
        <div className="grid grid-cols-[90px_1fr_1fr] gap-2">
          <div>
            <Label>Title</Label>
            <TitleSelect value={f.fatherTitle} onChange={(v) => set('fatherTitle', v)} />
          </div>
          <div>
            <Label>Full Name</Label>
            <input type="text" value={f.fatherName} onChange={(e) => set('fatherName', e.target.value)} placeholder="Full name" className={inputCls} />
          </div>
          <div>
            <Label>Occupation</Label>
            <input type="text" value={f.fatherOccupation} onChange={(e) => set('fatherOccupation', e.target.value)} placeholder="e.g. Business, Government Service" className={inputCls} />
          </div>
          <div className="col-span-2">
            <Label>Mobile Number</Label>
            <input type="tel" value={f.fatherMobile} onChange={(e) => set('fatherMobile', e.target.value)} placeholder="+91 XXXXX XXXXX" className={inputCls} />
          </div>
          <div>
            <Label>City</Label>
            <input type="text" value={f.fatherCity} onChange={(e) => set('fatherCity', e.target.value)} placeholder="e.g. Pune" className={inputCls} />
          </div>
        </div>
      </div>

      <div className="h-px bg-[#F3F4F6]" />

      {/* â”€â”€ Mother's Details â”€â”€ */}
      <div>
        <SectionHeader icon={User} title="Mother's Details" />
        <div className="grid grid-cols-[90px_1fr_1fr] gap-2">
          <div>
            <Label>Title</Label>
            <TitleSelect value={f.motherTitle} onChange={(v) => set('motherTitle', v)} />
          </div>
          <div>
            <Label>Full Name</Label>
            <input type="text" value={f.motherName} onChange={(e) => set('motherName', e.target.value)} placeholder="Full name" className={inputCls} />
          </div>
          <div>
            <Label>Occupation</Label>
            <input type="text" value={f.motherOccupation} onChange={(e) => set('motherOccupation', e.target.value)} placeholder="e.g. Homemaker, Teacher" className={inputCls} />
          </div>
          <div className="col-span-2">
            <Label>Mobile Number</Label>
            <input type="tel" value={f.motherMobile} onChange={(e) => set('motherMobile', e.target.value)} placeholder="+91 XXXXX XXXXX" className={inputCls} />
          </div>
          <div>
            <Label>City</Label>
            <input type="text" value={f.motherCity} onChange={(e) => set('motherCity', e.target.value)} placeholder="e.g. Pune" className={inputCls} />
          </div>
        </div>
      </div>

      <div className="h-px bg-[#F3F4F6]" />

      {/* â”€â”€ Siblings â”€â”€ */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#F5F3FF] flex items-center justify-center flex-shrink-0">
              <Users className="w-3.5 h-3.5 text-[#6C5CE7]" />
            </div>
            <span className="text-sm font-bold text-[#1A1A1A]">Siblings</span>
          </div>
          <button type="button" onClick={addSibling} className="flex items-center gap-1.5 text-xs font-semibold text-[#6C5CE7] bg-[#F5F3FF] border border-[#EDE9FE] hover:bg-[#EDE9FE] px-3 py-1.5 rounded-lg transition-colors">
            <Plus className="w-3.5 h-3.5" /> Add Sibling
          </button>
        </div>
        {siblings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8F9FB] py-5 text-center">
            <p className="text-xs text-[#9CA3AF]">No siblings added yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {siblings.map((sib, idx) => (
              <div key={idx} className="border border-[#E5E7EB] rounded-xl p-4 bg-[#FAFAFA] space-y-3">
                {/* Header: brother/sister toggle + remove */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex border border-[#E5E7EB] rounded-lg overflow-hidden text-xs font-semibold">
                      {SIBLING_TYPE_OPTIONS.map((t) => (
                        <button key={t} type="button" onClick={() => setSib(idx, 'type', t)}
                          className={`px-3 py-1.5 transition-colors ${sib.type === t ? 'bg-[#6C5CE7] text-white' : 'bg-white text-[#6B7280] hover:text-[#6C5CE7]'}`}>
                          {t}
                        </button>
                      ))}
                    </div>
                    <span className="text-xs text-[#9CA3AF]">#{idx + 1}</span>
                  </div>
                  <button type="button" onClick={() => removeSibling(idx)} className="w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                {/* Basic fields */}
                <div className="grid grid-cols-[90px_1fr_1fr] gap-2">
                  <div>
                    <Label>Title</Label>
                    <TitleSelect value={sib.title} onChange={(v) => setSib(idx, 'title', v)} />
                  </div>
                  <div>
                    <Label>Full Name</Label>
                    <input type="text" value={sib.name} onChange={(e) => setSib(idx, 'name', e.target.value)} placeholder="Full name" className={inputCls} />
                  </div>
                  <div>
                    <Label>Occupation / Company</Label>
                    <input type="text" value={sib.occupation} onChange={(e) => setSib(idx, 'occupation', e.target.value)} placeholder="e.g. Engineer at TCS" className={inputCls} />
                  </div>
                  <div className="col-span-2">
                    <Label>Mobile Number</Label>
                    <input type="tel" value={sib.mobile} onChange={(e) => setSib(idx, 'mobile', e.target.value)} placeholder="+91 XXXXX XXXXX" className={inputCls} />
                  </div>
                  <div>
                    <Label>City</Label>
                    <input type="text" value={sib.city || ''} onChange={(e) => setSib(idx, 'city', e.target.value)} placeholder="e.g. Mumbai" className={inputCls} />
                  </div>
                  <div className="col-span-3">
                    <Label>Education</Label>
                    <input type="text" value={sib.education} onChange={(e) => setSib(idx, 'education', e.target.value)} placeholder="e.g. B.Tech" className={inputCls} />
                  </div>
                </div>
                {/* Married toggle */}
                <div className="flex items-center gap-3 pt-3 border-t border-[#F3F4F6]">
                  <span className="text-xs font-semibold text-[#374151]">Married?</span>
                  <button type="button" onClick={() => setSib(idx, 'isMarried', !sib.isMarried)}
                    className={`relative inline-flex h-5 w-9 flex-shrink-0 items-center rounded-full transition-colors ${sib.isMarried ? 'bg-[#6C5CE7]' : 'bg-[#E5E7EB]'}`}>
                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${sib.isMarried ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
                  </button>
                  <span className={`text-xs font-semibold ${sib.isMarried ? 'text-[#6C5CE7]' : 'text-[#9CA3AF]'}`}>{sib.isMarried ? 'Yes' : 'No'}</span>
                </div>
                {/* Spouse + FIL details if married */}
                {sib.isMarried && (
                  <div className="space-y-3 pt-3 border-t border-[#F3F4F6]">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF]">
                      {sib.type === 'Brother' ? "Brother's Wife" : "Sister's Husband"}
                    </p>
                    <div className="grid grid-cols-[90px_1fr_1fr] gap-2">
                      <div>
                        <Label>Title</Label>
                        <TitleSelect value={sib.spouseTitle} onChange={(v) => setSib(idx, 'spouseTitle', v)} />
                      </div>
                      <div>
                        <Label>Spouse Name</Label>
                        <input type="text" value={sib.spouseName} onChange={(e) => setSib(idx, 'spouseName', e.target.value)} placeholder="Full name" className={inputCls} />
                      </div>
                      <div>
                        <Label>Occupation / Company</Label>
                        <input type="text" value={sib.spouseOccupation} onChange={(e) => setSib(idx, 'spouseOccupation', e.target.value)} placeholder="e.g. Doctor at SKIMS" className={inputCls} />
                      </div>
                      <div className="col-span-2">
                        <Label>Spouse Mobile</Label>
                        <input type="tel" value={sib.spouseMobile} onChange={(e) => setSib(idx, 'spouseMobile', e.target.value)} placeholder="+91 XXXXX XXXXX" className={inputCls} />
                      </div>
                      <div>
                        <Label>Spouse City</Label>
                        <input type="text" value={sib.spouseCity || ''} onChange={(e) => setSib(idx, 'spouseCity', e.target.value)} placeholder="e.g. Srinagar" className={inputCls} />
                      </div>
                      <div className="col-span-3">
                        <Label>Spouse Education</Label>
                        <input type="text" value={sib.spouseEducation} onChange={(e) => setSib(idx, 'spouseEducation', e.target.value)} placeholder="e.g. MBBS" className={inputCls} />
                      </div>
                    </div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF] mt-1">Father-in-Law</p>
                    <div className="grid grid-cols-[90px_1fr_1fr] gap-2">
                      <div>
                        <Label>Title</Label>
                        <TitleSelect value={sib.filTitle} onChange={(v) => setSib(idx, 'filTitle', v)} />
                      </div>
                      <div>
                        <Label>Full Name</Label>
                        <input type="text" value={sib.filName} onChange={(e) => setSib(idx, 'filName', e.target.value)} placeholder="Full name" className={inputCls} />
                      </div>
                      <div>
                        <Label>Occupation</Label>
                        <input type="text" value={sib.filOccupation} onChange={(e) => setSib(idx, 'filOccupation', e.target.value)} placeholder="e.g. Retired Government Officer" className={inputCls} />
                      </div>
                      <div className="col-span-2">
                        <Label>Mobile Number</Label>
                        <input type="tel" value={sib.filMobile} onChange={(e) => setSib(idx, 'filMobile', e.target.value)} placeholder="+91 XXXXX XXXXX" className={inputCls} />
                      </div>
                      <div>
                        <Label>City</Label>
                        <input type="text" value={sib.filCity || ''} onChange={(e) => setSib(idx, 'filCity', e.target.value)} placeholder="e.g. Delhi" className={inputCls} />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="h-px bg-[#F3F4F6]" />

      {/* â”€â”€ Paternal Grandfather â”€â”€ */}
      <div>
        <SectionHeader icon={User} title="Paternal Grandfather" />
        <div className="grid grid-cols-[90px_1fr_1fr] gap-2">
          <div>
            <Label>Title</Label>
            <TitleSelect value={f.paternalGrandTitle} onChange={(v) => set('paternalGrandTitle', v)} />
          </div>
          <div>
            <Label>Full Name</Label>
            <input type="text" value={f.paternalGrandName} onChange={(e) => set('paternalGrandName', e.target.value)} placeholder="Full name" className={inputCls} />
          </div>
          <div>
            <Label>Occupation</Label>
            <input type="text" value={f.paternalGrandOccupation} onChange={(e) => set('paternalGrandOccupation', e.target.value)} placeholder="e.g. Retired Farmer" className={inputCls} />
          </div>
          <div className="col-span-2">
            <Label>Mobile Number</Label>
            <input type="tel" value={f.paternalGrandMobile} onChange={(e) => set('paternalGrandMobile', e.target.value)} placeholder="+91 XXXXX XXXXX" className={inputCls} />
          </div>
          <div>
            <Label>City</Label>
            <input type="text" value={f.paternalGrandCity} onChange={(e) => set('paternalGrandCity', e.target.value)} placeholder="e.g. Nashik" className={inputCls} />
          </div>
        </div>
      </div>

      <div className="h-px bg-[#F3F4F6]" />

      {/* â”€â”€ Maternal Grandfather â”€â”€ */}
      <div>
        <SectionHeader icon={User} title="Maternal Grandfather" />
        <div className="grid grid-cols-[90px_1fr_1fr] gap-2">
          <div>
            <Label>Title</Label>
            <TitleSelect value={f.maternalGrandTitle} onChange={(v) => set('maternalGrandTitle', v)} />
          </div>
          <div>
            <Label>Full Name</Label>
            <input type="text" value={f.maternalGrandName} onChange={(e) => set('maternalGrandName', e.target.value)} placeholder="Full name" className={inputCls} />
          </div>
          <div>
            <Label>Occupation</Label>
            <input type="text" value={f.maternalGrandOccupation} onChange={(e) => set('maternalGrandOccupation', e.target.value)} placeholder="e.g. Retired Teacher" className={inputCls} />
          </div>
          <div className="col-span-2">
            <Label>Mobile Number</Label>
            <input type="tel" value={f.maternalGrandMobile} onChange={(e) => set('maternalGrandMobile', e.target.value)} placeholder="+91 XXXXX XXXXX" className={inputCls} />
          </div>
          <div>
            <Label>City</Label>
            <input type="text" value={f.maternalGrandCity} onChange={(e) => set('maternalGrandCity', e.target.value)} placeholder="e.g. Aurangabad" className={inputCls} />
          </div>
        </div>
      </div>

      <div className="h-px bg-[#F3F4F6]" />

      {/* â”€â”€ Kaka (Paternal Uncle) â”€â”€ */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#F5F3FF] flex items-center justify-center flex-shrink-0">
              <User className="w-3.5 h-3.5 text-[#6C5CE7]" />
            </div>
            <span className="text-sm font-bold text-[#1A1A1A]">Kaka <span className="text-xs font-normal text-[#9CA3AF]">(Paternal Uncle)</span></span>
          </div>
          <button type="button" onClick={addKaka} className="flex items-center gap-1.5 text-xs font-semibold text-[#6C5CE7] bg-[#F5F3FF] border border-[#EDE9FE] hover:bg-[#EDE9FE] px-3 py-1.5 rounded-lg transition-colors">
            <Plus className="w-3.5 h-3.5" /> Add More
          </button>
        </div>
        {kakas.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8F9FB] py-5 text-center">
            <p className="text-xs text-[#9CA3AF]">No Kaka added</p>
          </div>
        ) : (
          <div className="space-y-3">
            {kakas.map((k, idx) => (
              <div key={idx} className="border border-[#E5E7EB] rounded-xl p-4 bg-[#FAFAFA]">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF]">Kaka {idx + 1}</span>
                  <button type="button" onClick={() => removeKaka(idx)} className="w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-[90px_1fr_1fr] gap-2">
                  <div>
                    <Label>Title</Label>
                    <TitleSelect value={k.title} onChange={(v) => setKaka(idx, 'title', v)} />
                  </div>
                  <div>
                    <Label>Full Name</Label>
                    <input type="text" value={k.name} onChange={(e) => setKaka(idx, 'name', e.target.value)} placeholder="Full name" className={inputCls} />
                  </div>
                  <div>
                    <Label>Occupation</Label>
                    <input type="text" value={k.occupation} onChange={(e) => setKaka(idx, 'occupation', e.target.value)} placeholder="e.g. Government Service" className={inputCls} />
                  </div>
                  <div className="col-span-2">
                    <Label>Mobile Number</Label>
                    <input type="tel" value={k.mobile} onChange={(e) => setKaka(idx, 'mobile', e.target.value)} placeholder="+91 XXXXX XXXXX" className={inputCls} />
                  </div>
                  <div>
                    <Label>City</Label>
                    <input type="text" value={k.city || ''} onChange={(e) => setKaka(idx, 'city', e.target.value)} placeholder="e.g. Nashik" className={inputCls} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="h-px bg-[#F3F4F6]" />

      {/* â”€â”€ Mama (Maternal Uncle) â”€â”€ */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#F5F3FF] flex items-center justify-center flex-shrink-0">
              <User className="w-3.5 h-3.5 text-[#6C5CE7]" />
            </div>
            <span className="text-sm font-bold text-[#1A1A1A]">Mama <span className="text-xs font-normal text-[#9CA3AF]">(Maternal Uncle)</span></span>
          </div>
          <button type="button" onClick={addMama} className="flex items-center gap-1.5 text-xs font-semibold text-[#6C5CE7] bg-[#F5F3FF] border border-[#EDE9FE] hover:bg-[#EDE9FE] px-3 py-1.5 rounded-lg transition-colors">
            <Plus className="w-3.5 h-3.5" /> Add More
          </button>
        </div>
        {mamas.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8F9FB] py-5 text-center">
            <p className="text-xs text-[#9CA3AF]">No Mama added</p>
          </div>
        ) : (
          <div className="space-y-3">
            {mamas.map((m, idx) => (
              <div key={idx} className="border border-[#E5E7EB] rounded-xl p-4 bg-[#FAFAFA]">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF]">Mama {idx + 1}</span>
                  <button type="button" onClick={() => removeMama(idx)} className="w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-[90px_1fr_1fr] gap-2">
                  <div>
                    <Label>Title</Label>
                    <TitleSelect value={m.title} onChange={(v) => setMama(idx, 'title', v)} />
                  </div>
                  <div>
                    <Label>Full Name</Label>
                    <input type="text" value={m.name} onChange={(e) => setMama(idx, 'name', e.target.value)} placeholder="Full name" className={inputCls} />
                  </div>
                  <div>
                    <Label>Company / Occupation / Business</Label>
                    <input type="text" value={m.occupation} onChange={(e) => setMama(idx, 'occupation', e.target.value)} placeholder="e.g. Pooja Traders" className={inputCls} />
                  </div>
                  <div className="col-span-2">
                    <Label>Contact Number</Label>
                    <input type="tel" value={m.mobile} onChange={(e) => setMama(idx, 'mobile', e.target.value)} placeholder="+91 XXXXX XXXXX" className={inputCls} />
                  </div>
                  <div>
                    <Label>City</Label>
                    <input type="text" value={m.city || ''} onChange={(e) => setMama(idx, 'city', e.target.value)} placeholder="e.g. Aurangabad" className={inputCls} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="h-px bg-[#F3F4F6]" />

      {/* â”€â”€ Fuva (Paternal Aunt's Husband) â”€â”€ */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#F5F3FF] flex items-center justify-center flex-shrink-0">
              <User className="w-3.5 h-3.5 text-[#6C5CE7]" />
            </div>
            <span className="text-sm font-bold text-[#1A1A1A]">Fuva <span className="text-xs font-normal text-[#9CA3AF]">(Paternal Aunt&#39;s Husband)</span></span>
          </div>
          <button type="button" onClick={addFuva} className="flex items-center gap-1.5 text-xs font-semibold text-[#6C5CE7] bg-[#F5F3FF] border border-[#EDE9FE] hover:bg-[#EDE9FE] px-3 py-1.5 rounded-lg transition-colors">
            <Plus className="w-3.5 h-3.5" /> Add More
          </button>
        </div>
        {fuvas.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8F9FB] py-5 text-center">
            <p className="text-xs text-[#9CA3AF]">No Fuva added</p>
          </div>
        ) : (
          <div className="space-y-3">
            {fuvas.map((fv, idx) => (
              <div key={idx} className="border border-[#E5E7EB] rounded-xl p-4 bg-[#FAFAFA]">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF]">Fuva {idx + 1}</span>
                  <button type="button" onClick={() => removeFuva(idx)} className="w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-[90px_1fr_1fr] gap-2">
                  <div>
                    <Label>Title</Label>
                    <TitleSelect value={fv.title} onChange={(v) => setFuva(idx, 'title', v)} />
                  </div>
                  <div>
                    <Label>Full Name</Label>
                    <input type="text" value={fv.name} onChange={(e) => setFuva(idx, 'name', e.target.value)} placeholder="Full name" className={inputCls} />
                  </div>
                  <div>
                    <Label>Occupation</Label>
                    <input type="text" value={fv.occupation} onChange={(e) => setFuva(idx, 'occupation', e.target.value)} placeholder="e.g. Retired Principal" className={inputCls} />
                  </div>
                  <div className="col-span-2">
                    <Label>Mobile Number</Label>
                    <input type="tel" value={fv.mobile} onChange={(e) => setFuva(idx, 'mobile', e.target.value)} placeholder="+91 XXXXX XXXXX" className={inputCls} />
                  </div>
                  <div>
                    <Label>City</Label>
                    <input type="text" value={fv.city || ''} onChange={(e) => setFuva(idx, 'city', e.target.value)} placeholder="e.g. Nagpur" className={inputCls} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="h-px bg-[#F3F4F6]" />

      {/* â”€â”€ Mavsa (Maternal Aunt's Husband) â”€â”€ */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#F5F3FF] flex items-center justify-center flex-shrink-0">
              <User className="w-3.5 h-3.5 text-[#6C5CE7]" />
            </div>
            <span className="text-sm font-bold text-[#1A1A1A]">Mavsa <span className="text-xs font-normal text-[#9CA3AF]">(Maternal Aunt&#39;s Husband)</span></span>
          </div>
          <button type="button" onClick={addMavsa} className="flex items-center gap-1.5 text-xs font-semibold text-[#6C5CE7] bg-[#F5F3FF] border border-[#EDE9FE] hover:bg-[#EDE9FE] px-3 py-1.5 rounded-lg transition-colors">
            <Plus className="w-3.5 h-3.5" /> Add More
          </button>
        </div>
        {mavsas.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8F9FB] py-5 text-center">
            <p className="text-xs text-[#9CA3AF]">No Mavsa added</p>
          </div>
        ) : (
          <div className="space-y-3">
            {mavsas.map((mv, idx) => (
              <div key={idx} className="border border-[#E5E7EB] rounded-xl p-4 bg-[#FAFAFA]">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF]">Mavsa {idx + 1}</span>
                  <button type="button" onClick={() => removeMavsa(idx)} className="w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-[90px_1fr_1fr] gap-2">
                  <div>
                    <Label>Title</Label>
                    <TitleSelect value={mv.title} onChange={(v) => setMavsa(idx, 'title', v)} />
                  </div>
                  <div>
                    <Label>Full Name</Label>
                    <input type="text" value={mv.name} onChange={(e) => setMavsa(idx, 'name', e.target.value)} placeholder="Full name" className={inputCls} />
                  </div>
                  <div>
                    <Label>Company / Occupation / Business</Label>
                    <input type="text" value={mv.occupation} onChange={(e) => setMavsa(idx, 'occupation', e.target.value)} placeholder="e.g. Business" className={inputCls} />
                  </div>
                  <div className="col-span-2">
                    <Label>Contact Number</Label>
                    <input type="tel" value={mv.mobile} onChange={(e) => setMavsa(idx, 'mobile', e.target.value)} placeholder="+91 XXXXX XXXXX" className={inputCls} />
                  </div>
                  <div>
                    <Label>City</Label>
                    <input type="text" value={mv.city || ''} onChange={(e) => setMavsa(idx, 'city', e.target.value)} placeholder="e.g. Latur" className={inputCls} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="h-px bg-[#F3F4F6]" />

      {/* ── Other Relatives (Custom) ── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#F5F3FF] flex items-center justify-center flex-shrink-0">
              <Users className="w-3.5 h-3.5 text-[#6C5CE7]" />
            </div>
            <div>
              <span className="text-sm font-bold text-[#1A1A1A]">Other Relatives</span>
              <p className="text-[11px] text-[#9CA3AF]">Add any relative not listed above</p>
            </div>
          </div>
          <button type="button" onClick={addCustomRelative} className="flex items-center gap-1.5 text-xs font-semibold text-[#6C5CE7] bg-[#F5F3FF] border border-[#EDE9FE] hover:bg-[#EDE9FE] px-3 py-1.5 rounded-lg transition-colors">
            <Plus className="w-3.5 h-3.5" /> Add Relative
          </button>
        </div>
        {customRelatives.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8F9FB] py-5 text-center">
            <p className="text-xs text-[#9CA3AF]">No other relatives added</p>
          </div>
        ) : (
          <div className="space-y-3">
            {customRelatives.map((rel, idx) => (
              <div key={idx} className="border border-[#E5E7EB] rounded-xl p-4 bg-[#FAFAFA]">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF]">
                    {rel.relation || `Relative ${idx + 1}`}
                  </span>
                  <button type="button" onClick={() => removeCustomRelative(idx)} className="w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="space-y-2">
                  <div>
                    <Label>Relation <span className="text-[#9CA3AF] font-normal">(e.g. Chacha, Nana, Bhanji)</span></Label>
                    <input
                      type="text"
                      value={rel.relation}
                      onChange={(e) => setCustomRel(idx, 'relation', e.target.value)}
                      placeholder="Enter the relation"
                      className={inputCls}
                    />
                  </div>
                  <div className="grid grid-cols-[90px_1fr_1fr] gap-2">
                    <div>
                      <Label>Title</Label>
                      <TitleSelect value={rel.title} onChange={(v) => setCustomRel(idx, 'title', v)} />
                    </div>
                    <div>
                      <Label>Full Name</Label>
                      <input type="text" value={rel.name} onChange={(e) => setCustomRel(idx, 'name', e.target.value)} placeholder="Full name" className={inputCls} />
                    </div>
                    <div>
                      <Label>Occupation</Label>
                      <input type="text" value={rel.occupation} onChange={(e) => setCustomRel(idx, 'occupation', e.target.value)} placeholder="e.g. Business" className={inputCls} />
                    </div>
                    <div className="col-span-2">
                      <Label>Mobile Number</Label>
                      <input type="tel" value={rel.mobile} onChange={(e) => setCustomRel(idx, 'mobile', e.target.value)} placeholder="+91 XXXXX XXXXX" className={inputCls} />
                    </div>
                    <div>
                      <Label>City</Label>
                      <input type="text" value={rel.city || ''} onChange={(e) => setCustomRel(idx, 'city', e.target.value)} placeholder="e.g. Mumbai" className={inputCls} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="h-px bg-[#F3F4F6]" />

      {/* ── Communication / Invitation Address ── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#F5F3FF] flex items-center justify-center flex-shrink-0">
              <Home className="w-3.5 h-3.5 text-[#6C5CE7]" />
            </div>
            <span className="text-sm font-bold text-[#1A1A1A]">Communication / Invitation Address</span>
          </div>
          <button type="button" onClick={addAddress} className="flex items-center gap-1.5 text-xs font-semibold text-[#6C5CE7] bg-[#F5F3FF] border border-[#EDE9FE] hover:bg-[#EDE9FE] px-3 py-1.5 rounded-lg transition-colors">
            <Plus className="w-3.5 h-3.5" /> Add More
          </button>
        </div>
        <div className="space-y-3">
          {addresses.map((addr, idx) => (
            <div key={idx} className="border border-[#E5E7EB] rounded-xl p-4 bg-[#FAFAFA]">
              {addresses.length > 1 && (
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF]">Address {idx + 1}</span>
                  <button type="button" onClick={() => removeAddress(idx)} className="w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <div className="space-y-3">
                <div>
                  <Label>Address Label</Label>
                  <input type="text" value={addr.label} onChange={(e) => setAddr(idx, 'label', e.target.value)} placeholder="e.g. Home, Father's House, Office" className={inputCls} />
                </div>
                <div>
                  <Label>Full Address</Label>
                  <textarea value={addr.line1} onChange={(e) => setAddr(idx, 'line1', e.target.value)} rows={2} placeholder="House No., Street, Area, Landmark" className={`${inputCls} resize-none`} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>City / Town</Label>
                    <input type="text" value={addr.city} onChange={(e) => setAddr(idx, 'city', e.target.value)} placeholder="e.g. Manmad" className={inputCls} />
                  </div>
                  <div>
                    <Label>District / State</Label>
                    <input type="text" value={addr.state} onChange={(e) => setAddr(idx, 'state', e.target.value)} placeholder="e.g. Nashik, Maharashtra" className={inputCls} />
                  </div>
                  <div>
                    <Label>PIN Code</Label>
                    <input type="text" inputMode="numeric" value={addr.pincode} onChange={(e) => setAddr(idx, 'pincode', e.target.value)} placeholder="423104" className={inputCls} />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[#F5F3FF] border border-[#EDE9FE] rounded-xl p-4">
        <p className="text-xs text-[#6C5CE7] font-medium leading-relaxed">
            You're almost done! After submitting, your profile will be reviewed and activated within 24 hours.
        </p>
      </div>
    </div>
  );
}
