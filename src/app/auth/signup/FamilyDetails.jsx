import { Home, Users, User, Plus, Trash2 } from 'lucide-react';
import { GrandparentBlock } from '../../components/GrandparentBlock';
import { StoredPhoneInput } from '../../components/PhoneInput';
import { DeceasedToggle } from '../../components/DeceasedToggle';
import { CityOnlyAutocomplete } from '../../components/CityOnlyAutocomplete';
import { FAMILY_TYPE_OPTIONS, SIBLING_TYPE_OPTIONS } from '../../../config/constants';
import { isParentDetailsComplete } from '../../profile/familyComplete';
import { SignupSectionCard } from './SignupSectionCard';

const inputCls = 'w-full h-[46px] box-border py-0 px-4 rounded-xl border border-[#E5E7EB] text-sm text-[#1A1A1A] placeholder:text-[#9CA3AF] bg-white focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/10 transition-all';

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
          aria-pressed={value === opt}
          className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-all border ${
            value === opt
              ? 'bg-[#6B1428] border-[#6B1428] text-white shadow-sm'
              : 'bg-white border-[#E5E7EB] text-[#6B7280] hover:border-[#6B1428] hover:text-[#6B1428]'
          }`}
        >
          {opt}
        </button>
      ))}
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
  const fatherComplete = isParentDetailsComplete({
    name: f.fatherName,
    mobile: f.fatherMobile,
    isDeceased: f.fatherIsDeceased,
  });
  const motherComplete = isParentDetailsComplete({
    name: f.motherName,
    mobile: f.motherMobile,
    isDeceased: f.motherIsDeceased,
  });
  const grandparentsComplete = [
    f.paternalGrandName,
    f.maternalGrandName,
  ].filter(Boolean).length;
  const completedSiblings = siblings.filter((sibling) => sibling.name).length;
  const relativesCount = [kakas, mamas, fuvas, mavsas, customRelatives]
    .flat()
    .filter((relative) => relative.name).length;
  const completedAddresses = addresses.filter((address) => address.label || address.line1 || address.city).length;

  return (
    <div className="space-y-3">

      {/* Family Overview */}
      <SignupSectionCard
        icon={Users}
        title="Family overview"
        description="Start with the candidate's family structure"
        summary={f.familyType || undefined}
        complete={Boolean(f.familyType)}
        defaultOpen
      >
        <div>
          <Label>Family Type</Label>
          <ButtonGroup
            options={FAMILY_TYPE_OPTIONS}
            value={f.familyType}
            onChange={(v) => {
              set('familyType', v);
              // Nuclear defaults to living with parents; clear when switching away.
              set('livesWithParents', v === 'Nuclear' ? true : null);
            }}
          />
          {f.familyType === 'Nuclear' ? (
            <div className="mt-4">
              <Label>Living with family?</Label>
              <ButtonGroup
                options={['Yes', 'No']}
                value={f.livesWithParents === false ? 'No' : 'Yes'}
                onChange={(v) => set('livesWithParents', v === 'Yes')}
              />
            </div>
          ) : null}
        </div>
      </SignupSectionCard>

      {/* Father's Details */}
      <SignupSectionCard
        icon={User}
        title="Father's details"
        description="Name, occupation, contact number and city"
        summary={fatherComplete ? (f.fatherName || 'Father details added') : undefined}
        complete={fatherComplete}
        defaultOpen={!fatherComplete}
      >
        <div className="mb-3 flex justify-end">
          <DeceasedToggle
            checked={Boolean(f.fatherIsDeceased)}
            onChange={(checked) => set('fatherIsDeceased', checked)}
          />
        </div>
        <div className="grid grid-cols-2 max-lg:grid-cols-1 gap-2 max-lg:gap-4">
          <div>
            <Label>Full Name *</Label>
            <input type="text" value={f.fatherName} onChange={(e) => set('fatherName', e.target.value)} placeholder="Full name" className={inputCls} />
          </div>
          <div>
            <Label>Occupation</Label>
            <input type="text" value={f.fatherOccupation} onChange={(e) => set('fatherOccupation', e.target.value)} placeholder="e.g. Business, Government Service" className={inputCls} />
          </div>
          {!f.fatherIsDeceased && (
            <div>
              <StoredPhoneInput label="Mobile Number *" value={f.fatherMobile} onChange={(v) => set('fatherMobile', v)} placeholder="Phone number" />
            </div>
          )}
          <div className={f.fatherIsDeceased ? 'col-span-2 max-lg:col-span-1' : ''}>
            <Label>City</Label>
            <input type="text" value={f.fatherCity} onChange={(e) => set('fatherCity', e.target.value)} placeholder="e.g. Pune" className={inputCls} />
          </div>
        </div>
      </SignupSectionCard>

      {/* Mother's Details */}
      <SignupSectionCard
        icon={User}
        title="Mother's details"
        description="Name, occupation, contact number and city"
        summary={motherComplete ? (f.motherName || 'Mother details added') : undefined}
        complete={motherComplete}
        defaultOpen={fatherComplete && !motherComplete}
      >
        <div className="mb-3 flex justify-end">
          <DeceasedToggle
            checked={Boolean(f.motherIsDeceased)}
            onChange={(checked) => set('motherIsDeceased', checked)}
          />
        </div>
        <div className="grid grid-cols-2 max-lg:grid-cols-1 gap-2 max-lg:gap-4">
          <div>
            <Label>Full Name *</Label>
            <input type="text" value={f.motherName} onChange={(e) => set('motherName', e.target.value)} placeholder="Full name" className={inputCls} />
          </div>
          <div>
            <Label>Occupation</Label>
            <input type="text" value={f.motherOccupation} onChange={(e) => set('motherOccupation', e.target.value)} placeholder="e.g. Homemaker, Teacher" className={inputCls} />
          </div>
          {!f.motherIsDeceased && (
            <div>
              <StoredPhoneInput label="Mobile Number *" value={f.motherMobile} onChange={(v) => set('motherMobile', v)} placeholder="Phone number" />
            </div>
          )}
          <div className={f.motherIsDeceased ? 'col-span-2 max-lg:col-span-1' : ''}>
            <Label>City</Label>
            <input type="text" value={f.motherCity} onChange={(e) => set('motherCity', e.target.value)} placeholder="e.g. Pune" className={inputCls} />
          </div>
        </div>
      </SignupSectionCard>

      {/* Siblings */}
      <SignupSectionCard
        icon={Users}
        title="Siblings"
        description="Add brothers, sisters and married-family details"
        summary={completedSiblings ? `${completedSiblings} sibling${completedSiblings === 1 ? '' : 's'} added` : undefined}
        complete={completedSiblings > 0}
      >
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs text-[#6B7280]">Add each sibling separately. Spouse fields appear only when married.</p>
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
              <div key={sib._uiKey || sib._key || idx} className="border border-[#E5E7EB] rounded-xl p-4 bg-white space-y-3">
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
                  <div className="flex items-center gap-3">
                    <DeceasedToggle
                      compact
                      checked={Boolean(sib.isDeceased)}
                      onChange={(checked) => setSib(idx, 'isDeceased', checked)}
                    />
                    <button type="button" onClick={() => removeSibling(idx)} className="w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 max-lg:grid-cols-1 gap-2 max-lg:gap-4">
                  <div>
                    <Label>Full Name</Label>
                    <input type="text" value={sib.name} onChange={(e) => setSib(idx, 'name', e.target.value)} placeholder="Full name" className={inputCls} />
                  </div>
                  <div>
                    <Label>Occupation / Company</Label>
                    <input type="text" value={sib.occupation} onChange={(e) => setSib(idx, 'occupation', e.target.value)} placeholder="e.g. Engineer at TCS" className={inputCls} />
                  </div>
                  {!sib.isDeceased && (
                    <div>
                      <StoredPhoneInput label="Mobile Number" value={sib.mobile} onChange={(v) => setSib(idx, 'mobile', v)} placeholder="Phone number" />
                    </div>
                  )}
                  <div>
                    <Label>City</Label>
                    <input type="text" value={sib.city || ''} onChange={(e) => setSib(idx, 'city', e.target.value)} placeholder="e.g. Mumbai" className={inputCls} />
                  </div>
                  <div className="col-span-2 max-lg:col-span-1">
                    <Label>Education</Label>
                    <input type="text" value={sib.education} onChange={(e) => setSib(idx, 'education', e.target.value)} placeholder="e.g. B.Tech" className={inputCls} />
                  </div>
                </div>
                <div className="flex items-center gap-3 pt-3 border-t border-[#F3F4F6]">
                  <span className="text-xs font-semibold text-[#374151]">Married?</span>
                  <button type="button" onClick={() => setSib(idx, 'isMarried', !sib.isMarried)}
                    role="switch"
                    aria-checked={sib.isMarried}
                    aria-label={`${sib.type} ${idx + 1} is married`}
                    className={`relative inline-flex h-5 w-9 flex-shrink-0 items-center rounded-full transition-colors ${sib.isMarried ? 'bg-[#6C5CE7]' : 'bg-[#E5E7EB]'}`}>
                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${sib.isMarried ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
                  </button>
                  <span className={`text-xs font-semibold ${sib.isMarried ? 'text-[#6C5CE7]' : 'text-[#9CA3AF]'}`}>{sib.isMarried ? 'Yes' : 'No'}</span>
                </div>
                {sib.isMarried && (
                  <div className="space-y-3 pt-3 border-t border-[#F3F4F6]">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF]">
                        {sib.type === 'Brother' ? "Brother's Wife" : "Sister's Husband"}
                      </p>
                      <DeceasedToggle
                        compact
                        checked={Boolean(sib.spouseIsDeceased)}
                        onChange={(checked) => setSib(idx, 'spouseIsDeceased', checked)}
                      />
                    </div>
                    <div className="grid grid-cols-2 max-lg:grid-cols-1 gap-2 max-lg:gap-4">
                      <div>
                        <Label>Spouse Name</Label>
                        <input type="text" value={sib.spouseName} onChange={(e) => setSib(idx, 'spouseName', e.target.value)} placeholder="Full name" className={inputCls} />
                      </div>
                      <div>
                        <Label>Occupation / Company</Label>
                        <input type="text" value={sib.spouseOccupation} onChange={(e) => setSib(idx, 'spouseOccupation', e.target.value)} placeholder="e.g. Doctor at SKIMS" className={inputCls} />
                      </div>
                      {!sib.spouseIsDeceased && (
                        <div>
                          <StoredPhoneInput label="Spouse Mobile" value={sib.spouseMobile} onChange={(v) => setSib(idx, 'spouseMobile', v)} placeholder="Phone number" />
                        </div>
                      )}
                      <div>
                        <Label>Spouse City</Label>
                        <input type="text" value={sib.spouseCity || ''} onChange={(e) => setSib(idx, 'spouseCity', e.target.value)} placeholder="e.g. Srinagar" className={inputCls} />
                      </div>
                      <div className="col-span-2 max-lg:col-span-1">
                        <Label>Spouse Education</Label>
                        <input type="text" value={sib.spouseEducation} onChange={(e) => setSib(idx, 'spouseEducation', e.target.value)} placeholder="e.g. MBBS" className={inputCls} />
                      </div>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-3">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF]">Father-in-Law</p>
                      <DeceasedToggle
                        compact
                        checked={Boolean(sib.filIsDeceased)}
                        onChange={(checked) => setSib(idx, 'filIsDeceased', checked)}
                      />
                    </div>
                    <div className="grid grid-cols-2 max-lg:grid-cols-1 gap-2 max-lg:gap-4">
                      <div>
                        <Label>Full Name</Label>
                        <input type="text" value={sib.filName} onChange={(e) => setSib(idx, 'filName', e.target.value)} placeholder="Full name" className={inputCls} />
                      </div>
                      <div>
                        <Label>Occupation</Label>
                        <input type="text" value={sib.filOccupation} onChange={(e) => setSib(idx, 'filOccupation', e.target.value)} placeholder="e.g. Retired Government Officer" className={inputCls} />
                      </div>
                      {!sib.filIsDeceased && (
                        <div>
                          <StoredPhoneInput label="Mobile Number" value={sib.filMobile} onChange={(v) => setSib(idx, 'filMobile', v)} placeholder="Phone number" />
                        </div>
                      )}
                      <div className={sib.filIsDeceased ? 'col-span-2 max-lg:col-span-1' : ''}>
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
      </SignupSectionCard>

      <SignupSectionCard
        icon={User}
        title="Grandparents"
        description="Add paternal and maternal grandparents"
        summary={grandparentsComplete ? `${grandparentsComplete} grandparent${grandparentsComplete === 1 ? '' : 's'} added` : undefined}
        complete={grandparentsComplete > 0}
      >
        <div className="space-y-6">
          <GrandparentBlock f={f} set={set} prefix="paternalGrand" title="Paternal Grandfather" />
          <div className="h-px bg-[#F0E7DF]" />
          <GrandparentBlock f={f} set={set} prefix="maternalGrand" title="Maternal Grandfather" />
        </div>
      </SignupSectionCard>

      <SignupSectionCard
        icon={Users}
        title="Extended family"
        description="Add uncles, aunts' families and any other relatives"
        summary={relativesCount ? `${relativesCount} relative${relativesCount === 1 ? '' : 's'} added` : undefined}
        complete={relativesCount > 0}
      >
      <div className="space-y-8">
      {/* Kaka (Paternal Uncle) */}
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
              <div key={k._uiKey || k._key || idx} className="border border-[#E5E7EB] rounded-xl p-4 bg-white">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF]">Kaka {idx + 1}</span>
                  <div className="flex items-center gap-3">
                    <DeceasedToggle compact checked={Boolean(k.isDeceased)} onChange={(checked) => setKaka(idx, 'isDeceased', checked)} />
                    <button type="button" onClick={() => removeKaka(idx)} className="w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
                <div className="grid grid-cols-2 max-lg:grid-cols-1 gap-2 max-lg:gap-4">
                  <div>
                    <Label>Full Name</Label>
                    <input type="text" value={k.name} onChange={(e) => setKaka(idx, 'name', e.target.value)} placeholder="Full name" className={inputCls} />
                  </div>
                  <div>
                    <Label>Occupation</Label>
                    <input type="text" value={k.occupation} onChange={(e) => setKaka(idx, 'occupation', e.target.value)} placeholder="e.g. Government Service" className={inputCls} />
                  </div>
                  {!k.isDeceased && <div>
                    <StoredPhoneInput label="Mobile Number" value={k.mobile} onChange={(v) => setKaka(idx, 'mobile', v)} placeholder="Phone number" />
                  </div>}
                  <div className={k.isDeceased ? 'col-span-2 max-lg:col-span-1' : ''}>
                    <Label>City</Label>
                    <input type="text" value={k.city || ''} onChange={(e) => setKaka(idx, 'city', e.target.value)} placeholder="e.g. Nashik" className={inputCls} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="h-px bg-[#F0E7DF]" />

      {/* Mama (Maternal Uncle) */}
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
              <div key={m._uiKey || m._key || idx} className="border border-[#E5E7EB] rounded-xl p-4 bg-white">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF]">Mama {idx + 1}</span>
                  <div className="flex items-center gap-3">
                    <DeceasedToggle compact checked={Boolean(m.isDeceased)} onChange={(checked) => setMama(idx, 'isDeceased', checked)} />
                    <button type="button" onClick={() => removeMama(idx)} className="w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
                <div className="grid grid-cols-2 max-lg:grid-cols-1 gap-2 max-lg:gap-4">
                  <div>
                    <Label>Full Name</Label>
                    <input type="text" value={m.name} onChange={(e) => setMama(idx, 'name', e.target.value)} placeholder="Full name" className={inputCls} />
                  </div>
                  <div>
                    <Label>Company / Occupation / Business</Label>
                    <input type="text" value={m.occupation} onChange={(e) => setMama(idx, 'occupation', e.target.value)} placeholder="e.g. Pooja Traders" className={inputCls} />
                  </div>
                  {!m.isDeceased && <div>
                    <StoredPhoneInput label="Mobile Number" value={m.mobile} onChange={(v) => setMama(idx, 'mobile', v)} placeholder="Phone number" />
                  </div>}
                  <div className={m.isDeceased ? 'col-span-2 max-lg:col-span-1' : ''}>
                    <Label>City</Label>
                    <input type="text" value={m.city || ''} onChange={(e) => setMama(idx, 'city', e.target.value)} placeholder="e.g. Aurangabad" className={inputCls} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="h-px bg-[#F0E7DF]" />

      {/* Fuva (Paternal Aunt's Husband) */}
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
              <div key={fv._uiKey || fv._key || idx} className="border border-[#E5E7EB] rounded-xl p-4 bg-white">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF]">Fuva {idx + 1}</span>
                  <div className="flex items-center gap-3">
                    <DeceasedToggle compact checked={Boolean(fv.isDeceased)} onChange={(checked) => setFuva(idx, 'isDeceased', checked)} />
                    <button type="button" onClick={() => removeFuva(idx)} className="w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
                <div className="grid grid-cols-2 max-lg:grid-cols-1 gap-2 max-lg:gap-4">
                  <div>
                    <Label>Full Name</Label>
                    <input type="text" value={fv.name} onChange={(e) => setFuva(idx, 'name', e.target.value)} placeholder="Full name" className={inputCls} />
                  </div>
                  <div>
                    <Label>Occupation</Label>
                    <input type="text" value={fv.occupation} onChange={(e) => setFuva(idx, 'occupation', e.target.value)} placeholder="e.g. Retired Principal" className={inputCls} />
                  </div>
                  {!fv.isDeceased && <div>
                    <StoredPhoneInput label="Mobile Number" value={fv.mobile} onChange={(v) => setFuva(idx, 'mobile', v)} placeholder="Phone number" />
                  </div>}
                  <div className={fv.isDeceased ? 'col-span-2 max-lg:col-span-1' : ''}>
                    <Label>City</Label>
                    <input type="text" value={fv.city || ''} onChange={(e) => setFuva(idx, 'city', e.target.value)} placeholder="e.g. Nagpur" className={inputCls} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="h-px bg-[#F0E7DF]" />

      {/* Mavsa (Maternal Aunt's Husband) */}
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
              <div key={mv._uiKey || mv._key || idx} className="border border-[#E5E7EB] rounded-xl p-4 bg-white">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF]">Mavsa {idx + 1}</span>
                  <div className="flex items-center gap-3">
                    <DeceasedToggle compact checked={Boolean(mv.isDeceased)} onChange={(checked) => setMavsa(idx, 'isDeceased', checked)} />
                    <button type="button" onClick={() => removeMavsa(idx)} className="w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
                <div className="grid grid-cols-2 max-lg:grid-cols-1 gap-2 max-lg:gap-4">
                  <div>
                    <Label>Full Name</Label>
                    <input type="text" value={mv.name} onChange={(e) => setMavsa(idx, 'name', e.target.value)} placeholder="Full name" className={inputCls} />
                  </div>
                  <div>
                    <Label>Company / Occupation / Business</Label>
                    <input type="text" value={mv.occupation} onChange={(e) => setMavsa(idx, 'occupation', e.target.value)} placeholder="e.g. Business" className={inputCls} />
                  </div>
                  {!mv.isDeceased && <div>
                    <StoredPhoneInput label="Mobile Number" value={mv.mobile} onChange={(v) => setMavsa(idx, 'mobile', v)} placeholder="Phone number" />
                  </div>}
                  <div className={mv.isDeceased ? 'col-span-2 max-lg:col-span-1' : ''}>
                    <Label>City</Label>
                    <input type="text" value={mv.city || ''} onChange={(e) => setMavsa(idx, 'city', e.target.value)} placeholder="e.g. Latur" className={inputCls} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="h-px bg-[#F0E7DF]" />

      {/* Other Relatives (Custom) */}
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
              <div key={rel._uiKey || rel._key || idx} className="border border-[#E5E7EB] rounded-xl p-4 bg-white">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF]">
                    {rel.relation || `Relative ${idx + 1}`}
                  </span>
                  <div className="flex items-center gap-3">
                    <DeceasedToggle compact checked={Boolean(rel.isDeceased)} onChange={(checked) => setCustomRel(idx, 'isDeceased', checked)} />
                    <button type="button" onClick={() => removeCustomRelative(idx)} className="w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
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
                  <div className="grid grid-cols-2 max-lg:grid-cols-1 gap-2 max-lg:gap-4">
                    <div>
                      <Label>Full Name</Label>
                      <input type="text" value={rel.name} onChange={(e) => setCustomRel(idx, 'name', e.target.value)} placeholder="Full name" className={inputCls} />
                    </div>
                    <div>
                      <Label>Occupation</Label>
                      <input type="text" value={rel.occupation} onChange={(e) => setCustomRel(idx, 'occupation', e.target.value)} placeholder="e.g. Business" className={inputCls} />
                    </div>
                    {!rel.isDeceased && <div>
                      <StoredPhoneInput label="Mobile Number" value={rel.mobile} onChange={(v) => setCustomRel(idx, 'mobile', v)} placeholder="Phone number" />
                    </div>}
                    <div className={rel.isDeceased ? 'col-span-2 max-lg:col-span-1' : ''}>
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
      </div>
      </SignupSectionCard>

      {/* Communication / Invitation Address */}
      <SignupSectionCard
        icon={Home}
        title="Communication / invitation address"
        description="Add the address used for family communication and invitations"
        summary={completedAddresses ? `${completedAddresses} address${completedAddresses === 1 ? '' : 'es'} added` : undefined}
        complete={completedAddresses > 0}
      >
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs text-[#6B7280]">You can add separate home, family or office addresses.</p>
          <button type="button" onClick={addAddress} className="flex items-center gap-1.5 text-xs font-semibold text-[#6C5CE7] bg-[#F5F3FF] border border-[#EDE9FE] hover:bg-[#EDE9FE] px-3 py-1.5 rounded-lg transition-colors">
            <Plus className="w-3.5 h-3.5" /> Add More
          </button>
        </div>
        <div className="space-y-3">
          {addresses.map((addr, idx) => (
            <div key={addr._uiKey || addr._key || idx} className="border border-[#E5E7EB] rounded-xl p-4 bg-white">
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
                  <div className="col-span-2">
                    <Label>City</Label>
                    <CityOnlyAutocomplete
                      value={addr.city || ''}
                      placeholder="e.g. Pune"
                      ariaLabel="City"
                      onChange={(city, meta) => {
                        setAddr(idx, {
                          city,
                          state: meta?.state || '',
                        });
                      }}
                    />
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
      </SignupSectionCard>

      <div className="bg-[#F5F3FF] border border-[#EDE9FE] rounded-xl p-4">
        <p className="text-xs text-[#6C5CE7] font-medium leading-relaxed">
            You're almost done! After submitting, your profile will be reviewed and activated within 24 hours.
        </p>
      </div>
    </div>
  );
}
