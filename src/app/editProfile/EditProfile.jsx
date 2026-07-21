import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart, Users, Briefcase, Home, ChevronLeft, ChevronRight, Check,
  Settings, Save, LogOut, User, X, Plus, Trash2, GraduationCap, AlertTriangle,
  BadgeCheck, ShieldAlert, ShieldCheck, Clock3,
} from 'lucide-react';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  MultiSelectWithOtherInput,
} from '../components/ui/select';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils, HeaderUserAvatar, formatUserRoleLabel } from '../common/navbar';
import { useAuthContext } from '../../context/AuthContext';
import {
  getMyProfile, updateStep2, updateStep3, updateStep4, updateStep5,
  presignProfilePhoto, deleteProfilePhoto,
} from '../../services/profileService';
import {
  TITLES,
  HEIGHTS,
  KuldeviOptions,
  PRESET_HOBBIES,
  GOTRA_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  MOTHER_TONGUE_OPTIONS,
  RELIGIOUS_PRACTICE_OPTIONS,
  COMMUNITY_OPTIONS,
} from '../../config/constants';
import { GrandparentBlock } from '../components/GrandparentBlock';
import { LocationSelect } from '../components/LocationSelect';
import { BirthPlaceAutocomplete } from '../components/BirthPlaceAutocomplete';
import { BirthTimeInput } from '../components/BirthTimeInput';
import { IncomeInput } from '../components/IncomeInput';
import { StoredPhoneInput } from '../components/PhoneInput';
import { DeceasedToggle, setDeceasedWithLateTitle } from '../components/DeceasedToggle';
import { assignLocationPayload, emptyLocationFields } from '../utils/locationData';
import { ContactUpdateCard } from './ContactUpdateCard';
import { ProfileVerificationCard } from '../components/ProfileVerificationCard';
import { getVerificationStatus } from '../../services/verificationService';


/* ─────────────────────────────────────────────────────────────────────────────
   Constants
───────────────────────────────────────────────────────────────────────────── */
const STEPS = [
  { id: 1, label: 'About',    icon: Heart,     desc: 'About yourself' },
  { id: 2, label: 'Personal', icon: Users,     desc: 'Personal details' },
  { id: 3, label: 'Career',   icon: Briefcase, desc: 'Education & career' },
  { id: 4, label: 'Family',   icon: Home,      desc: 'Family background' },
];

const inputCls = 'w-full py-3 px-4 rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] text-sm text-[#1A1A1A] dark:text-[#e8e9f3] placeholder:text-[#9CA3AF] dark:placeholder:text-[#8b8fa8] bg-[#F8F9FB] dark:bg-[#252840] focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/10 transition-all';

const EMPTY_EDUCATION  = { level: '', levelOther: '', degreeType: '', degreeTypeOther: '', fieldOfStudy: '', collegeName: '', universityName: '', collegeCity: '', collegeCityOther: '', collegeState: '', collegeStateOther: '', collegeCountry: '', collegeCountryOther: '', cgpa: '' };
const EMPTY_EMPLOYMENT = { designation: '', employerType: '', companyName: '', companyAddress: '', annualIncome: '', annualIncomeCurrency: 'INR', workCity: '', workCityOther: '', workState: '', workStateOther: '', workCountry: '', workCountryOther: '', isCurrent: true };
const EMPTY_BUSINESS   = { businessName: '', businessAddress: '', businessType: '', businessNature: '', annualTurnover: '', annualTurnoverCurrency: 'INR', employeeCount: '', isCurrent: true };
const EMPTY_INCOME_SRC = { source: '', sourceOther: '', amount: '', amountCurrency: 'INR' };
const EMPTY_SIBLING    = { type: 'Brother', title: '', name: '', occupation: '', city: '', education: '', mobile: '', isDeceased: false, isMarried: false, spouseTitle: '', spouseName: '', spouseOccupation: '', spouseCity: '', spouseEducation: '', spouseMobile: '', spouseIsDeceased: false, filTitle: '', filName: '', filOccupation: '', filCity: '', filMobile: '', filIsDeceased: false };
const EMPTY_RELATIVE   = { title: '', name: '', occupation: '', city: '', mobile: '', isDeceased: false };
const EMPTY_ADDRESS    = { label: '', line1: '', city: '', state: '', pincode: '' };
const PHOTO_MAX = 4;
const PHOTO_MAX_MB = 5;
const PHOTO_MIN_DIM = 200;
const PHOTO_ACCEPTED = ['image/jpeg', 'image/jpg', 'image/png'];

function loadImageDimensions(objectUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.width, height: img.height });
    img.onerror = () => reject(new Error('Could not read the image. Please try a different file.'));
    img.src = objectUrl;
  });
}

/* ─────────────────────────────────────────────────────────────────────────────
   Reusable micro-components
───────────────────────────────────────────────────────────────────────────── */
function Label({ children }) {
  return <label className="block text-sm font-semibold text-[#374151] dark:text-[#c8cade] mb-1.5">{children}</label>;
}

function ButtonGroup({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button key={opt} type="button" onClick={() => onChange(value === opt ? '' : opt)}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium transition-all border ${value === opt ? 'bg-[#6B1428] border-[#6B1428] text-white' : 'bg-white dark:bg-[#252840] border-[#E5E7EB] dark:border-[#2d3148] text-[#6B7280] dark:text-[#8b8fa8] hover:border-[#6B1428] hover:text-[#6B1428]'}`}>
          {opt}
        </button>
      ))}
    </div>
  );
}

function estimateEditCompletion({ f, photos, hobbies, educations, siblings, contactInfo }) {
  const aboutDone = Boolean(f.about || f.maritalStatus || f.community || f.motherTongue);
  const photoDone = Array.isArray(photos) && photos.length > 0;
  const personalDone = Boolean(f.height || f.diet || f.complexion || (Array.isArray(hobbies) && hobbies.length > 0));
  const careerDone = Boolean(
    f.employmentStatus ||
    f.occupation ||
    (Array.isArray(educations) && educations.some((e) => e.level || e.degreeType)),
  );
  const familyDone = Boolean(
    f.familyType || f.fatherName || f.motherName || (Array.isArray(siblings) && siblings.length > 0),
  );
  const done = [aboutDone, photoDone, personalDone, careerDone, familyDone].filter(Boolean).length;
  return Math.round((done / 5) * 100);
}

function TitleSelect({ value, onChange, disabled = false }) {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger className="w-[90px] flex-shrink-0 disabled:cursor-not-allowed disabled:opacity-70"><SelectValue placeholder="Title" /></SelectTrigger>
      <SelectContent>{TITLES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
    </Select>
  );
}

function Divider() { return <div className="h-px bg-[#F3F4F6] dark:bg-[#2d3148]" />; }

function SectionHeader({ icon: Icon, title }) {
  return (
    <div className="flex items-center gap-2.5 mb-4">
      <div className="w-8 h-8 rounded-xl bg-[#6B142812] dark:bg-[#E8D5A325] flex items-center justify-center flex-shrink-0">
        <Icon className="w-4 h-4 text-[#6B1428] dark:text-[#E8D5A3]" />
      </div>
      <span className="text-base font-semibold text-[#4A0D1C] dark:text-[#e8e9f3]">{title}</span>
    </div>
  );
}

function FamilyParentBlock({ f, set, prefix, title }) {
  const isDeceased = Boolean(f[`${prefix}IsDeceased`]);
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <SectionHeader icon={User} title={title} />
        <DeceasedToggle checked={isDeceased} onChange={(checked) => setDeceasedWithLateTitle(set, `${prefix}Title`, `${prefix}IsDeceased`, checked)} />
      </div>
      <div className="grid grid-cols-[90px_1fr_1fr] gap-2">
        <div><Label>Title</Label><TitleSelect value={f[`${prefix}Title`]} onChange={(v) => set(`${prefix}Title`, v)} disabled={isDeceased} /></div>
        <div><Label>Full Name</Label><input type="text" value={f[`${prefix}Name`]} onChange={(e) => set(`${prefix}Name`, e.target.value)} placeholder="Full name" className={inputCls} /></div>
        <div><Label>Occupation</Label><input type="text" value={f[`${prefix}Occupation`]} onChange={(e) => set(`${prefix}Occupation`, e.target.value)} placeholder="e.g. Business" className={inputCls} /></div>
        {!isDeceased && <div className="col-span-2"><StoredPhoneInput label="Mobile Number" value={f[`${prefix}Mobile`]} onChange={(v) => set(`${prefix}Mobile`, v)} placeholder="Phone number" /></div>}
        <div><Label>City</Label><input type="text" value={f[`${prefix}City`]} onChange={(e) => set(`${prefix}City`, e.target.value)} placeholder="e.g. Pune" className={inputCls} /></div>
      </div>
    </div>
  );
}

function FamilyRelativeSection({ label, items, setItem, addItem, removeItem }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <SectionHeader icon={User} title={label} />
        <button type="button" onClick={addItem} className="flex items-center gap-1.5 text-xs font-semibold text-[#6B1428] bg-[#FDF8F3] border border-[#F5E6D3] hover:bg-[#F5E6D3] px-3 py-1.5 rounded-lg transition-colors"><Plus className="w-3.5 h-3.5" /> Add More</button>
      </div>
      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E5E7EB] dark:border-[#2d3148] bg-[#F8F9FB] dark:bg-[#1c1f2e] py-5 text-center"><p className="text-xs text-[#9CA3AF]">None added yet</p></div>
      ) : (
        <div className="space-y-3">
          {items.map((r, idx) => (
            <div key={idx} className="border border-[#E5E7EB] dark:border-[#2d3148] rounded-xl p-4 bg-[#FAFAFA] dark:bg-[#1c1f2e]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF]">#{idx + 1}</span>
                <div className="flex items-center gap-3">
                  <DeceasedToggle compact checked={Boolean(r.isDeceased)} onChange={(checked) => setDeceasedWithLateTitle((field, value) => setItem(idx, field, value), 'title', 'isDeceased', checked)} />
                  <button type="button" onClick={() => removeItem(idx)} className="w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <div className="grid grid-cols-[90px_1fr_1fr] gap-2">
                <div><Label>Title</Label><TitleSelect value={r.title} onChange={(v) => setItem(idx, 'title', v)} disabled={r.isDeceased} /></div>
                <div><Label>Full Name</Label><input type="text" value={r.name} onChange={(e) => setItem(idx, 'name', e.target.value)} placeholder="Full name" className={inputCls} /></div>
                <div><Label>Occupation</Label><input type="text" value={r.occupation} onChange={(e) => setItem(idx, 'occupation', e.target.value)} placeholder="e.g. Retired Farmer" className={inputCls} /></div>
                {!r.isDeceased && <div className="col-span-2"><StoredPhoneInput label="Mobile Number" value={r.mobile} onChange={(v) => setItem(idx, 'mobile', v)} placeholder="Phone number" /></div>}
                <div><Label>City</Label><input type="text" value={r.city || ''} onChange={(e) => setItem(idx, 'city', e.target.value)} placeholder="e.g. Nashik" className={inputCls} /></div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Step 1 — About Yourself
───────────────────────────────────────────────────────────────────────────── */
function Step1Form({ f, set }) {
  const MARITAL_OPTIONS = MARITAL_STATUS_OPTIONS;
  const RELIGIOUS_OPTIONS = RELIGIOUS_PRACTICE_OPTIONS;

  return (
    <div className="space-y-6">
      <div>
        <SectionHeader icon={Heart} title="Cultural Identity" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>Marital Status</Label>
            <Select value={f.maritalStatus} onValueChange={(v) => set('maritalStatus', v)}>
              <SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
              <SelectContent>{MARITAL_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Community</Label>
            <Select value={f.community} onValueChange={(v) => set('community', v)}>
              <SelectTrigger><SelectValue placeholder="Select community" /></SelectTrigger>
              <SelectContent>{COMMUNITY_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Gotra</Label>
            <Select value={f.gotra} onValueChange={(v) => set('gotra', v)}>
              <SelectTrigger><SelectValue placeholder="Select Gotra" /></SelectTrigger>
              <SelectContent>{GOTRA_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
            </Select>
            {f.gotra === 'Other' && <input type="text" value={f.gotraOther} onChange={(e) => set('gotraOther', e.target.value)} placeholder="Enter your gotra" className={`${inputCls} mt-2`} />}
          </div>
          <div>
            <Label>Kuldevi</Label>
            <Select value={f.kuldevi} onValueChange={(v) => set('kuldevi', v)}>
              <SelectTrigger><SelectValue placeholder="Select Kuldevi" /></SelectTrigger>
              <SelectContent>
                {KuldeviOptions.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
            {f.kuldevi === 'Other' && <input type="text" value={f.kuldeviOther} onChange={(e) => set('kuldeviOther', e.target.value)} placeholder="Enter your kuldevi" className={`${inputCls} mt-2`} />}
          </div>
          <div>
            <Label>Mother Tongue</Label>
            <Select value={f.motherTongue} onValueChange={(v) => set('motherTongue', v)}>
              <SelectTrigger><SelectValue placeholder="Select mother tongue" /></SelectTrigger>
              <SelectContent>{MOTHER_TONGUE_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
            </Select>
            {f.motherTongue === 'Other' && <input type="text" value={f.motherTongueOther} onChange={(e) => set('motherTongueOther', e.target.value)} placeholder="Enter mother tongue" className={`${inputCls} mt-2`} />}
          </div>
          <div>
            <Label>Religious Practice</Label>
            <Select value={f.religiousPractice} onValueChange={(v) => set('religiousPractice', v)}>
              <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>{RELIGIOUS_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="sm:col-span-2">
            <Label>Current Residence</Label>
            <LocationSelect prefix="current" values={f} onChange={(field, value) => set(field, value)} />
          </div>
        </div>
      </div>
      <Divider />
      <div>
        <SectionHeader icon={Users} title="About You" />
        <div>
          <Label>Bio / About Yourself</Label>
          <textarea value={f.about} onChange={(e) => set('about', e.target.value)} rows={4} placeholder="Tell potential matches about yourself..." className={`${inputCls} resize-none`} />
        </div>
        <div className="mt-4">
          <Label>Partner Preferences</Label>
          <MultiSelectWithOtherInput
            values={Array.isArray(f.expectations) ? f.expectations : []}
            onValuesChange={(v) => { set('expectations', v); if (!v.includes('Other')) set('expectationsOther', ''); }}
            options={['Suitable','Compatible','Graduate','Post Graduate','Highly Educated','Cultured','Educated','Job Oriented','Friendly','Sociable','Amiable','Conformist','Homely','Traditional','Modern','Independent','Family-Oriented','Career-Oriented','Caring & Supportive','Spiritual','Open-Minded','Other']}
            placeholder="Select preferences" otherValue="Other" otherInputValue={f.expectationsOther}
            onOtherInputChange={(v) => set('expectationsOther', v)} otherInputPlaceholder="Describe what you're looking for..."
          />
        </div>
      </div>
      <Divider />
      <div>
        <SectionHeader icon={Heart} title="Birth Details for Kundali" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><Label>Birth Name (on Kundali)</Label><input type="text" value={f.birthName} onChange={(e) => set('birthName', e.target.value)} placeholder="Name as on kundali" className={inputCls} /></div>
          <div>
            <Label>Birth Place</Label>
            <BirthPlaceAutocomplete
              value={f.birthPlace}
              latitude={f.birthLatitude}
              longitude={f.birthLongitude}
              onChange={({ birthPlace, birthLatitude, birthLongitude }) => {
                set('birthPlace', birthPlace);
                set('birthLatitude', birthLatitude);
                set('birthLongitude', birthLongitude);
              }}
            />
          </div>
          <div className="sm:col-span-2">
            <Label>Birth Time</Label>
            <BirthTimeInput value={f.birthTime} onChange={(value) => set('birthTime', value)} />
          </div>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[#6B7280] dark:text-[#8b8fa8]">
          Rashi, Nakshatra and Manglik status are calculated automatically from date,
          selected birth place and exact birth time.
        </p>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Step 2 — Personal Details
───────────────────────────────────────────────────────────────────────────── */
function Step2Form({ f, set, hobbies, setHobbies, photos, photoError, onPhotoAdd, onPhotoRemove }) {
  const [otherHobbyInput, setOtherHobbyInput] = useState('');
  const [showOtherHobby, setShowOtherHobby] = useState(false);
  const toggleHobby = (h) => setHobbies((prev) => prev.includes(h) ? prev.filter((x) => x !== h) : [...prev, h]);

  return (
    <div className="space-y-6">
      <div>
        <SectionHeader icon={Heart} title="Profile Photos" />
        <label className="block text-xs font-semibold text-[#374151] dark:text-[#c8cade] mb-1.5">
          Your Photos <span className="text-[#9CA3AF] font-normal">(up to 4)</span>
        </label>
        <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8] mb-3">
          Add clear, recent photos. The first photo becomes your profile picture.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {photos.map((photo, index) => (
            <div key={photo.id || `${photo.name || 'photo'}-${index}`} className="relative aspect-square rounded-xl overflow-hidden border-2 border-[#6B1428] group bg-[#F8F9FB] dark:bg-[#252840]">
              <img src={photo.url} alt={photo.caption || `Photo ${index + 1}`} className="w-full h-full object-cover" />
              {index === 0 && (
                <span className="absolute top-1.5 left-1.5 bg-[#6B1428] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                  Main
                </span>
              )}
              <button
                type="button"
                onClick={() => onPhotoRemove(index)}
                className="absolute top-1.5 right-1.5 w-6 h-6 bg-[#EF4444] text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          {photos.length < PHOTO_MAX && (
            <label className="aspect-square rounded-xl border-2 border-dashed border-[#D1D5DB] dark:border-[#3c425e] hover:border-[#6B1428] hover:bg-[#FDF8F3] dark:hover:bg-[#252840] transition-colors cursor-pointer flex flex-col items-center justify-center gap-1.5">
              <input
                type="file"
                accept=".jpg,.jpeg,.png"
                multiple
                className="hidden"
                onChange={(e) => { onPhotoAdd(e.target.files); e.target.value = ''; }}
              />
              <div className="w-8 h-8 rounded-full bg-[#F3F4F6] dark:bg-[#2d3148] flex items-center justify-center">
                <Plus className="w-4 h-4 text-[#9CA3AF]" />
              </div>
              <span className="text-xs text-[#9CA3AF]">Add Photo</span>
              <span className="text-[10px] text-[#C4C9D4]">{photos.length}/{PHOTO_MAX}</span>
            </label>
          )}
        </div>
        <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1">
          <span className="text-[11px] text-[#9CA3AF]">• JPG or PNG only</span>
          <span className="text-[11px] text-[#9CA3AF]">• Max 5MB per photo</span>
          <span className="text-[11px] text-[#9CA3AF]">• Min 200×200px</span>
          <span className="text-[11px] text-[#9CA3AF]">• Up to 4 photos</span>
        </div>
        {photoError && (
          <p className="mt-2 text-xs text-[#EF4444] flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" /> {photoError}
          </p>
        )}
      </div>
      <Divider />
      <div>
        <SectionHeader icon={Users} title="Physical Attributes" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div><Label>Complexion</Label><ButtonGroup options={['Very Fair','Fair','Wheatish','Olive','Dusky','Dark']} value={f.complexion} onChange={(v) => set('complexion', v)} /></div>
          <div>
            <Label>Height</Label>
            <Select value={f.height} onValueChange={(v) => set('height', v)}>
              <SelectTrigger><SelectValue placeholder="Select height" /></SelectTrigger>
              <SelectContent>{HEIGHTS.map((h) => <SelectItem key={h} value={h}>{h}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Blood Group</Label><ButtonGroup options={['A+','A-','B+','B-','AB+','AB-','O+','O-']} value={f.bloodGroup} onChange={(v) => set('bloodGroup', v)} /></div>
          <div>
            <Label>Any Disability</Label>
            <ButtonGroup options={['None','Hearing','Vision','Physical','Other']} value={f.disability} onChange={(v) => { set('disability', v); if (v !== 'Other') set('disabilityOther', ''); }} />
            {f.disability === 'Other' && <input type="text" value={f.disabilityOther || ''} onChange={(e) => set('disabilityOther', e.target.value)} placeholder="Please specify" className={`${inputCls} mt-2`} />}
          </div>
        </div>
      </div>
      <Divider />
      <div>
        <SectionHeader icon={Heart} title="Lifestyle & Habits" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div><Label>Diet</Label><ButtonGroup options={['Vegetarian','Non-Veg','Eggetarian']} value={f.diet} onChange={(v) => set('diet', v)} /></div>
          <div><Label>Exercise / Fitness</Label><ButtonGroup options={['Never','Sometimes','Regularly']} value={f.exercise} onChange={(v) => set('exercise', v)} /></div>
          <div><Label>Smoking</Label><ButtonGroup options={['Non-Smoker','Occasionally','Regular Smoker']} value={f.smoking} onChange={(v) => set('smoking', v)} /></div>
          <div><Label>Drinking</Label><ButtonGroup options={['Non-Drinker','Occasionally','Regular Drinker']} value={f.drinking} onChange={(v) => set('drinking', v)} /></div>
        </div>
      </div>
      <Divider />
      <div>
        <SectionHeader icon={Heart} title="Hobbies & Interests" />
        <div className="space-y-4">
          <div>
            <Label>Hobbies <span className="text-[#9CA3AF] font-normal">(select all that apply)</span></Label>
            <div className="flex flex-wrap gap-2 mt-1.5">
              {PRESET_HOBBIES.map((h) => (
                <button key={h} type="button" onClick={() => toggleHobby(h)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${hobbies.includes(h) ? 'bg-[#6B1428] border-[#6B1428] text-white' : 'bg-white dark:bg-[#252840] border-[#E5E7EB] dark:border-[#2d3148] text-[#6B7280] dark:text-[#8b8fa8] hover:border-[#6B1428] hover:text-[#6B1428]'}`}>
                  {h}
                </button>
              ))}
              {hobbies.filter((h) => !PRESET_HOBBIES.includes(h)).map((h) => (
                <span key={h} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium bg-[#6B1428] border border-[#6B1428] text-white">
                  {h}<button type="button" onClick={() => setHobbies((p) => p.filter((x) => x !== h))} className="hover:opacity-70">×</button>
                </span>
              ))}
              <button type="button" onClick={() => setShowOtherHobby((v) => !v)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${showOtherHobby ? 'bg-[#6B1428] border-[#6B1428] text-white' : 'bg-white dark:bg-[#252840] border-dashed border-[#9CA3AF] text-[#6B7280] hover:border-[#6B1428] hover:text-[#6B1428]'}`}>
                + Other
              </button>
            </div>
            {showOtherHobby && (
              <div className="flex gap-2 mt-2">
                <input type="text" value={otherHobbyInput} onChange={(e) => setOtherHobbyInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && otherHobbyInput.trim()) { e.preventDefault(); const v = otherHobbyInput.trim(); setHobbies((p) => p.includes(v) ? p : [...p, v]); setOtherHobbyInput(''); }}}
                  placeholder="Type a hobby and press Add or Enter" className={`${inputCls} flex-1`} />
                <button type="button" onClick={() => { const v = otherHobbyInput.trim(); if (v) { setHobbies((p) => p.includes(v) ? p : [...p, v]); setOtherHobbyInput(''); }}}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#6B1428] hover:opacity-90 transition-opacity flex-shrink-0">Add</button>
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><Label>Favourite Cuisine</Label><MultiSelectWithOtherInput values={Array.isArray(f.favCuisine) ? f.favCuisine : []} onValuesChange={(v) => { set('favCuisine', v); if (!v.includes('Other')) set('favCuisineOther', ''); }} options={['Maharashtrian','North Indian','South Indian','Kashmiri','Punjabi','Gujarati','Rajasthani','Mughlai','Chinese','Italian','Mexican','Continental','Japanese','Thai','Street Food','Seafood','Vegan','Desserts','Other']} placeholder="Select cuisines" otherValue="Other" otherInputValue={f.favCuisineOther} onOtherInputChange={(v) => set('favCuisineOther', v)} otherInputPlaceholder="Add other cuisine" /></div>
            <div><Label>Favourite Music Genre</Label><MultiSelectWithOtherInput values={Array.isArray(f.favMusic) ? f.favMusic : []} onValuesChange={(v) => { set('favMusic', v); if (!v.includes('Other')) set('favMusicOther', ''); }} options={['Classical','Sufi','Bollywood','Ghazal','Qawwali','Pop','Rock','Jazz','Hip-Hop','EDM','Indie','Folk','Bhajans / Devotional','Instrumental','Lo-fi','Retro','Other']} placeholder="Select music genres" otherValue="Other" otherInputValue={f.favMusicOther} onOtherInputChange={(v) => set('favMusicOther', v)} otherInputPlaceholder="Add other music genre" /></div>
            <div><Label>Favourite Sports / Activity</Label><MultiSelectWithOtherInput values={Array.isArray(f.favSports) ? f.favSports : []} onValuesChange={(v) => { set('favSports', v); if (!v.includes('Other')) set('favSportsOther', ''); }} options={['Cricket','Football','Badminton','Tennis','Table Tennis','Kabaddi','Volleyball','Basketball','Running','Gym / Fitness','Yoga','Trekking','Cycling','Swimming','Martial Arts','Chess','Other']} placeholder="Select sports" otherValue="Other" otherInputValue={f.favSportsOther} onOtherInputChange={(v) => set('favSportsOther', v)} otherInputPlaceholder="Add other sport" /></div>
            <div><Label>Languages Known</Label><MultiSelectWithOtherInput values={Array.isArray(f.languagesKnown) ? f.languagesKnown : []} onValuesChange={(v) => { set('languagesKnown', v); if (!v.includes('Other')) set('languagesKnownOther', ''); }} options={['Marathi','Hindi','English','Kashmiri','Gujarati','Punjabi','Bengali','Kannada','Tamil','Telugu','Malayalam','Odia','Sanskrit','Arabic','German','French','Spanish','Other']} placeholder="Select languages" otherValue="Other" otherInputValue={f.languagesKnownOther} onOtherInputChange={(v) => set('languagesKnownOther', v)} otherInputPlaceholder="Add other language" /></div>
            <div><Label>Favourite Movies / Series</Label><MultiSelectWithOtherInput values={Array.isArray(f.favMovies) ? f.favMovies : []} onValuesChange={(v) => { set('favMovies', v); if (!v.includes('Other')) set('favMoviesOther', ''); }} options={['Drama','Romance','Comedy','Action','Thriller','Sci-Fi','Mystery','Biography','Historical','Documentary','Anime','Regional Cinema','Bollywood','Hollywood','Web Series','Other']} placeholder="Select movie types" otherValue="Other" otherInputValue={f.favMoviesOther} onOtherInputChange={(v) => set('favMoviesOther', v)} otherInputPlaceholder="Add other preference" /></div>
            <div><Label>Favourite Travel Destinations</Label><MultiSelectWithOtherInput values={Array.isArray(f.favTravel) ? f.favTravel : []} onValuesChange={(v) => { set('favTravel', v); if (!v.includes('Other')) set('favTravelOther', ''); }} options={['Mountains','Beaches','Pilgrimage Sites','Nature / Wildlife','Adventure Destinations','Heritage Places','International Travel','Road Trips','Staycations','Hill Stations','Cultural Festivals','Other']} placeholder="Select travel preferences" otherValue="Other" otherInputValue={f.favTravelOther} onOtherInputChange={(v) => set('favTravelOther', v)} otherInputPlaceholder="Add other preference" /></div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Step 3 — Career & Education
───────────────────────────────────────────────────────────────────────────── */
function Step3Form({ f, set, educations, setEducations, employments, setEmployments, businesses, setBusinesses, incomeSources, setIncomeSources }) {
  const setEdu = (i, k, v) => setEducations((p)  => p.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const setEmp = (i, k, v) => setEmployments((p) => p.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const setBiz = (i, k, v) => setBusinesses((p)  => p.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const setSrc = (i, k, v) => setIncomeSources((p) => p.map((x, j) => j === i ? { ...x, [k]: v } : x));

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between mb-4">
          <SectionHeader icon={GraduationCap} title="Education" />
          <button type="button" onClick={() => setEducations((p) => [...p, { ...EMPTY_EDUCATION }])} className="flex items-center gap-1.5 text-xs font-semibold text-[#6B1428] bg-[#FDF8F3] border border-[#F5E6D3] hover:bg-[#F5E6D3] px-3 py-1.5 rounded-lg transition-colors"><Plus className="w-3.5 h-3.5" /> Add More</button>
        </div>
        <div className="space-y-4">
          {educations.map((edu, idx) => (
            <div key={idx} className="relative border border-[#E5E7EB] dark:border-[#2d3148] rounded-xl p-4 bg-[#FAFAFA] dark:bg-[#1c1f2e]">
              {educations.length > 1 && (
                <button type="button" onClick={() => setEducations((p) => p.filter((_, j) => j !== idx))} className="absolute top-3 right-3 w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
              )}
              {educations.length > 1 && <p className="text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF] mb-3">{edu.level || `Education ${idx + 1}`}</p>}
              <div className="space-y-3">
                <div>
                  <Label>Qualification Level</Label>
                  <Select value={edu.level} onValueChange={(v) => setEdu(idx, 'level', v)}>
                    <SelectTrigger><SelectValue placeholder="Select level" /></SelectTrigger>
                    <SelectContent>{['10th (SSC)','12th (HSC)','Diploma',"Bachelor's (Pursuing)","Bachelor's (Completed)","Master's (Pursuing)","Master's (Completed)",'PhD (Pursuing)','PhD (Completed)','Professional (CA / CS / MBBS / LLB / B.Ed)','Other'].map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                  </Select>
                  {edu.level === 'Other' && <input type="text" value={edu.levelOther} onChange={(e) => setEdu(idx, 'levelOther', e.target.value)} placeholder="Enter your qualification" className={`${inputCls} mt-2`} />}
                </div>
                {edu.level && !['10th (SSC)','12th (HSC)','Diploma'].includes(edu.level) && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Degree Name</Label>
                      <Select value={edu.degreeType} onValueChange={(v) => setEdu(idx, 'degreeType', v)}>
                        <SelectTrigger><SelectValue placeholder="e.g. B.E., B.Tech" /></SelectTrigger>
                        <SelectContent>{['B.E.','B.Tech','B.Sc','B.Com','B.A.','BBA','BCA','M.E.','M.Tech','M.Sc','M.Com','M.A.','MBA','MCA','MBBS','BDS','MD','MS (Medical)','LLB','LLM','CA','CS','CMA','B.Ed','M.Ed','PhD','Other'].map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                      </Select>
                      {edu.degreeType === 'Other' && <input type="text" value={edu.degreeTypeOther} onChange={(e) => setEdu(idx, 'degreeTypeOther', e.target.value)} placeholder="Enter degree name" className={`${inputCls} mt-2`} />}
                    </div>
                    <div><Label>Field / Specialisation</Label><input type="text" value={edu.fieldOfStudy} onChange={(e) => setEdu(idx, 'fieldOfStudy', e.target.value)} placeholder="e.g. Computer Science" className={inputCls} /></div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>College / Institute</Label><input type="text" value={edu.collegeName} onChange={(e) => setEdu(idx, 'collegeName', e.target.value)} placeholder="e.g. COEP" className={inputCls} /></div>
                  <div><Label>University / Board</Label><input type="text" value={edu.universityName} onChange={(e) => setEdu(idx, 'universityName', e.target.value)} placeholder="e.g. Pune University" className={inputCls} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <Label>College Location</Label>
                    <LocationSelect prefix="college" values={edu} onChange={(field, value) => setEdu(idx, field, value)} />
                  </div>
                  <div><Label>Percentage / CGPA</Label><input type="text" value={edu.cgpa} onChange={(e) => setEdu(idx, 'cgpa', e.target.value)} placeholder="e.g. 8.4 CGPA" className={inputCls} /></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <Divider />
      <div>
        <SectionHeader icon={Briefcase} title="Employment" />
        <div className="mb-5">
          <Label>Employment Status</Label>
          <ButtonGroup options={['Employed','Business Owner','Self-Employed','Student','Not Working']} value={f.employmentStatus} onChange={(v) => set('employmentStatus', v)} />
        </div>
        {(f.employmentStatus === 'Employed' || f.employmentStatus === 'Business Owner' || f.employmentStatus === 'Self-Employed') && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
            <div><Label>Work Type</Label><ButtonGroup options={['Work from Office','Hybrid','Work from Home / Remote']} value={f.workType} onChange={(v) => set('workType', v)} /></div>
            <div>
              <Label>Weekly Off Days</Label>
              <div className="flex flex-wrap gap-2 mt-1">
                {['Rotating / Variable','No Fixed Off'].map((opt) => (
                  <button key={opt} type="button" onClick={() => { set('leaveDays', f.leaveDays === opt ? '' : opt); set('leaveDaysCustom', []); }} className={`px-3.5 py-2 rounded-xl text-sm font-medium border transition-all ${f.leaveDays === opt ? 'bg-[#6B1428] border-[#6B1428] text-white' : 'bg-white dark:bg-[#252840] border-[#E5E7EB] dark:border-[#2d3148] text-[#6B7280] hover:border-[#6B1428] hover:text-[#6B1428]'}`}>{opt}</button>
                ))}
                <button type="button" onClick={() => { set('leaveDays', f.leaveDays === 'Custom' ? '' : 'Custom'); if (f.leaveDays === 'Custom') set('leaveDaysCustom', []); }} className={`px-3.5 py-2 rounded-xl text-sm font-medium border transition-all ${f.leaveDays === 'Custom' ? 'bg-[#6B1428] border-[#6B1428] text-white' : 'bg-white dark:bg-[#252840] border-dashed border-[#9CA3AF] text-[#6B7280] hover:border-[#6B1428] hover:text-[#6B1428]'}`}>Choose Specific Days</button>
              </div>
              {f.leaveDays === 'Custom' && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map((day) => (
                    <button key={day} type="button" onClick={() => { const days = Array.isArray(f.leaveDaysCustom) ? f.leaveDaysCustom : []; set('leaveDaysCustom', days.includes(day) ? days.filter((d) => d !== day) : [...days, day]); }} className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${(Array.isArray(f.leaveDaysCustom) ? f.leaveDaysCustom : []).includes(day) ? 'bg-[#6B1428] border-[#6B1428] text-white' : 'bg-white dark:bg-[#252840] border-[#E5E7EB] dark:border-[#2d3148] text-[#6B7280] hover:border-[#6B1428] hover:text-[#6B1428]'}`}>{day}</button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        {f.employmentStatus === 'Student' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
            <div><Label>Course / Programme</Label><input type="text" value={f.studentCourse} onChange={(e) => set('studentCourse', e.target.value)} placeholder="e.g. MBA at IIM Ahmedabad" className={inputCls} /></div>
            <div><Label>Expected Completion Year</Label><input type="text" value={f.expectedYear} onChange={(e) => set('expectedYear', e.target.value)} placeholder="e.g. 2026" className={inputCls} /></div>
          </div>
        )}
        {f.employmentStatus === 'Not Working' && (
          <div className="mb-5"><Label>Reason / Note</Label><input type="text" value={f.notWorkingReason} onChange={(e) => set('notWorkingReason', e.target.value)} placeholder="e.g. Sabbatical, Health reasons" className={inputCls} /></div>
        )}
        {f.employmentStatus === 'Employed' && (
          <div className="space-y-3">
            {employments.map((emp, idx) => (
              <div key={idx} className="relative border border-[#E5E7EB] dark:border-[#2d3148] rounded-xl p-4 bg-[#FAFAFA] dark:bg-[#1c1f2e]">
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-md ${emp.isCurrent ? 'bg-[#DCFCE7] text-[#16A34A]' : 'bg-[#F3F4F6] dark:bg-[#252840] text-[#9CA3AF]'}`}>{emp.isCurrent ? 'Current' : `Previous ${idx}`}</span>
                  {employments.length > 1 && <button type="button" onClick={() => setEmployments((p) => p.filter((_, j) => j !== idx))} className="w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Designation</Label><input type="text" value={emp.designation} onChange={(e) => setEmp(idx, 'designation', e.target.value)} placeholder="e.g. Software Engineer" className={inputCls} /></div>
                  <div><Label>Employer Type</Label><Select value={emp.employerType} onValueChange={(v) => setEmp(idx, 'employerType', v)}><SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger><SelectContent>{['Private Sector','Government / PSU','MNC','Defence / Paramilitary','NGO / Non-Profit'].map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select></div>
                  <div><Label>Company Name</Label><input type="text" value={emp.companyName} onChange={(e) => setEmp(idx, 'companyName', e.target.value)} placeholder="e.g. Amazon" className={inputCls} /></div>
                  <div><Label>Company Address</Label><input type="text" value={emp.companyAddress} onChange={(e) => setEmp(idx, 'companyAddress', e.target.value)} placeholder="e.g. Electronic City" className={inputCls} /></div>
                  <IncomeInput label="Annual Income" amount={emp.annualIncome} currency={emp.annualIncomeCurrency || 'INR'} onAmountChange={(v) => setEmp(idx, 'annualIncome', v)} onCurrencyChange={(v) => setEmp(idx, 'annualIncomeCurrency', v)} />
                  <div className="col-span-2">
                    <Label>Work Location</Label>
                    <LocationSelect prefix="work" values={emp} onChange={(field, value) => setEmp(idx, field, value)} />
                  </div>
                </div>
              </div>
            ))}
            <button type="button" onClick={() => setEmployments((p) => [...p, { ...EMPTY_EMPLOYMENT, isCurrent: false }])} className="w-full flex items-center justify-center gap-2 text-xs font-semibold text-[#6B1428] bg-[#FDF8F3] border border-dashed border-[#E8D5A3] hover:bg-[#F5E6D3] py-2.5 rounded-xl transition-colors"><Plus className="w-3.5 h-3.5" /> Add Previous Organisation</button>
          </div>
        )}
        {f.employmentStatus === 'Business Owner' && (
          <div className="space-y-3">
            {businesses.map((biz, idx) => (
              <div key={idx} className="relative border border-[#E5E7EB] dark:border-[#2d3148] rounded-xl p-4 bg-[#FAFAFA] dark:bg-[#1c1f2e]">
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-md ${biz.isCurrent ? 'bg-[#DCFCE7] text-[#16A34A]' : 'bg-[#F3F4F6] dark:bg-[#252840] text-[#9CA3AF]'}`}>{biz.isCurrent ? 'Current' : `Previous ${idx}`}</span>
                  {businesses.length > 1 && <button type="button" onClick={() => setBusinesses((p) => p.filter((_, j) => j !== idx))} className="w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Business Name</Label><input type="text" value={biz.businessName} onChange={(e) => setBiz(idx, 'businessName', e.target.value)} placeholder="e.g. Pooja Enterprises" className={inputCls} /></div>
                  <div><Label>Business Address</Label><input type="text" value={biz.businessAddress} onChange={(e) => setBiz(idx, 'businessAddress', e.target.value)} placeholder="e.g. Cuff Parade, Mumbai" className={inputCls} /></div>
                  <div><Label>Business Type</Label><Select value={biz.businessType} onValueChange={(v) => setBiz(idx, 'businessType', v)}><SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger><SelectContent>{['Trading / Retail','Manufacturing','Services','Technology / IT','Food & Restaurant','Real Estate','Healthcare','Education','Transport / Logistics','Other'].map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select></div>
                  <div><Label>Nature of Business</Label><input type="text" value={biz.businessNature} onChange={(e) => setBiz(idx, 'businessNature', e.target.value)} placeholder="Brief description" className={inputCls} /></div>
                  <IncomeInput label="Annual Turnover" amount={biz.annualTurnover} currency={biz.annualTurnoverCurrency || 'INR'} onAmountChange={(v) => setBiz(idx, 'annualTurnover', v)} onCurrencyChange={(v) => setBiz(idx, 'annualTurnoverCurrency', v)} placeholder="e.g. 2000000" />
                  <div><Label>No. of Employees</Label><input type="text" inputMode="numeric" value={biz.employeeCount} onChange={(e) => setBiz(idx, 'employeeCount', e.target.value)} placeholder="e.g. 15" className={inputCls} /></div>
                </div>
              </div>
            ))}
            <button type="button" onClick={() => setBusinesses((p) => [...p, { ...EMPTY_BUSINESS, isCurrent: false }])} className="w-full flex items-center justify-center gap-2 text-xs font-semibold text-[#6B1428] bg-[#FDF8F3] border border-dashed border-[#E8D5A3] hover:bg-[#F5E6D3] py-2.5 rounded-xl transition-colors"><Plus className="w-3.5 h-3.5" /> Add Another Business</button>
          </div>
        )}
        {f.employmentStatus === 'Self-Employed' && (
          <div className="grid grid-cols-2 gap-4 mb-5">
            <div className="col-span-2">
              <Label>Profession / What do you do?</Label>
              <input type="text" value={f.occupation} onChange={(e) => set('occupation', e.target.value)} placeholder="e.g. Freelance Designer, Consultant, Doctor" className={inputCls} />
            </div>
            <IncomeInput label="Annual Income" amount={f.annualIncome} currency={f.annualIncomeCurrency || 'INR'} onAmountChange={(v) => set('annualIncome', v)} onCurrencyChange={(v) => set('annualIncomeCurrency', v)} placeholder="e.g. 600000" />
            <div className="col-span-2">
              <Label>Work Location</Label>
              <LocationSelect prefix="work" values={f} onChange={(field, value) => set(field, value)} />
            </div>
          </div>
        )}
        {(f.employmentStatus === 'Employed' || f.employmentStatus === 'Business Owner' || f.employmentStatus === 'Self-Employed' || incomeSources.length > 0) && (
          <div className="mt-5">
            <div className="flex items-center justify-between mb-3">
              <Label>Additional Income Sources</Label>
              <button type="button" onClick={() => setIncomeSources((p) => [...p, { ...EMPTY_INCOME_SRC }])} className="flex items-center gap-1.5 text-xs font-semibold text-[#6B1428] bg-[#FDF8F3] border border-[#F5E6D3] hover:bg-[#F5E6D3] px-3 py-1.5 rounded-lg transition-colors"><Plus className="w-3.5 h-3.5" /> Add</button>
            </div>
            {incomeSources.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E5E7EB] dark:border-[#2d3148] bg-[#F8F9FB] dark:bg-[#1c1f2e] py-4 text-center"><p className="text-xs text-[#9CA3AF]">No additional income sources added</p></div>
            ) : (
              <div className="space-y-3">
                {incomeSources.map((src, idx) => (
                  <div key={idx} className="relative border border-[#E5E7EB] dark:border-[#2d3148] rounded-xl p-4 bg-[#FAFAFA] dark:bg-[#1c1f2e]">
                    <button type="button" onClick={() => setIncomeSources((p) => p.filter((_, j) => j !== idx))} className="absolute top-3 right-3 w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                    <div className="grid grid-cols-2 gap-3">
                      <div><Label>Source Type</Label><Select value={src.source} onValueChange={(v) => setSrc(idx, 'source', v)}><SelectTrigger><SelectValue placeholder="Select source" /></SelectTrigger><SelectContent>{['Rental Income','Agricultural Income','Freelance / Consulting','Investment / Dividends','Pension','Family Business Profit','Other'].map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select>{src.source === 'Other' && <input type="text" value={src.sourceOther} onChange={(e) => setSrc(idx, 'sourceOther', e.target.value)} placeholder="Specify source" className={`${inputCls} mt-2`} />}</div>
                      <IncomeInput label="Amount (per year)" amount={src.amount} currency={src.amountCurrency || 'INR'} onAmountChange={(v) => setSrc(idx, 'amount', v)} onCurrencyChange={(v) => setSrc(idx, 'amountCurrency', v)} placeholder="e.g. 120000" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Step 4 — Family Background
───────────────────────────────────────────────────────────────────────────── */
function Step4Form({ f, set, siblings, setSiblings, kakas, setKakas, mamas, setMamas, fuvas, setFuvas, mavsas, setMavsas, customRelatives, setCustomRelatives, addresses, setAddresses }) {
  const setSib   = (i, k, v) => setSiblings((p) => p.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const setKaka  = (i, k, v) => setKakas((p) => p.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const setMama  = (i, k, v) => setMamas((p) => p.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const setFuva  = (i, k, v) => setFuvas((p) => p.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const setMavsa = (i, k, v) => setMavsas((p) => p.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const setCust  = (i, k, v) => setCustomRelatives((p) => p.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const setAddr  = (i, k, v) => setAddresses((p) => p.map((x, j) => j === i ? { ...x, [k]: v } : x));

  return (
    <div className="space-y-6">
      <div>
        <SectionHeader icon={Home} title="Family Overview" />
        <div><Label>Family Type</Label><ButtonGroup options={['Nuclear','Joint','Extended']} value={f.familyType} onChange={(v) => set('familyType', v)} /></div>
      </div>
      <Divider />
      <FamilyParentBlock f={f} set={set} prefix="father" title="Father's Details" />
      <Divider />
      <FamilyParentBlock f={f} set={set} prefix="mother" title="Mother's Details" />
      <Divider />
      <GrandparentBlock f={f} set={set} prefix="paternalGrand" title="Paternal Grandfather" />
      <Divider />
      <GrandparentBlock f={f} set={set} prefix="maternalGrand" title="Maternal Grandfather" />
      <Divider />
      <div>
        <div className="flex items-center justify-between mb-4">
          <SectionHeader icon={Users} title="Siblings" />
          <button type="button" onClick={() => setSiblings((p) => [...p, { ...EMPTY_SIBLING }])} className="flex items-center gap-1.5 text-xs font-semibold text-[#6B1428] bg-[#FDF8F3] border border-[#F5E6D3] hover:bg-[#F5E6D3] px-3 py-1.5 rounded-lg transition-colors"><Plus className="w-3.5 h-3.5" /> Add Sibling</button>
        </div>
        {siblings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E5E7EB] dark:border-[#2d3148] bg-[#F8F9FB] dark:bg-[#1c1f2e] py-5 text-center"><p className="text-xs text-[#9CA3AF]">No siblings added yet</p></div>
        ) : (
          <div className="space-y-4">
            {siblings.map((sib, idx) => (
              <div key={idx} className="border border-[#E5E7EB] dark:border-[#2d3148] rounded-xl p-4 bg-[#FAFAFA] dark:bg-[#1c1f2e] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex border border-[#E5E7EB] dark:border-[#2d3148] rounded-lg overflow-hidden text-xs font-semibold">
                      {['Brother','Sister'].map((t) => (
                        <button key={t} type="button" onClick={() => setSib(idx, 'type', t)} className={`px-3 py-1.5 transition-colors ${sib.type === t ? 'bg-[#6B1428] text-white' : 'bg-white dark:bg-[#252840] text-[#6B7280] hover:text-[#6B1428]'}`}>{t}</button>
                      ))}
                    </div>
                    <span className="text-xs text-[#9CA3AF]">#{idx + 1}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <DeceasedToggle compact checked={Boolean(sib.isDeceased)} onChange={(checked) => setDeceasedWithLateTitle((field, value) => setSib(idx, field, value), 'title', 'isDeceased', checked)} />
                    <button type="button" onClick={() => setSiblings((p) => p.filter((_, j) => j !== idx))} className="w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
                <div className="grid grid-cols-[90px_1fr_1fr] gap-2">
                  <div><Label>Title</Label><TitleSelect value={sib.title} onChange={(v) => setSib(idx, 'title', v)} disabled={sib.isDeceased} /></div>
                  <div><Label>Full Name</Label><input type="text" value={sib.name} onChange={(e) => setSib(idx, 'name', e.target.value)} placeholder="Full name" className={inputCls} /></div>
                  <div><Label>Occupation</Label><input type="text" value={sib.occupation} onChange={(e) => setSib(idx, 'occupation', e.target.value)} placeholder="e.g. Engineer at TCS" className={inputCls} /></div>
                  {!sib.isDeceased && <div className="col-span-2"><StoredPhoneInput label="Mobile Number" value={sib.mobile} onChange={(v) => setSib(idx, 'mobile', v)} placeholder="Phone number" /></div>}
                  <div><Label>City</Label><input type="text" value={sib.city || ''} onChange={(e) => setSib(idx, 'city', e.target.value)} placeholder="e.g. Mumbai" className={inputCls} /></div>
                  <div className="col-span-3"><Label>Education</Label><input type="text" value={sib.education} onChange={(e) => setSib(idx, 'education', e.target.value)} placeholder="e.g. B.Tech" className={inputCls} /></div>
                </div>
                <div className="flex items-center gap-3 pt-3 border-t border-[#F3F4F6] dark:border-[#2d3148]">
                  <span className="text-xs font-semibold text-[#374151] dark:text-[#c8cade]">Married?</span>
                  <button type="button" onClick={() => setSib(idx, 'isMarried', !sib.isMarried)} className={`relative inline-flex h-5 w-9 flex-shrink-0 items-center rounded-full transition-colors ${sib.isMarried ? 'bg-[#6B1428]' : 'bg-[#E5E7EB]'}`}>
                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${sib.isMarried ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
                  </button>
                  <span className={`text-xs font-semibold ${sib.isMarried ? 'text-[#6B1428]' : 'text-[#9CA3AF]'}`}>{sib.isMarried ? 'Yes' : 'No'}</span>
                </div>
                {sib.isMarried && (
                  <div className="space-y-3 pt-3 border-t border-[#F3F4F6] dark:border-[#2d3148]">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF]">{sib.type === 'Brother' ? "Brother's Wife" : "Sister's Husband"}</p>
                      <DeceasedToggle compact checked={Boolean(sib.spouseIsDeceased)} onChange={(checked) => setDeceasedWithLateTitle((field, value) => setSib(idx, field, value), 'spouseTitle', 'spouseIsDeceased', checked)} />
                    </div>
                    <div className="grid grid-cols-[90px_1fr_1fr] gap-2">
                      <div><Label>Title</Label><TitleSelect value={sib.spouseTitle} onChange={(v) => setSib(idx, 'spouseTitle', v)} disabled={sib.spouseIsDeceased} /></div>
                      <div><Label>Spouse Name</Label><input type="text" value={sib.spouseName} onChange={(e) => setSib(idx, 'spouseName', e.target.value)} placeholder="Full name" className={inputCls} /></div>
                      <div><Label>Occupation</Label><input type="text" value={sib.spouseOccupation} onChange={(e) => setSib(idx, 'spouseOccupation', e.target.value)} placeholder="e.g. Doctor" className={inputCls} /></div>
                      {!sib.spouseIsDeceased && <div className="col-span-2"><StoredPhoneInput label="Spouse Mobile" value={sib.spouseMobile} onChange={(v) => setSib(idx, 'spouseMobile', v)} placeholder="Phone number" /></div>}
                      <div><Label>Spouse City</Label><input type="text" value={sib.spouseCity || ''} onChange={(e) => setSib(idx, 'spouseCity', e.target.value)} placeholder="e.g. Pune" className={inputCls} /></div>
                      <div className="col-span-3"><Label>Spouse Education</Label><input type="text" value={sib.spouseEducation} onChange={(e) => setSib(idx, 'spouseEducation', e.target.value)} placeholder="e.g. MBBS" className={inputCls} /></div>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-3">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF]">Father-in-Law</p>
                      <DeceasedToggle compact checked={Boolean(sib.filIsDeceased)} onChange={(checked) => setDeceasedWithLateTitle((field, value) => setSib(idx, field, value), 'filTitle', 'filIsDeceased', checked)} />
                    </div>
                    <div className="grid grid-cols-[90px_1fr_1fr] gap-2">
                      <div><Label>Title</Label><TitleSelect value={sib.filTitle} onChange={(v) => setSib(idx, 'filTitle', v)} disabled={sib.filIsDeceased} /></div>
                      <div><Label>Full Name</Label><input type="text" value={sib.filName} onChange={(e) => setSib(idx, 'filName', e.target.value)} placeholder="Full name" className={inputCls} /></div>
                      <div><Label>Occupation</Label><input type="text" value={sib.filOccupation} onChange={(e) => setSib(idx, 'filOccupation', e.target.value)} placeholder="e.g. Retired Government Officer" className={inputCls} /></div>
                      {!sib.filIsDeceased && <div className="col-span-2"><StoredPhoneInput label="Mobile Number" value={sib.filMobile} onChange={(v) => setSib(idx, 'filMobile', v)} placeholder="Phone number" /></div>}
                      <div><Label>City</Label><input type="text" value={sib.filCity || ''} onChange={(e) => setSib(idx, 'filCity', e.target.value)} placeholder="e.g. Delhi" className={inputCls} /></div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      <Divider />
      <FamilyRelativeSection label="Kaka (Paternal Uncle)" items={kakas} setItem={setKaka} addItem={() => setKakas((p) => [...p, { ...EMPTY_RELATIVE }])} removeItem={(i) => setKakas((p) => p.filter((_, j) => j !== i))} />
      <Divider />
      <FamilyRelativeSection label="Mama (Maternal Uncle)" items={mamas} setItem={setMama} addItem={() => setMamas((p) => [...p, { ...EMPTY_RELATIVE }])} removeItem={(i) => setMamas((p) => p.filter((_, j) => j !== i))} />
      <Divider />
      <FamilyRelativeSection label="Fuva (Father's Sister's Husband)" items={fuvas} setItem={setFuva} addItem={() => setFuvas((p) => [...p, { ...EMPTY_RELATIVE }])} removeItem={(i) => setFuvas((p) => p.filter((_, j) => j !== i))} />
      <Divider />
      <FamilyRelativeSection label="Mavsa (Mother's Sister's Husband)" items={mavsas} setItem={setMavsa} addItem={() => setMavsas((p) => [...p, { ...EMPTY_RELATIVE }])} removeItem={(i) => setMavsas((p) => p.filter((_, j) => j !== i))} />
      <Divider />
      <FamilyRelativeSection label="Other Relatives" items={customRelatives} setItem={setCust} addItem={() => setCustomRelatives((p) => [...p, { ...EMPTY_RELATIVE }])} removeItem={(i) => setCustomRelatives((p) => p.filter((_, j) => j !== i))} />
      <Divider />
      <div>
        <div className="flex items-center justify-between mb-4">
          <SectionHeader icon={Home} title="Addresses" />
          <button type="button" onClick={() => setAddresses((p) => [...p, { ...EMPTY_ADDRESS }])} className="flex items-center gap-1.5 text-xs font-semibold text-[#6B1428] bg-[#FDF8F3] border border-[#F5E6D3] hover:bg-[#F5E6D3] px-3 py-1.5 rounded-lg transition-colors"><Plus className="w-3.5 h-3.5" /> Add Address</button>
        </div>
        {addresses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E5E7EB] dark:border-[#2d3148] bg-[#F8F9FB] dark:bg-[#1c1f2e] py-5 text-center"><p className="text-xs text-[#9CA3AF]">No addresses added yet</p></div>
        ) : (
          <div className="space-y-3">
            {addresses.map((addr, idx) => (
              <div key={idx} className="relative border border-[#E5E7EB] dark:border-[#2d3148] rounded-xl p-4 bg-[#FAFAFA] dark:bg-[#1c1f2e]">
                <button type="button" onClick={() => setAddresses((p) => p.filter((_, j) => j !== idx))} className="absolute top-3 right-3 w-6 h-6 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Label</Label><input type="text" value={addr.label} onChange={(e) => setAddr(idx, 'label', e.target.value)} placeholder="e.g. Home, Office" className={inputCls} /></div>
                  <div><Label>Pincode</Label><input type="text" value={addr.pincode} onChange={(e) => setAddr(idx, 'pincode', e.target.value)} placeholder="e.g. 411001" className={inputCls} /></div>
                  <div className="col-span-2"><Label>Address Line</Label><input type="text" value={addr.line1} onChange={(e) => setAddr(idx, 'line1', e.target.value)} placeholder="Street / Building / Area" className={inputCls} /></div>
                  <div><Label>City</Label><input type="text" value={addr.city} onChange={(e) => setAddr(idx, 'city', e.target.value)} placeholder="e.g. Pune" className={inputCls} /></div>
                  <div><Label>State</Label><input type="text" value={addr.state} onChange={(e) => setAddr(idx, 'state', e.target.value)} placeholder="e.g. Maharashtra" className={inputCls} /></div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Main screen
───────────────────────────────────────────────────────────────────────────── */
export function EditProfileScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, profileId: ctxProfileId, token, login } = useAuthContext();

  const displayName     = user?.fullName || user?.name || 'User';
  const displayInitials = displayName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  const [step,            setStep]            = useState(1);
  const [loading,         setLoading]         = useState(true);
  const [saving,          setSaving]          = useState(false);
  const [loadError,       setLoadError]       = useState(null);
  const [saveError,       setSaveError]       = useState('');
  const [savedStep,       setSavedStep]       = useState(null);
  const [showLogout,      setShowLogout]      = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);
  const contactSectionRef = useRef(null);
  const verificationSectionRef = useRef(null);
  const photosRef = useRef([]);
  const [profileId, setProfileId] = useState(ctxProfileId || null);
  const [contactInfo, setContactInfo] = useState({
    email: user?.email || '',
    phone: user?.phone || '',
    phoneCountryCode: '91',
    emailVerified: Boolean(user?.emailVerified),
    phoneVerified: Boolean(user?.phoneVerified),
  });
  const [verificationStatus, setVerificationStatus] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [photoError, setPhotoError] = useState('');


  /* ── Form state (flat scalars) ── */
  const [f, setF] = useState({
    maritalStatus: '', community: '', gotra: '', gotraOther: '', kuldevi: '', kuldeviOther: '',
    motherTongue: '', motherTongueOther: '', religiousPractice: '',
    ...emptyLocationFields('current'),
    about: '', expectations: [], expectationsOther: '',
    birthName: '', birthPlace: '', birthLatitude: null, birthLongitude: null, birthTime: '',
    complexion: '', height: '', bloodGroup: '', disability: '', disabilityOther: '',
    diet: '', exercise: '', smoking: '', drinking: '',
    favCuisine: [], favCuisineOther: '', favMusic: [], favMusicOther: '',
    favSports: [], favSportsOther: '', languagesKnown: [], languagesKnownOther: '',
    favMovies: [], favMoviesOther: '', favTravel: [], favTravelOther: '',
    employmentStatus: '', workType: '', leaveDays: '', leaveDaysCustom: [],
    occupation: '', annualIncome: '', annualIncomeCurrency: 'INR',
    ...emptyLocationFields('work'),
    studentCourse: '', expectedYear: '', notWorkingReason: '',
    familyType: '',
    fatherTitle: '', fatherName: '', fatherOccupation: '', fatherMobile: '', fatherCity: '', fatherIsDeceased: false,
    motherTitle: '', motherName: '', motherOccupation: '', motherMobile: '', motherCity: '', motherIsDeceased: false,
    paternalGrandTitle: '', paternalGrandName: '', paternalGrandOccupation: '', paternalGrandMobile: '', paternalGrandCity: '', paternalGrandIsDeceased: false,
    maternalGrandTitle: '', maternalGrandName: '', maternalGrandOccupation: '', maternalGrandMobile: '', maternalGrandCity: '', maternalGrandIsDeceased: false,
  });
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));

  /* ── Array state ── */
  const [hobbies,         setHobbies]         = useState([]);
  const [educations,      setEducations]       = useState([{ ...EMPTY_EDUCATION }]);
  const [employments,     setEmployments]      = useState([{ ...EMPTY_EMPLOYMENT }]);
  const [businesses,      setBusinesses]       = useState([{ ...EMPTY_BUSINESS }]);
  const [incomeSources,   setIncomeSources]    = useState([]);
  const [siblings,        setSiblings]         = useState([]);
  const [kakas,           setKakas]            = useState([]);
  const [mamas,           setMamas]            = useState([]);
  const [fuvas,           setFuvas]            = useState([]);
  const [mavsas,          setMavsas]           = useState([]);
  const [customRelatives, setCustomRelatives]  = useState([]);
  const [addresses,       setAddresses]        = useState([]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const requestedStep = Number(params.get('step'));
    if (Number.isInteger(requestedStep) && requestedStep >= 1 && requestedStep <= STEPS.length) {
      setStep(requestedStep);
    }
  }, [location.search]);

  useEffect(() => {
    let cancelled = false;
    getVerificationStatus()
      .then((next) => {
        if (!cancelled) setVerificationStatus(next?.verificationStatus || null);
      })
      .catch(() => {
        if (!cancelled) setVerificationStatus(null);
      });
    return () => { cancelled = true; };
  }, []);

  /* ── Close profile menu on outside click ── */
  useEffect(() => {
    const handler = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  useEffect(() => () => {
    photosRef.current.forEach((photo) => {
      if (photo.previewUrl && photo.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(photo.previewUrl);
      }
    });
  }, []);

  const handlePhotoAdd = async (files) => {
    setPhotoError('');
    const incoming = Array.from(files || []);
    if (photos.length >= PHOTO_MAX) {
      setPhotoError(`You can upload a maximum of ${PHOTO_MAX} photos.`);
      return;
    }

    const slots = PHOTO_MAX - photos.length;
    if (incoming.length > slots) {
      setPhotoError(`Only ${slots} more photo(s) can be added. Extra files were ignored.`);
    }

    for (const file of incoming.slice(0, slots)) {
      if (!PHOTO_ACCEPTED.includes(file.type)) {
        setPhotoError('Only JPG and PNG images are allowed.');
        continue;
      }
      if (file.size > PHOTO_MAX_MB * 1024 * 1024) {
        setPhotoError(`Each photo must be under ${PHOTO_MAX_MB}MB.`);
        continue;
      }
      if (photos.some((photo) => photo.name === file.name && photo.size === file.size)) {
        setPhotoError('This photo has already been added.');
        continue;
      }

      const previewUrl = URL.createObjectURL(file);
      try {
        const { width, height } = await loadImageDimensions(previewUrl);
        if (width < PHOTO_MIN_DIM || height < PHOTO_MIN_DIM) {
          setPhotoError(`Photos must be at least ${PHOTO_MIN_DIM}×${PHOTO_MIN_DIM}px.`);
          URL.revokeObjectURL(previewUrl);
          continue;
        }
        setPhotos((prev) => [
          ...prev,
          {
            file,
            name: file.name,
            size: file.size,
            url: previewUrl,   // blob URL for local preview; replaced with CF URL after upload
            previewUrl,
            storageKey: null,  // set after S3 upload
            caption: file.name,
          },
        ]);
      } catch (error) {
        setPhotoError(error?.message || 'Could not process the image.');
        URL.revokeObjectURL(previewUrl);
      }
    }
  };

  const handlePhotoRemove = (index) => {
    setPhotos((prev) => {
      const target = prev[index];
      if (target?.previewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((_, currentIndex) => currentIndex !== index);
    });
    setPhotoError('');
  };

  /* ── Load profile from API ── */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const p = await getMyProfile();
        if (cancelled) return;
        setProfileId(p.id);
        {
          const owner = p.candidateUser || p.createdByUser || null;
          setContactInfo({
            email: owner?.email || p.candidateEmail || user?.email || '',
            phone: owner?.phone || p.candidatePhone || user?.phone || '',
            phoneCountryCode: owner?.phoneCountryCode || p.candidatePhoneCountryCode || '91',
            emailVerified: Boolean(owner?.emailVerified),
            phoneVerified: Boolean(owner?.phoneVerified || p.candidatePhoneVerified),
          });
        }
        setF({
          maritalStatus:       p.maritalStatus       || '',
          community:           p.community           || '',
          gotra:               p.gotra               || '',
          gotraOther:          p.gotraOther          || '',
          kuldevi:             p.kuldevi             || '',
          kuldeviOther:        '',
          motherTongue:        p.motherTongue        || '',
          motherTongueOther:   p.motherTongueOther   || '',
          religiousPractice:   p.religiousPractice   || '',
          currentCity:         p.currentCity         || '',
          currentCityOther:    p.currentCityOther    || '',
          currentState:        p.currentState        || '',
          currentStateOther:   p.currentStateOther   || '',
          currentCountry:      p.currentCountry      || '',
          currentCountryOther: p.currentCountryOther || '',
          about:               p.about               || '',
          expectations:        p.expectations        || [],
          expectationsOther:   p.expectationsOther   || '',
          birthName:           p.birthName           || '',
          birthPlace:          p.birthPlace          || '',
          birthLatitude:       p.birthLatitude != null ? Number(p.birthLatitude) : null,
          birthLongitude:      p.birthLongitude != null ? Number(p.birthLongitude) : null,
          birthTime:           p.birthTime           || '',
          complexion:          p.complexion          || '',
          height:              p.height              || '',
          bloodGroup:          p.bloodGroup          || '',
          disability:          p.disability          || '',
          disabilityOther:     p.disabilityOther     || '',
          diet:                p.diet                || '',
          exercise:            p.exercise            || '',
          smoking:             p.smoking             || '',
          drinking:            p.drinking            || '',
          favCuisine:          p.favCuisine          || [],
          favCuisineOther:     p.favCuisineOther     || '',
          favMusic:            p.favMusic            || [],
          favMusicOther:       p.favMusicOther       || '',
          favSports:           p.favSports           || [],
          favSportsOther:      p.favSportsOther      || '',
          languagesKnown:      p.languagesKnown      || [],
          languagesKnownOther: p.languagesKnownOther || '',
          favMovies:           p.favMovies           || [],
          favMoviesOther:      p.favMoviesOther      || '',
          favTravel:           p.favTravel           || [],
          favTravelOther:      p.favTravelOther      || '',
          employmentStatus:    p.employmentStatus    || '',
          workType:            p.workType            || '',
          leaveDays:           p.leaveDays           || '',
          leaveDaysCustom:     p.leaveDaysCustom     || [],
          occupation:          p.occupation          || '',
          annualIncome:        p.annualIncome        || '',
          annualIncomeCurrency: p.annualIncomeCurrency || 'INR',
          workCity:            p.workCity            || '',
          workCityOther:       p.workCityOther       || '',
          workState:           p.workState           || '',
          workStateOther:      p.workStateOther      || '',
          workCountry:         p.workCountry         || '',
          workCountryOther:    p.workCountryOther    || '',
          studentCourse:       p.studentCourse       || '',
          expectedYear:        p.expectedYear        || '',
          notWorkingReason:    p.notWorkingReason    || '',
          familyType:          p.familyType          || '',
          fatherTitle:         p.fatherTitle         || '',
          fatherName:          p.fatherName          || '',
          fatherOccupation:    p.fatherOccupation    || '',
          fatherMobile:        p.fatherMobile        || '',
          fatherCity:          p.fatherCity          || '',
          fatherIsDeceased:    Boolean(p.fatherIsDeceased),
          motherTitle:         p.motherTitle         || '',
          motherName:          p.motherName          || '',
          motherOccupation:    p.motherOccupation    || '',
          motherMobile:        p.motherMobile        || '',
          motherCity:          p.motherCity          || '',
          motherIsDeceased:    Boolean(p.motherIsDeceased),
          paternalGrandTitle:      p.paternalGrandTitle      || '',
          paternalGrandName:       p.paternalGrandName       || '',
          paternalGrandOccupation: p.paternalGrandOccupation || '',
          paternalGrandMobile:     p.paternalGrandMobile     || '',
          paternalGrandCity:       p.paternalGrandCity       || '',
          paternalGrandIsDeceased: Boolean(p.paternalGrandIsDeceased),
          maternalGrandTitle:      p.maternalGrandTitle      || '',
          maternalGrandName:       p.maternalGrandName       || '',
          maternalGrandOccupation: p.maternalGrandOccupation || '',
          maternalGrandMobile:     p.maternalGrandMobile     || '',
          maternalGrandCity:       p.maternalGrandCity       || '',
          maternalGrandIsDeceased: Boolean(p.maternalGrandIsDeceased),
        });
        setHobbies(p.hobbies || []);
        setEducations(p.educations?.length > 0 ? p.educations.map((e) => ({
          level: e.level || '', levelOther: e.levelOther || '', degreeType: e.degreeType || '', degreeTypeOther: e.degreeTypeOther || '',
          fieldOfStudy: e.fieldOfStudy || '', collegeName: e.collegeName || '', universityName: e.universityName || '',
          collegeCity: e.collegeCity || '', collegeCityOther: e.collegeCityOther || '',
          collegeState: e.collegeState || '', collegeStateOther: e.collegeStateOther || '',
          collegeCountry: e.collegeCountry || '', collegeCountryOther: e.collegeCountryOther || '',
          cgpa: e.cgpa || '',
        })) : [{ ...EMPTY_EDUCATION }]);
        setEmployments(p.employments?.length > 0 ? p.employments.map((e) => ({
          designation: e.designation || '', employerType: e.employerType || '', companyName: e.companyName || '',
          companyAddress: e.companyAddress || '', annualIncome: e.annualIncome || '', annualIncomeCurrency: e.annualIncomeCurrency || 'INR',
          workCity: e.workCity || '', workCityOther: e.workCityOther || '',
          workState: e.workState || '', workStateOther: e.workStateOther || '',
          workCountry: e.workCountry || '', workCountryOther: e.workCountryOther || '',
          isCurrent: e.isCurrent,
        })) : [{ ...EMPTY_EMPLOYMENT }]);
        setBusinesses(p.businesses?.length > 0 ? p.businesses.map((b) => ({ businessName: b.businessName || '', businessAddress: b.businessAddress || '', businessType: b.businessType || '', businessNature: b.businessNature || '', annualTurnover: b.annualTurnover || '', annualTurnoverCurrency: b.annualTurnoverCurrency || 'INR', employeeCount: b.employeeCount || '', isCurrent: b.isCurrent })) : [{ ...EMPTY_BUSINESS }]);
        setIncomeSources(p.incomeSources?.map((s) => ({ source: s.source || '', sourceOther: s.sourceOther || '', amount: s.amount || '', amountCurrency: s.amountCurrency || 'INR' })) || []);
        setPhotos((p.photos || []).filter((photo) => photo.url).map((photo) => ({
          id: photo.id,
          url: photo.url,
          previewUrl: null,
          caption: photo.caption || '',
          name: photo.caption || `Photo ${photo.sortOrder + 1}`,
          size: null,
        })));
        setSiblings(p.siblings?.map((s) => ({
          type: s.type === 'SISTER' ? 'Sister' : 'Brother',
          title: s.title || '', name: s.name || '', occupation: s.occupation || '',
          city: s.city || '', education: s.education || '', mobile: s.mobile || '',
          isDeceased: Boolean(s.isDeceased),
          isMarried: s.isMarried || false,
          spouseTitle: s.spouseTitle || '', spouseName: s.spouseName || '',
          spouseOccupation: s.spouseOccupation || '', spouseCity: s.spouseCity || '',
          spouseEducation: s.spouseEducation || '', spouseMobile: s.spouseMobile || '',
          spouseIsDeceased: Boolean(s.spouseIsDeceased),
          filTitle: s.filTitle || '', filName: s.filName || '',
          filOccupation: s.filOccupation || '', filCity: s.filCity || '', filMobile: s.filMobile || '',
          filIsDeceased: Boolean(s.filIsDeceased),
        })) || []);
        const relsByCategory = (cat) => (p.relatives || []).filter((r) => r.category === cat).map((r) => ({ title: r.title || '', name: r.name || '', occupation: r.occupation || '', city: r.city || '', mobile: r.mobile || '', isDeceased: Boolean(r.isDeceased) }));
        setKakas(relsByCategory('KAKA'));
        setMamas(relsByCategory('MAMA'));
        setFuvas(relsByCategory('FUVA'));
        setMavsas(relsByCategory('MAVSA'));
        setCustomRelatives(relsByCategory('CUSTOM'));
        setAddresses(p.addresses?.map((a) => ({ label: a.label || '', line1: a.line1 || '', city: a.city || '', state: a.state || '', pincode: a.pincode || '' })) || []);
        setLoading(false);
      } catch (err) {
        if (!cancelled) { setLoadError(err?.response?.data?.message || 'Failed to load profile'); setLoading(false); }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  /* ── Upload any locally-picked photos to S3, return merged photo list ── */
  const uploadPendingPhotos = async (currentPhotos) => {
    const result = [];
    for (const photo of currentPhotos) {
      if (!photo.file) {
        // Already uploaded (has storageKey / CF URL) — keep as-is
        result.push(photo);
        continue;
      }
      try {
        const { uploadUrl, storageKey, publicUrl } = await presignProfilePhoto(
          photo.file.type,
          photo.file.size,
        );
        const uploadResponse = await fetch(uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': photo.file.type },
          body: photo.file,
        });
        if (!uploadResponse.ok) {
          throw new Error(`Photo upload failed with status ${uploadResponse.status}.`);
        }
        // Revoke the old blob URL to free memory
        if (photo.previewUrl?.startsWith('blob:')) URL.revokeObjectURL(photo.previewUrl);
        result.push({ ...photo, file: null, previewUrl: null, url: publicUrl, storageKey });
      } catch {
        throw new Error(`Failed to upload photo "${photo.name}". Please try again.`);
      }
    }
    return result;
  };

  /* ── Save current step ── */
  const handleSave = async () => {
    if (!profileId) return;
    setSaving(true);
    setSaveError('');
    try {
      if (step === 1) {
        const step2Payload = {
          community:         f.community         || undefined,
          maritalStatus:     f.maritalStatus     || undefined,
          gotra:             f.gotra             || undefined,
          gotraOther:        f.gotraOther        || undefined,
          kuldevi:           f.kuldevi           || undefined,
          motherTongue:      f.motherTongue      || undefined,
          motherTongueOther: f.motherTongueOther || undefined,
          religiousPractice: f.religiousPractice || undefined,
          about:             f.about             || undefined,
          expectations:      f.expectations?.length > 0 ? f.expectations : undefined,
          expectationsOther: f.expectationsOther || undefined,
          birthName:         f.birthName         || undefined,
          birthPlace:        f.birthPlace        || undefined,
          birthLatitude:     Number.isFinite(f.birthLatitude) ? f.birthLatitude : undefined,
          birthLongitude:    Number.isFinite(f.birthLongitude) ? f.birthLongitude : undefined,
          birthTime:         f.birthTime         || undefined,
        };
        assignLocationPayload(step2Payload, 'current', f);
        await updateStep2(profileId, step2Payload);
      } else if (step === 2) {
        // Upload any locally-picked photos to S3 before saving profile
        const uploadedPhotos = await uploadPendingPhotos(photos);
        const updatedProfile = await updateStep3(profileId, {
          complexion:          f.complexion          || undefined,
          height:              f.height              || undefined,
          bloodGroup:          f.bloodGroup          || undefined,
          disability:          f.disability          || undefined,
          disabilityOther:     f.disabilityOther     || undefined,
          diet:                f.diet                || undefined,
          exercise:            f.exercise            || undefined,
          smoking:             f.smoking             || undefined,
          drinking:            f.drinking            || undefined,
          hobbies:             hobbies.length > 0 ? hobbies : undefined,
          favCuisine:          f.favCuisine?.length > 0 ? f.favCuisine : undefined,
          favCuisineOther:     f.favCuisineOther     || undefined,
          favMusic:            f.favMusic?.length > 0 ? f.favMusic : undefined,
          favMusicOther:       f.favMusicOther       || undefined,
          favSports:           f.favSports?.length > 0 ? f.favSports : undefined,
          favSportsOther:      f.favSportsOther      || undefined,
          languagesKnown:      f.languagesKnown?.length > 0 ? f.languagesKnown : undefined,
          languagesKnownOther: f.languagesKnownOther || undefined,
          favMovies:           f.favMovies?.length > 0 ? f.favMovies : undefined,
          favMoviesOther:      f.favMoviesOther      || undefined,
          favTravel:           f.favTravel?.length > 0 ? f.favTravel : undefined,
          favTravelOther:      f.favTravelOther      || undefined,
          photos: uploadedPhotos.map((photo, index) => ({
            url:        photo.url,
            storageKey: photo.storageKey || undefined,
            caption:    photo.caption || photo.name || undefined,
            sortOrder:  index,
            isPrimary:  index === 0,
          })),
        });
        setPhotos((updatedProfile?.photos || []).filter((photo) => photo.url).map((photo) => ({
          id:         photo.id,
          url:        photo.url,
          storageKey: photo.storageKey || null,
          previewUrl: null,
          caption:    photo.caption || '',
          name:       photo.caption || `Photo ${photo.sortOrder + 1}`,
          size:       null,
        })));
      } else if (step === 3) {
        const step4Payload = {
          employmentStatus: f.employmentStatus || undefined,
          workType:         f.workType         || undefined,
          leaveDays:        f.leaveDays        || undefined,
          leaveDaysCustom:  f.leaveDaysCustom?.length > 0 ? f.leaveDaysCustom : undefined,
          occupation:       f.occupation       || undefined,
          annualIncome:     f.annualIncome     || undefined,
          annualIncomeCurrency: f.annualIncomeCurrency || undefined,
          studentCourse:    f.studentCourse    || undefined,
          expectedYear:     f.expectedYear     || undefined,
          notWorkingReason: f.notWorkingReason || undefined,
        };
        assignLocationPayload(step4Payload, 'work', f);
        const filledEdu = educations.filter((e) => e.level);
        step4Payload.educations = filledEdu.map((e, i) => ({ ...e, sortOrder: i }));
        if (f.employmentStatus === 'Employed') {
          const filledEmp = employments.filter((e) => e.designation || e.companyName);
          if (filledEmp.length > 0) step4Payload.employments = filledEmp.map((e, i) => ({ ...e, sortOrder: i }));
        }
        if (f.employmentStatus === 'Business Owner') {
          const filledBiz = businesses.filter((b) => b.businessName);
          if (filledBiz.length > 0) step4Payload.businesses = filledBiz.map((b, i) => ({ ...b, sortOrder: i }));
        }
        const filledSrc = incomeSources.filter((s) => s.source);
        if (filledSrc.length > 0) step4Payload.incomeSources = filledSrc.map((s, i) => ({ ...s, sortOrder: i }));
        await updateStep4(profileId, step4Payload);
      } else if (step === 4) {
        const makeRels = (items, category) => items.filter((r) => r.name).map((r, i) => ({ ...r, category, sortOrder: i }));
        const allRelatives = [
          ...makeRels(kakas, 'KAKA'), ...makeRels(mamas, 'MAMA'),
          ...makeRels(fuvas, 'FUVA'), ...makeRels(mavsas, 'MAVSA'),
          ...makeRels(customRelatives, 'CUSTOM'),
        ];
        await updateStep5(profileId, {
          familyType:              f.familyType              || undefined,
          fatherTitle:             f.fatherTitle             || undefined,
          fatherName:              f.fatherName              || undefined,
          fatherOccupation:        f.fatherOccupation        || undefined,
          fatherMobile:            f.fatherMobile            || undefined,
          fatherCity:              f.fatherCity              || undefined,
          fatherIsDeceased:        Boolean(f.fatherIsDeceased),
          motherTitle:             f.motherTitle             || undefined,
          motherName:              f.motherName              || undefined,
          motherOccupation:        f.motherOccupation        || undefined,
          motherMobile:            f.motherMobile            || undefined,
          motherCity:              f.motherCity              || undefined,
          motherIsDeceased:        Boolean(f.motherIsDeceased),
          paternalGrandTitle:      f.paternalGrandTitle      || undefined,
          paternalGrandName:       f.paternalGrandName       || undefined,
          paternalGrandOccupation: f.paternalGrandOccupation || undefined,
          paternalGrandMobile:     f.paternalGrandMobile     || undefined,
          paternalGrandCity:       f.paternalGrandCity       || undefined,
          paternalGrandIsDeceased: f.paternalGrandIsDeceased,
          maternalGrandTitle:      f.maternalGrandTitle      || undefined,
          maternalGrandName:       f.maternalGrandName       || undefined,
          maternalGrandOccupation: f.maternalGrandOccupation || undefined,
          maternalGrandMobile:     f.maternalGrandMobile     || undefined,
          maternalGrandCity:       f.maternalGrandCity       || undefined,
          maternalGrandIsDeceased: f.maternalGrandIsDeceased,
          siblings: siblings.filter((s) => s.name).map((s, i) => ({
            type: s.type === 'Sister' ? 'SISTER' : 'BROTHER',
            title: s.title || undefined, name: s.name,
            occupation: s.occupation || undefined, city: s.city || undefined,
            education: s.education || undefined, mobile: s.mobile || undefined,
            isDeceased: Boolean(s.isDeceased),
            isMarried: s.isMarried,
            spouseTitle: s.spouseTitle || undefined, spouseName: s.spouseName || undefined,
            spouseOccupation: s.spouseOccupation || undefined, spouseCity: s.spouseCity || undefined,
            spouseEducation: s.spouseEducation || undefined, spouseMobile: s.spouseMobile || undefined,
            spouseIsDeceased: Boolean(s.spouseIsDeceased),
            filTitle: s.filTitle || undefined, filName: s.filName || undefined,
            filOccupation: s.filOccupation || undefined, filCity: s.filCity || undefined,
            filMobile: s.filMobile || undefined, filIsDeceased: Boolean(s.filIsDeceased), sortOrder: i,
          })),
          relatives: allRelatives,
          addresses: addresses.filter((a) => a.city || a.line1).map((a, i) => ({ ...a, sortOrder: i })),
        });
      }
      setSavedStep(step);
      setTimeout(() => setSavedStep(null), 2500);
    } catch (err) {
      setSaveError(err?.response?.data?.message || 'Save failed. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const scrollToContact = () => {
    contactSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToVerification = () => {
    verificationSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const stepTitles = ['Tell Us About Yourself', 'Personal Details', 'Career & Education', 'Family Background'];
  const stepDescs  = ['Cultural identity, kundali, bio & partner preferences', 'Physical, lifestyle, hobbies & interests', 'Education, employment & income', 'Parents, grandparents, siblings & relatives'];
  const completionPct = estimateEditCompletion({ f, photos, hobbies, educations, siblings, contactInfo });
  const needsEmailVerify = Boolean(contactInfo.email) && !contactInfo.emailVerified;
  const needsPhoneVerify = Boolean(contactInfo.phone) && !contactInfo.phoneVerified;
  const aadhaarNeedsUpload = ['DOCUMENT_PENDING', 'REJECTED', 'ON_HOLD'].includes(verificationStatus);
  const aadhaarUnderReview = verificationStatus === 'PENDING_REVIEW';
  const aadhaarApproved = verificationStatus === 'APPROVED';
  const isVerifiedReady = (
    completionPct >= 100
    && contactInfo.emailVerified
    && contactInfo.phoneVerified
    && aadhaarApproved
  );

  /* ── Loading / error screens ── */
  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-[#F8F9FB] dark:bg-[#0f1117]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-4 border-[#6B1428] border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-[#6B7280] dark:text-[#8b8fa8]">Loading your profile...</p>
      </div>
    </div>
  );

  if (loadError) return (
    <div className="flex h-screen items-center justify-center bg-[#F8F9FB] dark:bg-[#0f1117] px-4">
      <div className="text-center">
        <p className="text-[#EF4444] font-semibold mb-2">{loadError}</p>
        <button type="button" onClick={() => window.location.reload()} className="text-sm text-[#6B1428] underline">Retry</button>
      </div>
    </div>
  );

  const saveBar = (
    <div className="flex items-center justify-between gap-3 w-full">
      <div className="min-w-0">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-2 text-sm font-medium text-[#6B7280] dark:text-[#8b8fa8] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>
        ) : (
          <span className="text-xs sm:text-sm text-[#9CA3AF] dark:text-[#8b8fa8] pl-1">Step {step} of 4</span>
        )}
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {saveError ? <p className="hidden sm:block text-xs text-[#EF4444] max-w-[140px] truncate">{saveError}</p> : null}
        {savedStep === step ? (
          <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-[#22C55E]"><Check className="w-3.5 h-3.5" /> Saved</span>
        ) : null}
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold text-white bg-[#6B1428] px-4 sm:px-5 rounded-xl hover:bg-[#5A1020] disabled:opacity-60 transition-colors"
        >
          {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? 'Saving…' : 'Save'}
        </button>
        {step < 4 ? (
          <button
            type="button"
            onClick={() => setStep((s) => s + 1)}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-2 text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] hover:underline transition-colors"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        ) : null}
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-[#F8F9FB] dark:bg-[#0f1117] overflow-hidden">
      <div className="hidden lg:flex h-full flex-shrink-0"><AppSidebar /></div>
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Header */}
        <header className="bg-white dark:bg-[#1c1f2e] border-b border-[#E5E7EB] dark:border-[#2d3148] px-4 sm:px-6 h-[57px] box-border flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={() => navigate(-1)} className="lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[#6B7280] dark:text-[#8b8fa8] hover:text-[#1A1A1A]"><ChevronLeft className="w-5 h-5" /></button>
            <h1 className="text-[#1A1A1A] dark:text-[#e8e9f3] font-semibold text-base sm:text-xl truncate">Edit Profile</h1>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button type="button" onClick={() => navigate('/profile/me/view')} className="min-h-[44px] inline-flex items-center gap-2 text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3] px-3 sm:px-4 rounded-xl border border-[#6B1428]/40 dark:border-[#E8D5A350] hover:bg-[#FDF8F3] dark:hover:bg-[#252840] transition-colors">View Profile</button>
            <NavbarUtils />
            <div className="hidden sm:flex items-center pl-3 border-l border-[#E5E7EB] dark:border-[#2d3148] relative" ref={profileMenuRef}>
              <button type="button" onClick={() => setProfileMenuOpen((v) => !v)} className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
                <HeaderUserAvatar initials={displayInitials} />
                <div className="text-left leading-tight">
                  <p className="text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">{displayName}</p>
                  <p className="text-xs text-[#7A5C20] dark:text-[#8b8fa8]">{formatUserRoleLabel(user?.role)}</p>
                </div>
              </button>
              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.97 }} transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-52 bg-white dark:bg-[#1c1f2e] border border-[#E5E7EB] dark:border-[#2d3148] rounded-2xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden z-40">
                    <div className="px-4 py-3 border-b border-[#E5E7EB] dark:border-[#2d3148]">
                      <p className="text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">{displayName}</p>
                      <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">{user?.email || ''}</p>
                    </div>
                    <div className="py-1">
                      <button type="button" onClick={() => { setProfileMenuOpen(false); navigate('/profile/me/view'); }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] dark:text-[#e8e9f3] hover:bg-[#F8F9FB] dark:hover:bg-[#252840] transition-colors"><User className="w-4 h-4 text-[#6B7280]" /> View Profile</button>
                      <button type="button" onClick={() => { setProfileMenuOpen(false); navigate('/settings'); }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] dark:text-[#e8e9f3] hover:bg-[#F8F9FB] dark:hover:bg-[#252840] transition-colors"><Settings className="w-4 h-4 text-[#6B7280]" /> Settings</button>
                    </div>
                    <div className="border-t border-[#E5E7EB] dark:border-[#2d3148] py-1">
                      <button type="button" onClick={() => { setProfileMenuOpen(false); setShowLogout(true); }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"><LogOut className="w-4 h-4" /> Log Out</button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto px-3 pt-4 sm:px-6 sm:pt-6 pb-36 lg:pb-8">
          <div className="flex gap-5 lg:gap-6 items-start">

            {/* Desktop step sidebar */}
            <div className="hidden lg:block w-56 flex-shrink-0 sticky top-0">
              <div className="bg-white dark:bg-[#1c1f2e] rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.06)] overflow-hidden border border-transparent dark:border-[#2d3148]">
                {STEPS.map((s) => (
                  <button key={s.id} type="button" onClick={() => setStep(s.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3.5 text-left border-b border-[#F3F4F6] dark:border-[#2d3148] last:border-0 transition-colors ${step === s.id ? 'bg-[#6B142812]' : 'hover:bg-[#F8F9FB] dark:hover:bg-[#252840]'}`}>
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${step === s.id ? 'bg-[#6B1428]' : 'bg-[#F3F4F6] dark:bg-[#252840]'}`}>
                      <s.icon className={`w-4 h-4 ${step === s.id ? 'text-white' : 'text-[#6B7280] dark:text-[#8b8fa8]'}`} />
                    </div>
                    <div className="text-left min-w-0">
                      <p className={`text-sm font-semibold ${step === s.id ? 'text-[#6B1428] dark:text-[#E8D5A3]' : 'text-[#374151] dark:text-[#c8cade]'}`}>{s.label}</p>
                      <p className="text-xs text-[#9CA3AF] dark:text-[#8b8fa8]">{s.desc}</p>
                    </div>
                    {savedStep === s.id && <Check className="w-4 h-4 text-[#22C55E] ml-auto flex-shrink-0" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Form column */}
            <div className="flex-1 min-w-0 space-y-4">
              {/* Completion / verify banner */}
              <div className="bg-white dark:bg-[#1c1f2e] rounded-2xl p-4 sm:p-5 shadow-[0_4px_24px_rgba(0,0,0,0.06)] border border-transparent dark:border-[#2d3148]">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <p className="text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">Profile strength</p>
                      <span className="text-sm font-bold text-[#6B1428] dark:text-[#E8D5A3]">{completionPct}%</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#F3F4F6] dark:bg-[#252840] overflow-hidden">
                      <div className="h-full rounded-full bg-[#6B1428] transition-all duration-500" style={{ width: `${completionPct}%` }} />
                    </div>
                    <p className="text-xs sm:text-sm text-[#7A5C20] dark:text-[#8b8fa8] mt-2">
                      Complete sections, verify contact details, and finish Aadhaar verification so families trust your profile.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 sm:justify-end">
                    {isVerifiedReady ? (
                      <span className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-full text-sm font-medium bg-[#DCFCE7] text-[#166534]">
                        <BadgeCheck className="w-4 h-4" /> Verified ready
                      </span>
                    ) : (
                      <>
                        {(needsEmailVerify || needsPhoneVerify) && (
                          <button
                            type="button"
                            onClick={scrollToContact}
                            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl text-sm font-semibold border border-[#F59E0B]/50 bg-[#FFFBEB] text-[#B45309] hover:bg-[#FEF3C7] transition-colors"
                          >
                            <ShieldAlert className="w-4 h-4" />
                            {needsEmailVerify && needsPhoneVerify ? 'Verify email & phone' : needsEmailVerify ? 'Verify email' : 'Verify phone'}
                          </button>
                        )}
                        {aadhaarNeedsUpload && (
                          <button
                            type="button"
                            onClick={scrollToVerification}
                            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl text-sm font-semibold border border-[#F59E0B]/50 bg-[#FFFBEB] text-[#B45309] hover:bg-[#FEF3C7] transition-colors"
                          >
                            <ShieldCheck className="w-4 h-4" />
                            {verificationStatus === 'REJECTED' ? 'Re-upload Aadhaar' : 'Upload Aadhaar'}
                          </button>
                        )}
                        {aadhaarUnderReview && (
                          <span className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-full text-sm font-medium bg-[#DBEAFE] text-[#1E40AF]">
                            <Clock3 className="w-4 h-4" /> Aadhaar under review
                          </span>
                        )}
                        {photos.length === 0 && (
                          <button
                            type="button"
                            onClick={() => setStep(2)}
                            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl text-sm font-semibold border border-[#6B1428]/30 text-[#6B1428] dark:text-[#E8D5A3] hover:bg-[#FDF8F3] dark:hover:bg-[#252840] transition-colors"
                          >
                            Add photos
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div ref={verificationSectionRef}>
                <ProfileVerificationCard
                  className="mb-0"
                  onStatusChange={(next) => setVerificationStatus(next?.verificationStatus || null)}
                />
              </div>

              <div ref={contactSectionRef}>
                <ContactUpdateCard
                  email={contactInfo.email}
                  phone={contactInfo.phone}
                  phoneCountryCode={contactInfo.phoneCountryCode}
                  emailVerified={contactInfo.emailVerified}
                  phoneVerified={contactInfo.phoneVerified}
                  onUpdated={(res) => {
                    const u = res?.user;
                    if (!u) return;
                    setContactInfo({
                      email: u.email || '',
                      phone: u.phone || '',
                      phoneCountryCode: u.phoneCountryCode || '91',
                      emailVerified: Boolean(u.emailVerified),
                      phoneVerified: Boolean(u.phoneVerified),
                    });
                    if (token) {
                      login(token, u, res.profileId || profileId || ctxProfileId || null);
                    }
                  }}
                />
              </div>

              {/* Mobile step tabs — larger for 18–60 usability */}
              <div className="flex lg:hidden gap-1.5 bg-white dark:bg-[#1c1f2e] rounded-2xl p-1.5 shadow-[0_4px_24px_rgba(0,0,0,0.06)] border border-transparent dark:border-[#2d3148]">
                {STEPS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStep(s.id)}
                    className={`flex-1 min-h-[52px] flex flex-col items-center justify-center gap-0.5 rounded-xl text-center transition-colors ${step === s.id ? 'bg-[#6B1428] text-white shadow-sm' : 'text-[#6B7280] dark:text-[#8b8fa8] hover:text-[#6B1428] hover:bg-[#FDF8F3] dark:hover:bg-[#252840]'}`}
                  >
                    <s.icon className="w-4 h-4" />
                    <span className="text-xs font-semibold leading-tight">{s.label}</span>
                    <span className={`text-[10px] ${step === s.id ? 'text-white/80' : 'text-[#9CA3AF]'}`}>{s.id}/4</span>
                  </button>
                ))}
              </div>

              <div className="bg-white dark:bg-[#1c1f2e] rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.06)] overflow-hidden border border-transparent dark:border-[#2d3148]">
                <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[#F3F4F6] dark:border-[#2d3148]">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#6B1428] dark:text-[#E8D5A3] mb-1">Step {step} of 4</p>
                  <h2 className="text-base sm:text-lg font-bold text-[#1A1A1A] dark:text-[#e8e9f3]">{stepTitles[step - 1]}</h2>
                  <p className="text-sm text-[#7A5C20] dark:text-[#8b8fa8] mt-0.5">{stepDescs[step - 1]}</p>
                </div>
                <div className="px-5 sm:px-6 py-5 sm:py-6">
                  {step === 1 && <Step1Form f={f} set={set} />}
                  {step === 2 && <Step2Form f={f} set={set} hobbies={hobbies} setHobbies={setHobbies} photos={photos} photoError={photoError} onPhotoAdd={handlePhotoAdd} onPhotoRemove={handlePhotoRemove} />}
                  {step === 3 && <Step3Form f={f} set={set} educations={educations} setEducations={setEducations} employments={employments} setEmployments={setEmployments} businesses={businesses} setBusinesses={setBusinesses} incomeSources={incomeSources} setIncomeSources={setIncomeSources} />}
                  {step === 4 && <Step4Form f={f} set={set} siblings={siblings} setSiblings={setSiblings} kakas={kakas} setKakas={setKakas} mamas={mamas} setMamas={setMamas} fuvas={fuvas} setFuvas={setFuvas} mavsas={mavsas} setMavsas={setMavsas} customRelatives={customRelatives} setCustomRelatives={setCustomRelatives} addresses={addresses} setAddresses={setAddresses} />}
                </div>
                {/* Desktop / tablet footer inside card */}
                <div className="hidden lg:flex px-6 py-4 border-t border-[#F3F4F6] dark:border-[#2d3148] bg-[#FAFBFC] dark:bg-[#181b27]">
                  {saveBar}
                </div>
              </div>
            </div>
          </div>
        </main>

        {/* Sticky save bar (mobile) — always visible above bottom nav */}
        <div className="lg:hidden fixed left-0 right-0 bottom-[64px] z-30 px-3 pb-2 pointer-events-none">
          <div className="pointer-events-auto max-w-3xl mx-auto rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] bg-white/95 dark:bg-[#1c1f2e]/95 backdrop-blur-md shadow-[0_-8px_32px_rgba(0,0,0,0.12)] px-3 py-2.5">
            {saveError ? <p className="text-xs text-[#EF4444] mb-1.5 px-1">{saveError}</p> : null}
            {saveBar}
          </div>
        </div>
      </div>

      <AppNavbar />

      {/* Logout modal */}
      <AnimatePresence>
        {showLogout && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.15 }}
              className="bg-white dark:bg-[#1c1f2e] rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm mx-4">
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 bg-[#FEF2F2] rounded-xl flex items-center justify-center"><LogOut className="w-5 h-5 text-[#EF4444]" /></div>
                <button onClick={() => setShowLogout(false)} className="text-[#9CA3AF] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3] transition-colors"><X className="w-5 h-5" /></button>
              </div>
              <h3 className="text-[#1A1A1A] dark:text-[#e8e9f3] font-semibold text-base mb-1">Log out of Wani Connect?</h3>
              <p className="text-sm text-[#6B7280] dark:text-[#8b8fa8] mb-5 leading-relaxed">You will be returned to the login screen. Your data and matches will be saved.</p>
              <div className="flex gap-3">
                <button onClick={() => setShowLogout(false)} className="flex-1 py-2.5 border border-[#E5E7EB] dark:border-[#2d3148] rounded-xl text-sm font-medium text-[#6B7280] dark:text-[#8b8fa8] hover:bg-[#F8F9FB] dark:hover:bg-[#252840] transition-colors">Stay</button>
                <button onClick={() => navigate('/')} className="flex-1 py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors">Log Out</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
