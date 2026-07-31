import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart, Users, Briefcase, Home, ChevronLeft, ChevronRight, Check,
  Settings, Save, LogOut, User, X, Plus, Trash2, GraduationCap, AlertTriangle,
  BadgeCheck, ShieldAlert, ShieldCheck, Clock3, Camera, ChevronDown, Eye,
} from 'lucide-react';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  MultiSelectWithOtherInput,
} from '../components/ui/select';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar } from '../common/navbar';
import { PROFILE_PWA_TAB_NAV_HEIGHT } from '../profile/profilePwaChrome';
import { useAuthContext } from '../../context/AuthContext';
import {
  getMyProfile, updateStep2, updateStep3, updateStep4, updateStep5,
  presignProfilePhoto, deleteProfilePhoto,
} from '../../services/profileService';
import {
  HEIGHTS,
  KuldeviOptions,
  PRESET_HOBBIES,
  GOTRA_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  COMMUNITY_OPTIONS,
  EDUCATION_LEVEL_OPTIONS,
  DEGREE_TYPE_OPTIONS,
  BASIC_EDUCATION_LEVEL_OPTIONS,
  SCHOOL_STREAM_OPTIONS,
  MAX_EDUCATIONS,
  degreesForLevel,
  isSchoolLevel,
  passingYearOptions,
  EMPLOYMENT_STATUS_OPTIONS,
  WORK_TYPE_OPTIONS,
  EMPLOYER_TYPE_OPTIONS,
  INCOME_SOURCE_OPTIONS,
} from '../../config/constants';
import { GrandparentBlock } from '../components/GrandparentBlock';
import { TitleSelect } from '../components/TitleSelect';
import { LocationSelect } from '../components/LocationSelect';
import { CityOnlyAutocomplete } from '../components/CityOnlyAutocomplete';
import { BirthPlaceAutocomplete } from '../components/BirthPlaceAutocomplete';
import { BirthTimeInput } from '../components/BirthTimeInput';
import { IncomeInput } from '../components/IncomeInput';
import { StoredPhoneInput } from '../components/PhoneInput';
import CompanyAutocomplete from '../components/CompanyAutocomplete';
import { DeceasedToggle, setDeceasedWithLateTitle } from '../components/DeceasedToggle';
import { assignLocationPayload, emptyLocationFields } from '../utils/locationData';
import {
  hasLocationCity,
  isRemoteWorkType,
  WorkLocationWithSameResidence,
} from '../components/RemoteWorkResidenceFields';
import { ContactUpdateCard } from './ContactUpdateCard';
import { ProfileVerificationCard } from '../components/ProfileVerificationCard';
import { getVerificationStatus } from '../../services/verificationService';
import {
  EMPTY_ADDRESS,
  EMPTY_BUSINESS,
  EMPTY_EDUCATION,
  EMPTY_EMPLOYMENT,
  EMPTY_INCOME_SOURCE as EMPTY_INCOME_SRC,
  EMPTY_RELATIVE,
  EMPTY_SIBLING,
  hydrateProfileCollections,
} from './profileFormMappers';
import { BiodataImportButton } from '../components/biodata-import/BiodataImportDialog';
import {
  getMissingSignupConfirmFields,
  MATCHING_FIELD_LABELS,
} from '../profile/matchingRequiredFields';
import { getPartnerPreferencesPayload } from '../auth/signup/signupFieldUtils';
import { getHomeDashboard } from '../../services/dashboardService';
import {
  buildWhatsLeftItems,
  estimateWhatsLeftMinutes,
  getSectionMissingLabels,
  partnerPreferencesDone,
  usePersistedTab,
  educationSummary,
  employmentSummary,
  incomeSourceSummary,
  parseEditProfileSearch,
} from './editProfileHelpers';
import {
  CollapsibleBioField,
  FieldImpact,
  HoroscopePreview,
  NextPillButton,
  PartnerPreferencesForm,
  PartnerPreferencesLandingCard,
  PillFormShell,
  QuickStatsRow,
  WhatsLeftCard,
  PHOTO_SLOT_LABELS,
} from './editProfileUi';


/* ─────────────────────────────────────────────────────────────────────────────
   Constants
───────────────────────────────────────────────────────────────────────────── */
const STEPS = [
  { id: 1, label: 'About You',            icon: Heart,     desc: 'Bio, community, interests & kundali' },
  { id: 2, label: 'Photos & Lifestyle',   icon: Camera,    desc: 'Photos, appearance & habits' },
  { id: 3, label: 'Career & Education',   icon: Briefcase, desc: 'Job, education & income' },
  { id: 4, label: 'Family',               icon: Home,      desc: 'Parents, siblings & relatives' },
];

const inputCls = 'w-full min-h-[54px] box-border py-3 px-4 rounded-2xl border border-[#E5E7EB] dark:border-border text-base text-foreground placeholder:text-[#9CA3AF] dark:placeholder:text-muted-foreground bg-[#F8F9FB] dark:bg-muted focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/10 transition-all';

const titleSelectDarkCls = 'dark:border-border dark:bg-muted dark:text-foreground dark:hover:border-[#E8D5A3] dark:focus-visible:border-[#E8D5A3] dark:focus-visible:ring-[#E8D5A3]/20 dark:data-[placeholder]:text-muted-foreground';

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
  return <label className="block text-[15px] font-semibold text-[#374151] dark:text-muted-foreground mb-2">{children}</label>;
}

function FieldHint({ children }) {
  return <p className="text-xs text-[#9CA3AF] dark:text-muted-foreground mt-1.5 leading-relaxed">{children}</p>;
}

function ButtonGroup({ options, value, onChange }) {
  const isFew = options.length <= 4;
  return (
    <div className={`grid gap-2 ${isFew ? 'grid-cols-2 sm:flex sm:flex-wrap' : 'flex flex-wrap'}`}>
      {options.map((opt) => (
        <button key={opt} type="button" onClick={() => onChange(value === opt ? '' : opt)}
          className={`min-h-[52px] px-4 py-3 rounded-2xl text-[15px] font-medium transition-all border flex items-center justify-center text-center leading-tight ${value === opt ? 'bg-[#6B1428] border-[#6B1428] text-white shadow-sm' : 'bg-white dark:bg-muted border-[#E5E7EB] dark:border-border text-[#4B5563] dark:text-muted-foreground hover:border-[#6B1428] hover:text-[#6B1428] dark:hover:border-[#E8D5A3] dark:hover:text-[#E8D5A3]'}`}>
          {opt}
        </button>
      ))}
    </div>
  );
}

function sectionCompletion({ f, photos, hobbies, educations, siblings, kakas = [], mamas = [], fuvas = [], mavsas = [], customRelatives = [] }) {
  // About You — 6 key fields
  const aboutFields = [
    Boolean(f.about),
    Boolean(f.maritalStatus),
    Boolean(f.community),
    Boolean(f.gotra),
    Array.isArray(hobbies) && hobbies.length > 0,
    Boolean(f.birthPlace || f.birthTime),
  ];
  const aboutFilled = aboutFields.filter(Boolean).length;
  const aboutTotal = aboutFields.length;
  const aboutDone = aboutFilled >= Math.ceil(aboutTotal * 0.75);

  // Photos & Lifestyle — 6 key fields
  const photoFields = [
    Array.isArray(photos) && photos.length > 0,
    Array.isArray(photos) && photos.length >= 2,
    Boolean(f.height),
    Boolean(f.complexion),
    Boolean(f.diet),
    Boolean(f.exercise),
  ];
  const photoFilled = photoFields.filter(Boolean).length;
  const photoTotal = photoFields.length;
  const photoDone = photoFilled >= 4;
  const personalDone = photoDone;

  // Career & Education — 4 key fields
  const careerFields = [
    Boolean(f.employmentStatus),
    Boolean(f.occupation) || Boolean(f.workCity),
    Array.isArray(educations) && educations.some((e) => e.level || e.degreeType),
    Boolean(f.annualIncome) || Boolean(f.incomeValue),
  ];
  const careerFilled = careerFields.filter(Boolean).length;
  const careerTotal = careerFields.length;
  const careerDone = careerFilled >= 2;

  // Family & Horoscope — 4 key fields
  const familyFields = [
    Boolean(f.familyType || f.fatherName),
    Boolean(f.motherName),
    Array.isArray(siblings) && siblings.length > 0,
    Boolean(f.paternalGrandName || f.maternalGrandName || kakas?.length || mamas?.length || fuvas?.length || mavsas?.length || customRelatives?.length),
  ];
  const familyFilled = familyFields.filter(Boolean).length;
  const familyTotal = familyFields.length;
  const familyDone = familyFilled >= 2;

  return {
    photoDone, aboutDone, personalDone, careerDone, familyDone,
    counts: {
      about: { filled: aboutFilled, total: aboutTotal },
      photo: { filled: photoFilled, total: photoTotal },
      career: { filled: careerFilled, total: careerTotal },
      family: { filled: familyFilled, total: familyTotal },
    },
  };
}

function estimateEditCompletion({ f, photos, hobbies, educations, siblings, kakas = [], mamas = [], fuvas = [], mavsas = [], customRelatives = [], contactInfo }) {
  const { photoDone, aboutDone, personalDone, careerDone, familyDone } =
    sectionCompletion({ f, photos, hobbies, educations, siblings, kakas, mamas, fuvas, mavsas, customRelatives });
  const done = [aboutDone, photoDone, personalDone, careerDone, familyDone].filter(Boolean).length;
  return Math.round((done / 5) * 100);
}

function Divider() { return <div className="h-px bg-[#F3F4F6] dark:bg-elevated" />; }

function SubPillRow({ tabs, activeId, onChange }) {
  return (
    <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1 -mx-0.5 px-0.5">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={`flex-shrink-0 min-h-[40px] px-3 rounded-xl border text-xs font-semibold transition-all ${
            activeId === tab.id
              ? 'bg-[#6B1428] border-[#6B1428] text-white'
              : tab.done
                ? 'bg-[#FDF1E8] border-[#E8C9A9] text-[#6B1428]'
                : 'bg-[#F8F9FB] dark:bg-muted border-[#E5E7EB] dark:border-border text-muted-foreground'
          }`}
        >
          {tab.done ? `✓ ${tab.label}` : tab.label}
        </button>
      ))}
    </div>
  );
}

function CollapsibleFormSection({ title, summary, defaultOpen = false, done = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`rounded-2xl border ${open ? 'border-[#6B1428]/30 dark:border-[#E8D5A3]/30' : 'border-[#E5E7EB] dark:border-border'} bg-[#FAFAFA] dark:bg-card overflow-hidden`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left min-h-[48px]"
        aria-expanded={open}
      >
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground">{title}</p>
          {!open && summary ? (
            <p className="text-xs text-[#9CA3AF] dark:text-muted-foreground truncate mt-0.5">{summary}</p>
          ) : null}
        </div>
        {done && !open ? <span className="text-[11px] text-[#166534] dark:text-[#86EFAC] font-semibold">Done</span> : null}
        <ChevronDown className={`w-4 h-4 text-[#9CA3AF] flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open ? <div className="px-4 pb-4 border-t border-[#F3F4F6] dark:border-border">{children}</div> : null}
    </div>
  );
}

function siblingCardSummary(sib, idx) {
  const name = sib.name?.trim();
  const bits = [sib.type || 'Sibling', name || `#${idx + 1}`];
  if (sib.city?.trim()) bits.push(sib.city.trim());
  if (sib.isMarried) bits.push('Married');
  return bits.join(' · ');
}

function relativeCardSummary(r) {
  const name = r.name?.trim();
  if (name) return name;
  if (r.occupation?.trim()) return r.occupation.trim();
  if (r.city?.trim()) return r.city.trim();
  return 'Tap to add details';
}

function addressCardSummary(addr, idx) {
  const label = addr.label?.trim();
  const city = addr.city?.trim();
  if (label && city) return `${label} · ${city}`;
  if (label) return label;
  if (city) return city;
  return `Address ${idx + 1}`;
}

function SectionHeader({ icon: Icon, title }) {
  return (
    <div className="flex items-center gap-2.5 mb-4">
      <div className="w-8 h-8 rounded-xl bg-[#6B142812] dark:bg-[#E8D5A325] flex items-center justify-center flex-shrink-0">
        <Icon className="w-4 h-4 text-[#6B1428] dark:text-[#E8D5A3]" />
      </div>
      <span className="text-base font-semibold text-[#4A0D1C] dark:text-foreground">{title}</span>
    </div>
  );
}

function FamilyParentBlock({ f, set, prefix, title }) {
  const isDeceased = Boolean(f[`${prefix}IsDeceased`]);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <SectionHeader icon={User} title={title} />
        <DeceasedToggle checked={isDeceased} onChange={(checked) => setDeceasedWithLateTitle(set, `${prefix}Title`, `${prefix}IsDeceased`, checked)} />
      </div>
      <div className="grid grid-cols-[100px_1fr] gap-3">
        <div><Label>Title</Label><TitleSelect value={f[`${prefix}Title`]} onChange={(v) => set(`${prefix}Title`, v)} disabled={isDeceased} className={titleSelectDarkCls} /></div>
        <div><Label>Full Name</Label><input type="text" value={f[`${prefix}Name`]} onChange={(e) => set(`${prefix}Name`, e.target.value)} placeholder="Full name" className={inputCls} /></div>
      </div>
      <div><Label>Occupation</Label><input type="text" value={f[`${prefix}Occupation`]} onChange={(e) => set(`${prefix}Occupation`, e.target.value)} placeholder="e.g. Business, Retired, Farming" className={inputCls} /></div>
      {!isDeceased && <StoredPhoneInput label="Mobile Number" value={f[`${prefix}Mobile`]} onChange={(v) => set(`${prefix}Mobile`, v)} placeholder="Phone number" />}
      <div><Label>City</Label><input type="text" value={f[`${prefix}City`]} onChange={(e) => set(`${prefix}City`, e.target.value)} placeholder="e.g. Pune" className={inputCls} /></div>
    </div>
  );
}

function FamilyRelativeSection({ label, items, setItem, addItem, removeItem, compact = false }) {
  const shortLabel = label.split(' ')[0];
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        {!compact ? <SectionHeader icon={User} title={label} /> : <p className="text-sm font-semibold text-[#4A0D1C] dark:text-foreground">{label}</p>}
        <button type="button" onClick={addItem} className="flex items-center gap-1.5 text-sm font-semibold text-[#6B1428] bg-[#FDF8F3] border border-[#F5E6D3] hover:bg-[#F5E6D3] px-3 py-2 rounded-xl transition-colors"><Plus className="w-4 h-4" /> Add</button>
      </div>
      {items.length === 0 ? (
        <button
          type="button"
          onClick={addItem}
          className="w-full rounded-2xl border-2 border-dashed border-[#E5E7EB] dark:border-border bg-[#F8F9FB] dark:bg-card py-4 flex flex-col items-center gap-1.5 text-[#9CA3AF] hover:border-[#6B1428] hover:text-[#6B1428] transition-colors"
        >
          <Plus className="w-5 h-5" />
          <span className="text-sm font-medium">Add {shortLabel}</span>
        </button>
      ) : (
        <div className="space-y-2">
          {items.map((r, idx) => (
            <CollapsibleFormSection
              key={idx}
              title={`${shortLabel} ${idx + 1}`}
              summary={relativeCardSummary(r)}
              defaultOpen={idx === items.length - 1}
              done={Boolean(r.name?.trim())}
            >
              <div className="pt-3 space-y-4">
                <div className="flex items-center justify-end gap-2 -mt-1 mb-1">
                  <DeceasedToggle compact checked={Boolean(r.isDeceased)} onChange={(checked) => setDeceasedWithLateTitle((field, value) => setItem(idx, field, value), 'title', 'isDeceased', checked)} />
                  <button type="button" onClick={() => removeItem(idx)} className="w-8 h-8 rounded-xl flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"><Trash2 className="w-4 h-4" /></button>
                </div>
                <div className="grid grid-cols-[100px_1fr] gap-3">
                  <div><Label>Title</Label><TitleSelect value={r.title} onChange={(v) => setItem(idx, 'title', v)} disabled={r.isDeceased} className={titleSelectDarkCls} /></div>
                  <div><Label>Full Name</Label><input type="text" value={r.name} onChange={(e) => setItem(idx, 'name', e.target.value)} placeholder="Full name" className={inputCls} /></div>
                </div>
                <div><Label>Occupation</Label><input type="text" value={r.occupation} onChange={(e) => setItem(idx, 'occupation', e.target.value)} placeholder="e.g. Retired, Farming, Business" className={inputCls} /></div>
                {!r.isDeceased && <StoredPhoneInput label="Mobile Number" value={r.mobile} onChange={(v) => setItem(idx, 'mobile', v)} placeholder="Phone number" />}
                <div><Label>City</Label><input type="text" value={r.city || ''} onChange={(e) => setItem(idx, 'city', e.target.value)} placeholder="e.g. Nashik" className={inputCls} /></div>
              </div>
            </CollapsibleFormSection>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Step 1 — About You
   Who you are: bio, cultural identity, interests
   (Kundali/birth details moved to Step 4 — Family & Horoscope)
───────────────────────────────────────────────────────────────────────────── */
function Step1Form({ f, set, hobbies, setHobbies, pendingTab, onConsumePendingTab }) {
  const MARITAL_OPTIONS = MARITAL_STATUS_OPTIONS;
  const [otherHobbyInput, setOtherHobbyInput] = useState('');
  const [showOtherHobby, setShowOtherHobby] = useState(false);
  const [showAllHobbies, setShowAllHobbies] = useState(false);
  const [bioExpanded, setBioExpanded] = useState(false);
  const [activeTab, setActiveTab] = usePersistedTab('wc-edit-step1-tab', 'basic');
  const toggleHobby = (h) => setHobbies((prev) => prev.includes(h) ? prev.filter((x) => x !== h) : [...prev, h]);

  useEffect(() => {
    if (pendingTab) {
      setActiveTab(pendingTab);
      onConsumePendingTab?.();
    }
  }, [pendingTab, onConsumePendingTab, setActiveTab]);

  const SUGGESTED_HOBBIES = PRESET_HOBBIES.slice(0, 8);
  const EXTRA_HOBBIES = PRESET_HOBBIES.slice(8);
  const visiblePreset = showAllHobbies ? PRESET_HOBBIES : SUGGESTED_HOBBIES;

  const aboutTabs = [
    {
      id: 'basic',
      label: 'Basic',
      done: Boolean(f.about) && Boolean(f.maritalStatus),
      hint: 'Bio and marital status',
    },
    {
      id: 'community',
      label: 'Community',
      done: Boolean(f.community) && Boolean(f.gotra),
      hint: 'Community, gotra, kuldevi',
    },
    {
      id: 'horoscope',
      label: 'Horoscope',
      done: Boolean(f.birthPlace) && Boolean(f.birthTime),
      hint: 'Birth details and kundali info',
    },
    {
      id: 'interests',
      label: 'Interests',
      done: hobbies.length > 0 || (Array.isArray(f.favCuisine) && f.favCuisine.length > 0),
      hint: 'Hobbies, music, cuisine, movies',
    },
  ];

  const nextTab = aboutTabs[aboutTabs.findIndex((tab) => tab.id === activeTab) + 1];

  return (
    <div className="space-y-4">
      <div className="space-y-4">
        <div className="sticky top-0 z-10 -mx-1 px-1 py-1 bg-[#F7F3EE]/95 dark:bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-[#F7F3EE]/85">
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {aboutTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-shrink-0 min-h-[44px] px-4 rounded-2xl border text-sm font-semibold transition-all ${
                  activeTab === tab.id
                    ? 'bg-[#6B1428] border-[#6B1428] text-white shadow-sm'
                    : tab.done
                      ? 'bg-[#FDF1E8] border-[#E8C9A9] text-[#6B1428]'
                      : 'bg-white dark:bg-muted border-[#E5E7EB] dark:border-border text-[#6B1428] dark:text-[#E8D5A3]'
                }`}
              >
                {tab.done ? `✓ ${tab.label}` : tab.label}
              </button>
            ))}
          </div>
        </div>

        <PillFormShell
          tabs={aboutTabs}
          activeTab={activeTab}
          footer={nextTab ? <NextPillButton label={nextTab.label} onClick={() => setActiveTab(nextTab.id)} /> : null}
        >
          {activeTab === 'basic' && (
            <div className="space-y-5">
              <CollapsibleBioField
                value={f.about}
                onChange={(e) => set('about', e.target.value)}
                expanded={bioExpanded}
                onToggleExpand={() => setBioExpanded((v) => !v)}
              />

              <div>
                <Label>Marital Status</Label>
                <Select value={f.maritalStatus} onValueChange={(v) => set('maritalStatus', v)}>
                  <SelectTrigger className="h-[54px] rounded-2xl text-base"><SelectValue placeholder="Select status" /></SelectTrigger>
                  <SelectContent>{MARITAL_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                </Select>
                <FieldImpact tone="match">Used for compatible match suggestions.</FieldImpact>
              </div>
            </div>
          )}

          {activeTab === 'community' && (
            <div className="space-y-5">
              <div>
                <Label>Community</Label>
                <Select value={f.community} onValueChange={(v) => set('community', v)}>
                  <SelectTrigger className="h-[54px] rounded-2xl text-base"><SelectValue placeholder="Select community" /></SelectTrigger>
                  <SelectContent>{COMMUNITY_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                </Select>
                <FieldHint>Your caste/community — used for matching compatibility.</FieldHint>
                <FieldImpact tone="match">Helps matching compatibility.</FieldImpact>
              </div>

              <div>
                <Label>Gotra</Label>
                <Select value={f.gotra} onValueChange={(v) => set('gotra', v)}>
                  <SelectTrigger className="h-[54px] rounded-2xl text-base"><SelectValue placeholder="Select Gotra" /></SelectTrigger>
                  <SelectContent>{GOTRA_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                </Select>
                {f.gotra === 'Other' && <input type="text" value={f.gotraOther} onChange={(e) => set('gotraOther', e.target.value)} placeholder="Enter your gotra" className={`${inputCls} mt-2`} />}
                <FieldHint>Your family gotra — important for traditional matching rules.</FieldHint>
              </div>

              <div>
                <Label>Kuldevi</Label>
                <Select value={f.kuldevi} onValueChange={(v) => set('kuldevi', v)}>
                  <SelectTrigger className="h-[54px] rounded-2xl text-base"><SelectValue placeholder="Select Kuldevi" /></SelectTrigger>
                  <SelectContent>
                    {KuldeviOptions.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
                {f.kuldevi === 'Other' && <input type="text" value={f.kuldeviOther} onChange={(e) => set('kuldeviOther', e.target.value)} placeholder="Enter your kuldevi" className={`${inputCls} mt-2`} />}
              </div>
            </div>
          )}

          {activeTab === 'horoscope' && (
            <div className="space-y-5">
              <HoroscopePreview f={f} />
              <div className="bg-[#FFF7ED] dark:bg-[#2a2218] rounded-2xl px-4 py-3 border border-[#FDBA74]/40">
                <p className="text-sm text-[#B45309] dark:text-[#FCD34D] leading-relaxed">
                  Rashi, Nakshatra and Manglik status are calculated automatically from your date of birth, birth place, and exact birth time.
                </p>
              </div>

              <div>
                <Label>Birth Name (as on Kundali)</Label>
                <input type="text" value={f.birthName} onChange={(e) => set('birthName', e.target.value)} placeholder="Name as written on your kundali" className={inputCls} />
                <FieldHint>This may differ from your everyday name. Check your kundali document if unsure.</FieldHint>
              </div>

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
                <FieldHint>The city or village where you were born. Start typing to search.</FieldHint>
              </div>

              <div>
                <Label>Birth Time</Label>
                <BirthTimeInput value={f.birthTime} onChange={(value) => set('birthTime', value)} />
                <FieldHint>Exact birth time helps calculate precise kundali. Even an approximate time is helpful.</FieldHint>
              </div>
            </div>
          )}

          {activeTab === 'interests' && (
            <div className="space-y-5">
              <div>
                <Label>Hobbies <span className="text-[#9CA3AF] font-normal">(tap to select)</span></Label>
                <FieldHint>Select all that apply — shown on your profile to matches.</FieldHint>
                <div className="flex flex-wrap gap-2 mt-3">
                  {visiblePreset.map((h) => (
                    <button key={h} type="button" onClick={() => toggleHobby(h)}
                      className={`min-h-[44px] px-4 py-2 rounded-2xl text-sm font-medium border transition-all ${hobbies.includes(h) ? 'bg-[#6B1428] border-[#6B1428] text-white' : 'bg-white dark:bg-muted border-[#E5E7EB] dark:border-border text-[#4B5563] dark:text-muted-foreground hover:border-[#6B1428] hover:text-[#6B1428]'}`}>
                      {h}
                    </button>
                  ))}
                  {!showAllHobbies && EXTRA_HOBBIES.length > 0 && (
                    <button type="button" onClick={() => setShowAllHobbies(true)}
                      className="min-h-[44px] px-4 py-2 rounded-2xl text-sm font-medium border border-dashed border-[#9CA3AF] text-[#6B7280] hover:border-[#6B1428] hover:text-[#6B1428] transition-all">
                      Show all →
                    </button>
                  )}
                  {hobbies.filter((h) => !PRESET_HOBBIES.includes(h)).map((h) => (
                    <span key={h} className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-2xl text-sm font-medium bg-[#6B1428] border border-[#6B1428] text-white">
                      {h}<button type="button" onClick={() => setHobbies((p) => p.filter((x) => x !== h))} className="hover:opacity-70 text-lg leading-none">×</button>
                    </span>
                  ))}
                  <button type="button" onClick={() => setShowOtherHobby((v) => !v)}
                    className={`min-h-[44px] px-4 py-2 rounded-2xl text-sm font-medium border transition-all ${showOtherHobby ? 'bg-[#6B1428] border-[#6B1428] text-white' : 'bg-white dark:bg-muted border-dashed border-[#9CA3AF] text-[#6B7280] hover:border-[#6B1428] hover:text-[#6B1428]'}`}>
                    + Add other
                  </button>
                </div>
                {showOtherHobby && (
                  <div className="flex gap-2 mt-3">
                    <input type="text" value={otherHobbyInput} onChange={(e) => setOtherHobbyInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter' && otherHobbyInput.trim()) { e.preventDefault(); const v = otherHobbyInput.trim(); setHobbies((p) => p.includes(v) ? p : [...p, v]); setOtherHobbyInput(''); }}}
                      placeholder="Type a hobby and press Add or Enter" className={`${inputCls} flex-1`} />
                    <button type="button" onClick={() => { const v = otherHobbyInput.trim(); if (v) { setHobbies((p) => p.includes(v) ? p : [...p, v]); setOtherHobbyInput(''); }}}
                      className="min-h-[54px] px-5 rounded-2xl text-sm font-semibold text-white bg-[#6B1428] hover:opacity-90 transition-opacity flex-shrink-0">Add</button>
                  </div>
                )}
              </div>

              <div><Label>Favourite Cuisine</Label><MultiSelectWithOtherInput values={Array.isArray(f.favCuisine) ? f.favCuisine : []} onValuesChange={(v) => { set('favCuisine', v); if (!v.includes('Other')) set('favCuisineOther', ''); }} options={['Maharashtrian','North Indian','South Indian','Kashmiri','Punjabi','Gujarati','Rajasthani','Mughlai','Chinese','Italian','Mexican','Continental','Japanese','Thai','Street Food','Seafood','Vegan','Desserts','Other']} placeholder="Select cuisines" otherValue="Other" otherInputValue={f.favCuisineOther} onOtherInputChange={(v) => set('favCuisineOther', v)} otherInputPlaceholder="Add other cuisine" /></div>
              <div><Label>Favourite Music Genre</Label><MultiSelectWithOtherInput values={Array.isArray(f.favMusic) ? f.favMusic : []} onValuesChange={(v) => { set('favMusic', v); if (!v.includes('Other')) set('favMusicOther', ''); }} options={['Classical','Sufi','Bollywood','Ghazal','Qawwali','Pop','Rock','Jazz','Hip-Hop','EDM','Indie','Folk','Bhajans / Devotional','Instrumental','Lo-fi','Retro','Other']} placeholder="Select music genres" otherValue="Other" otherInputValue={f.favMusicOther} onOtherInputChange={(v) => set('favMusicOther', v)} otherInputPlaceholder="Add other music genre" /></div>
              <div><Label>Favourite Sports / Activity</Label><MultiSelectWithOtherInput values={Array.isArray(f.favSports) ? f.favSports : []} onValuesChange={(v) => { set('favSports', v); if (!v.includes('Other')) set('favSportsOther', ''); }} options={['Cricket','Football','Badminton','Tennis','Table Tennis','Kabaddi','Volleyball','Basketball','Running','Gym / Fitness','Yoga','Trekking','Cycling','Swimming','Martial Arts','Chess','Other']} placeholder="Select sports" otherValue="Other" otherInputValue={f.favSportsOther} onOtherInputChange={(v) => set('favSportsOther', v)} otherInputPlaceholder="Add other sport" /></div>
              <div><Label>Favourite Movies / Series</Label><MultiSelectWithOtherInput values={Array.isArray(f.favMovies) ? f.favMovies : []} onValuesChange={(v) => { set('favMovies', v); if (!v.includes('Other')) set('favMoviesOther', ''); }} options={['Drama','Romance','Comedy','Action','Thriller','Sci-Fi','Mystery','Biography','Historical','Documentary','Anime','Regional Cinema','Bollywood','Hollywood','Web Series','Other']} placeholder="Select movie types" otherValue="Other" otherInputValue={f.favMoviesOther} onOtherInputChange={(v) => set('favMoviesOther', v)} otherInputPlaceholder="Add other preference" /></div>
              <div><Label>Favourite Travel Destinations</Label><MultiSelectWithOtherInput values={Array.isArray(f.favTravel) ? f.favTravel : []} onValuesChange={(v) => { set('favTravel', v); if (!v.includes('Other')) set('favTravelOther', ''); }} options={['Mountains','Beaches','Pilgrimage Sites','Nature / Wildlife','Adventure Destinations','Heritage Places','International Travel','Road Trips','Staycations','Hill Stations','Cultural Festivals','Other']} placeholder="Select travel preferences" otherValue="Other" otherInputValue={f.favTravelOther} onOtherInputChange={(v) => set('favTravelOther', v)} otherInputPlaceholder="Add other preference" /></div>
            </div>
          )}
        </PillFormShell>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Step 2 — Personal Details
───────────────────────────────────────────────────────────────────────────── */
function PhotoGrid({ photos, photoError, onPhotoAdd, onPhotoRemove, onSetMain }) {
  const mainPhoto = photos[0] || null;
  const extraPhotos = photos.slice(1);
  const remainingSlots = PHOTO_MAX - photos.length;

  return (
    <div>
      {/* Progress bar */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex gap-1.5 flex-1">
          {Array.from({ length: PHOTO_MAX }).map((_, i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${i < photos.length ? 'bg-[#6B1428]' : 'bg-[#E5E7EB] dark:bg-elevated'}`}
            />
          ))}
        </div>
        <span className="text-xs font-semibold text-muted-foreground flex-shrink-0 tabular-nums">
          {photos.length} / {PHOTO_MAX}
        </span>
      </div>

      {photos.length === 0 ? (
        /* ── Empty state: big prominent CTA ── */
        <label className="block w-full cursor-pointer">
          <input type="file" accept=".jpg,.jpeg,.png" multiple className="hidden"
            onChange={(e) => { onPhotoAdd(e.target.files); e.target.value = ''; }} />
          <div className="rounded-3xl border-2 border-dashed border-[#6B1428]/30 bg-[#FDF8F3] dark:bg-[#2a1f14] hover:border-[#6B1428] hover:bg-[#F5E6D3] dark:hover:bg-[#3a2a1a] active:scale-[0.99] transition-all flex flex-col items-center justify-center gap-4 py-12 px-6 text-center">
            <div className="w-20 h-20 rounded-3xl bg-[#6B142815] dark:bg-[#E8D5A325] flex items-center justify-center">
              <Camera className="w-10 h-10 text-[#6B1428] dark:text-[#E8D5A3]" />
            </div>
            <div>
              <p className="text-[17px] font-bold text-[#4A0D1C] dark:text-foreground">Add your photos</p>
              <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                Profiles with photos get <span className="font-semibold text-[#6B1428] dark:text-[#E8D5A3]">3× more interest.</span><br />
                Add up to {PHOTO_MAX} photos.
              </p>
            </div>
            <span className="min-h-[52px] flex items-center gap-2 px-6 bg-[#6B1428] text-white rounded-2xl text-[15px] font-semibold shadow-md">
              <Camera className="w-5 h-5" /> Choose Photos
            </span>
            <p className="text-xs text-[#9CA3AF]">JPG or PNG · Max 5MB each · Min 200×200px</p>
          </div>
        </label>
      ) : (
        /* ── Photo grid: big main + smaller extras ── */
        <div className="space-y-3">
          {/* Main photo — full width, tall */}
          <div className="relative rounded-3xl overflow-hidden border-2 border-[#6B1428] bg-[#F8F9FB] dark:bg-muted" style={{ aspectRatio: '4/5' }}>
            <img src={mainPhoto.url} alt={mainPhoto.caption || 'Main photo'} className="w-full h-full object-cover" />
            {/* Main badge */}
            <div className="absolute top-3 left-3 bg-[#6B1428] text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-md">
              ✦ {PHOTO_SLOT_LABELS[0]}
            </div>
            {/* Remove button */}
            <button type="button" onClick={() => onPhotoRemove(0)}
              className="absolute top-3 right-3 w-9 h-9 bg-black/50 text-white rounded-full flex items-center justify-center backdrop-blur-sm active:opacity-80">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Secondary photos row */}
          <div className="grid grid-cols-3 gap-2">
            {extraPhotos.map((photo, i) => {
              const realIdx = i + 1;
              const slotLabel = PHOTO_SLOT_LABELS[realIdx] || `Photo ${realIdx + 1}`;
              return (
                <div key={photo.id || `${photo.name || 'photo'}-${realIdx}`} className="relative rounded-2xl overflow-hidden border border-[#E5E7EB] dark:border-border bg-[#F8F9FB] dark:bg-muted group" style={{ aspectRatio: '1/1' }}>
                  <img src={photo.url} alt={photo.caption || slotLabel} className="w-full h-full object-cover" />
                  <div className="absolute top-1.5 left-1.5 bg-black/55 text-white text-[9px] font-bold px-2 py-0.5 rounded-full max-w-[90%] truncate">
                    {slotLabel}
                  </div>
                  {/* Set as main overlay */}
                  <button
                    type="button"
                    onClick={() => onSetMain(realIdx)}
                    className="absolute inset-0 bg-black/0 group-active:bg-black/30 flex items-end justify-center pb-2 transition-colors"
                    aria-label="Set as main photo"
                  >
                    <span className="text-[10px] font-bold text-white bg-black/50 px-2 py-0.5 rounded-full opacity-0 group-active:opacity-100 transition-opacity">
                      Set as main
                    </span>
                  </button>
                  {/* Remove button */}
                  <button type="button" onClick={(e) => { e.stopPropagation(); onPhotoRemove(realIdx); }}
                    className="absolute top-1.5 right-1.5 w-7 h-7 bg-black/50 text-white rounded-full flex items-center justify-center active:opacity-80">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}

            {/* Add more tile — only if slots remain */}
            {remainingSlots > 0 && (
              <label className="rounded-2xl border-2 border-dashed border-[#D1D5DB] dark:border-border hover:border-[#6B1428] hover:bg-[#FDF8F3] dark:hover:bg-muted active:bg-[#FDF8F3] transition-colors cursor-pointer flex flex-col items-center justify-center gap-1.5 px-1" style={{ aspectRatio: '1/1' }}>
                <input type="file" accept=".jpg,.jpeg,.png" multiple className="hidden"
                  onChange={(e) => { onPhotoAdd(e.target.files); e.target.value = ''; }} />
                <Plus className="w-6 h-6 text-[#9CA3AF]" />
                <span className="text-[9px] font-semibold text-[#9CA3AF] text-center leading-tight px-1">
                  {PHOTO_SLOT_LABELS[photos.length] || 'Add'}
                </span>
              </label>
            )}
          </div>

          {/* Hint: tap secondary to set as main */}
          {extraPhotos.length > 0 && (
            <p className="text-xs text-[#9CA3AF] dark:text-muted-foreground text-center">
              Tap a smaller photo to set it as your main photo
            </p>
          )}
        </div>
      )}

      {/* Add more button when photos exist but slots remain */}
      {photos.length > 0 && remainingSlots > 0 && (
        <label className="mt-3 flex items-center justify-center gap-2 w-full min-h-[48px] rounded-2xl border border-dashed border-[#6B1428]/40 text-[#6B1428] dark:text-[#E8D5A3] text-sm font-semibold hover:bg-[#FDF8F3] dark:hover:bg-muted transition-colors cursor-pointer">
          <input type="file" accept=".jpg,.jpeg,.png" multiple className="hidden"
            onChange={(e) => { onPhotoAdd(e.target.files); e.target.value = ''; }} />
          <Plus className="w-4 h-4" /> Add more photos ({remainingSlots} left)
        </label>
      )}

      {photoError && (
        <p className="mt-3 text-sm text-[#EF4444] flex items-center gap-1.5">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {photoError}
        </p>
      )}
    </div>
  );
}

function Step2Form({ f, set, photos, setPhotos, photoError, onPhotoAdd, onPhotoRemove, pendingTab, onConsumePendingTab }) {
  const [activeTab, setActiveTab] = usePersistedTab('wc-edit-step2-tab', 'photos');
  useEffect(() => {
    if (pendingTab) {
      setActiveTab(pendingTab);
      onConsumePendingTab?.();
    }
  }, [pendingTab, onConsumePendingTab, setActiveTab]);
  const handleSetMain = (idx) => {
    setPhotos((prev) => {
      const next = [...prev];
      const [selected] = next.splice(idx, 1);
      return [selected, ...next];
    });
  };

  const sectionTabs = [
    {
      id: 'photos',
      label: 'Photos',
      done: photos.length > 0,
      hint: 'Main photo and gallery',
    },
    {
      id: 'physical',
      label: 'Physical',
      done: Boolean(f.complexion) && Boolean(f.height),
      hint: 'Height, complexion, blood group',
    },
    {
      id: 'lifestyle',
      label: 'Lifestyle',
      done: Boolean(f.diet) && Boolean(f.exercise),
      hint: 'Diet, exercise, smoking, drinking',
    },
  ];

  const nextTab = sectionTabs[sectionTabs.findIndex((tab) => tab.id === activeTab) + 1];

  return (
    <div className="space-y-4">
      <div className="space-y-4">
        <div className="sticky top-0 z-10 -mx-1 px-1 py-1 bg-[#F7F3EE]/95 dark:bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-[#F7F3EE]/85">
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {sectionTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-shrink-0 min-h-[44px] px-4 rounded-2xl border text-sm font-semibold transition-all ${
                  activeTab === tab.id
                    ? 'bg-[#6B1428] border-[#6B1428] text-white shadow-sm'
                    : tab.done
                      ? 'bg-[#FDF1E8] border-[#E8C9A9] text-[#6B1428]'
                      : 'bg-white dark:bg-muted border-[#E5E7EB] dark:border-border text-[#6B1428] dark:text-[#E8D5A3]'
                }`}
              >
                {tab.done ? `✓ ${tab.label}` : tab.label}
              </button>
            ))}
          </div>
        </div>

        <PillFormShell
          tabs={sectionTabs}
          activeTab={activeTab}
          footer={nextTab ? <NextPillButton label={nextTab.label} onClick={() => setActiveTab(nextTab.id)} /> : null}
        >

          {activeTab === 'photos' && (
            <PhotoGrid
              photos={photos}
              photoError={photoError}
              onPhotoAdd={onPhotoAdd}
              onPhotoRemove={onPhotoRemove}
              onSetMain={handleSetMain}
            />
          )}

          {activeTab === 'physical' && (
            <div className="space-y-5">
              <div>
                <Label>Complexion</Label>
                <ButtonGroup options={['Very Fair','Fair','Wheatish','Olive','Dusky']} value={f.complexion} onChange={(v) => set('complexion', v)} />
              </div>

              <div>
                <Label>Height</Label>
                <Select value={f.height} onValueChange={(v) => set('height', v)}>
                  <SelectTrigger className="h-[54px] rounded-2xl text-base"><SelectValue placeholder="Select your height" /></SelectTrigger>
                  <SelectContent>{HEIGHTS.map((h) => <SelectItem key={h} value={h}>{h}</SelectItem>)}</SelectContent>
                </Select>
              </div>

              <div>
                <Label>Blood Group</Label>
                <ButtonGroup options={['A+','A-','B+','B-','AB+','AB-','O+','O-']} value={f.bloodGroup} onChange={(v) => set('bloodGroup', v)} />
                <FieldHint>Optional — some families consider this for matching.</FieldHint>
              </div>

              <div>
                <Label>Any Disability</Label>
                <ButtonGroup options={['None','Hearing','Vision','Physical','Other']} value={f.disability} onChange={(v) => { set('disability', v); if (v !== 'Other') set('disabilityOther', ''); }} />
                {f.disability === 'Other' && <input type="text" value={f.disabilityOther || ''} onChange={(e) => set('disabilityOther', e.target.value)} placeholder="Please specify" className={`${inputCls} mt-2`} />}
                <FieldHint>This information is private and shared only with matched profiles you accept.</FieldHint>
              </div>
            </div>
          )}

          {activeTab === 'lifestyle' && (
            <div className="space-y-5">
              <div>
                <Label>Diet</Label>
                <ButtonGroup options={['Vegetarian','Non-Veg','Eggetarian']} value={f.diet} onChange={(v) => set('diet', v)} />
              </div>

              <div>
                <Label>Exercise / Fitness</Label>
                <ButtonGroup options={['Never','Sometimes','Regularly']} value={f.exercise} onChange={(v) => set('exercise', v)} />
              </div>

              <div>
                <Label>Smoking</Label>
                <ButtonGroup options={['Non-Smoker','Occasionally','Regular Smoker']} value={f.smoking} onChange={(v) => set('smoking', v)} />
              </div>

              <div>
                <Label>Drinking</Label>
                <ButtonGroup options={['Non-Drinker','Occasionally','Regular Drinker']} value={f.drinking} onChange={(v) => set('drinking', v)} />
              </div>
            </div>
          )}
        </PillFormShell>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Step 3 — Career & Education
───────────────────────────────────────────────────────────────────────────── */
function Step3Form({ f, set, educations, setEducations, employments, setEmployments, businesses, setBusinesses, incomeSources, setIncomeSources, pendingTab, onConsumePendingTab }) {
  const [activeTab, setActiveTab] = usePersistedTab('wc-edit-step3-tab', 'education');
  useEffect(() => {
    if (pendingTab) {
      setActiveTab(pendingTab);
      onConsumePendingTab?.();
    }
  }, [pendingTab, onConsumePendingTab, setActiveTab]);
  const setEdu = (i, k, v) => setEducations((p)  => p.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const setEmp = (i, k, v) => setEmployments((p) => p.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const setBiz = (i, k, v) => setBusinesses((p)  => p.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const setSrc = (i, k, v) => setIncomeSources((p) => p.map((x, j) => j === i ? { ...x, [k]: v } : x));

  const sectionTabs = [
    {
      id: 'education',
      label: 'Education',
      done: educations.some((e) => e.level || e.degreeType || e.collegeName),
      hint: 'Qualifications, college, location',
    },
    {
      id: 'work',
      label: 'Work',
      done: Boolean(f.employmentStatus),
      hint: 'Job, business, student or current status',
    },
    {
      id: 'income',
      label: 'Income',
      done: Boolean(f.annualIncome) || incomeSources.some((src) => src.source || src.amount),
      hint: 'Annual income and additional sources',
    },
  ];

  return (
    <div className="space-y-7">
      <div className="space-y-4">
        <div className="sticky top-0 z-10 -mx-1 px-1 py-1 bg-[#F7F3EE]/95 dark:bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-[#F7F3EE]/85">
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {sectionTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-shrink-0 min-h-[44px] px-4 rounded-2xl border text-sm font-semibold transition-all ${
                  activeTab === tab.id
                    ? 'bg-[#6B1428] border-[#6B1428] text-white shadow-sm'
                    : tab.done
                      ? 'bg-[#FDF1E8] border-[#E8C9A9] text-[#6B1428]'
                      : 'bg-white dark:bg-muted border-[#E5E7EB] dark:border-border text-[#6B1428] dark:text-[#E8D5A3]'
                }`}
              >
                {tab.done ? `✓ ${tab.label}` : tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-[28px] border border-[#E8DDD4] dark:border-border bg-card px-4 py-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] dark:shadow-none">
          <div className="mb-5">
            <p className="text-[17px] font-bold text-foreground">
              {sectionTabs.find((tab) => tab.id === activeTab)?.label}
            </p>
            <p className="text-xs text-[#9CA3AF] dark:text-muted-foreground mt-1">
              {sectionTabs.find((tab) => tab.id === activeTab)?.hint}
            </p>
          </div>

      {activeTab === 'education' && (
      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-semibold text-[#4A0D1C] dark:text-foreground">Education history</p>
          <button
            type="button"
            disabled={educations.length >= MAX_EDUCATIONS}
            onClick={() => setEducations((p) => (p.length >= MAX_EDUCATIONS ? p : [...p, { ...EMPTY_EDUCATION }]))}
            className="flex items-center gap-1.5 text-sm font-semibold text-[#6B1428] bg-[#FDF8F3] border border-[#F5E6D3] hover:bg-[#F5E6D3] px-3 py-2 rounded-xl transition-colors disabled:opacity-40 disabled:pointer-events-none"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>
        <div className="space-y-2">
          {educations.map((edu, idx) => {
            const school = isSchoolLevel(edu.level);
            const degreeOpts = degreesForLevel(edu.level);
            const degreeValues = degreeOpts.length
              ? degreeOpts.map((d) => d.value)
              : DEGREE_TYPE_OPTIONS;
            return (
            <CollapsibleFormSection
              key={idx}
              title={`Education ${idx + 1}`}
              summary={educationSummary(edu)}
              defaultOpen={idx === educations.length - 1}
              done={Boolean(edu.level || edu.collegeName)}
            >
              <div className="pt-3 space-y-4">
              {educations.length > 1 && (
                <div className="flex justify-end -mt-1 mb-1">
                  <button type="button" onClick={() => setEducations((p) => p.filter((_, j) => j !== idx))} className="w-8 h-8 rounded-xl flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"><Trash2 className="w-4 h-4" /></button>
                </div>
              )}
              <div className="space-y-4">
                <div>
                  <Label>Qualification Level</Label>
                  <Select value={edu.level} onValueChange={(v) => {
                    setEducations((p) => p.map((x, j) => (j === idx ? {
                      ...x,
                      level: v,
                      degreeType: '',
                      degreeTypeOther: '',
                      fieldOfStudy: isSchoolLevel(v) ? '' : x.fieldOfStudy,
                    } : x)));
                  }}>
                    <SelectTrigger className="h-[54px] rounded-2xl text-base"><SelectValue placeholder="Select level" /></SelectTrigger>
                    <SelectContent>{EDUCATION_LEVEL_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                {edu.level && school && (
                  <div>
                    <Label>Stream</Label>
                    <Select value={edu.fieldOfStudy} onValueChange={(v) => setEdu(idx, 'fieldOfStudy', v)}>
                      <SelectTrigger className="h-[54px] rounded-2xl text-base"><SelectValue placeholder="Science / Commerce / Arts" /></SelectTrigger>
                      <SelectContent>{SCHOOL_STREAM_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                )}
                {edu.level && !BASIC_EDUCATION_LEVEL_OPTIONS.includes(edu.level) && (
                  <div className="space-y-4">
                    <div>
                      <Label>Degree Name</Label>
                      <Select value={edu.degreeType} onValueChange={(v) => setEdu(idx, 'degreeType', v)}>
                        <SelectTrigger className="h-[54px] rounded-2xl text-base"><SelectValue placeholder="e.g. B.E./B.Tech" /></SelectTrigger>
                        <SelectContent>{degreeValues.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                      </Select>
                      {edu.degreeType === 'Other' && <input type="text" value={edu.degreeTypeOther} onChange={(e) => setEdu(idx, 'degreeTypeOther', e.target.value)} placeholder="Enter degree name" className={`${inputCls} mt-2`} />}
                    </div>
                    <div><Label>Field / Specialisation</Label><input type="text" value={edu.fieldOfStudy} onChange={(e) => setEdu(idx, 'fieldOfStudy', e.target.value)} placeholder="e.g. Computer Science" className={inputCls} /></div>
                  </div>
                )}
                <div><Label>{school ? 'School name' : 'College / Institute'}</Label><input type="text" value={edu.collegeName} onChange={(e) => setEdu(idx, 'collegeName', e.target.value)} placeholder={school ? 'e.g. Fergusson College' : 'e.g. COEP'} className={inputCls} /></div>
                {!school ? (
                  <div><Label>University / Board</Label><input type="text" value={edu.universityName} onChange={(e) => setEdu(idx, 'universityName', e.target.value)} placeholder="e.g. Pune University" className={inputCls} /></div>
                ) : null}
                {!school ? (
                  <div>
                    <Label>College Location</Label>
                    <LocationSelect prefix="college" values={edu} onChange={(field, value) => setEdu(idx, field, value)} />
                  </div>
                ) : null}
                <div>
                  <Label>Passing year</Label>
                  <Select value={edu.passingYear || ''} onValueChange={(v) => setEdu(idx, 'passingYear', v)}>
                    <SelectTrigger className="h-[54px] rounded-2xl text-base"><SelectValue placeholder="Select year" /></SelectTrigger>
                    <SelectContent>{passingYearOptions().map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                {!school ? (
                  <div><Label>Percentage / CGPA</Label><input type="text" value={edu.cgpa} onChange={(e) => setEdu(idx, 'cgpa', e.target.value)} placeholder="e.g. 8.4 CGPA" className={inputCls} /></div>
                ) : null}
              </div>
              </div>
            </CollapsibleFormSection>
            );
          })}
        </div>
      </div>
      )}
      {activeTab === 'work' && (
      <div>
        <SectionHeader icon={Briefcase} title="Employment" />
        <div className="mb-6">
          <Label>Employment Status</Label>
          <ButtonGroup options={[...EMPLOYMENT_STATUS_OPTIONS]} value={f.employmentStatus} onChange={(v) => set('employmentStatus', v)} />
          <FieldHint>Choose the option that best describes your current situation.</FieldHint>
        </div>
        {(f.employmentStatus === 'Employed' || f.employmentStatus === 'Business Owner' || f.employmentStatus === 'Self-Employed') && (
          <div className="space-y-5 mb-6">
            <div><Label>Work Type</Label><ButtonGroup options={[...WORK_TYPE_OPTIONS]} value={f.workType} onChange={(v) => set('workType', v)} /></div>
            <div>
              <Label>Weekly Off Days</Label>
              <div className="flex flex-wrap gap-2 mt-1">
                {['Rotating / Variable','No Fixed Off'].map((opt) => (
                  <button key={opt} type="button" onClick={() => { set('leaveDays', f.leaveDays === opt ? '' : opt); set('leaveDaysCustom', []); }} className={`px-3.5 py-2 rounded-xl text-sm font-medium border transition-all ${f.leaveDays === opt ? 'bg-[#6B1428] border-[#6B1428] text-white' : 'bg-white dark:bg-muted border-[#E5E7EB] dark:border-border text-[#6B7280] hover:border-[#6B1428] hover:text-[#6B1428]'}`}>{opt}</button>
                ))}
                <button type="button" onClick={() => { set('leaveDays', f.leaveDays === 'Custom' ? '' : 'Custom'); if (f.leaveDays === 'Custom') set('leaveDaysCustom', []); }} className={`px-3.5 py-2 rounded-xl text-sm font-medium border transition-all ${f.leaveDays === 'Custom' ? 'bg-[#6B1428] border-[#6B1428] text-white' : 'bg-white dark:bg-muted border-dashed border-[#9CA3AF] text-[#6B7280] hover:border-[#6B1428] hover:text-[#6B1428]'}`}>Choose Specific Days</button>
              </div>
              {f.leaveDays === 'Custom' && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map((day) => (
                    <button key={day} type="button" onClick={() => { const days = Array.isArray(f.leaveDaysCustom) ? f.leaveDaysCustom : []; set('leaveDaysCustom', days.includes(day) ? days.filter((d) => d !== day) : [...days, day]); }} className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${(Array.isArray(f.leaveDaysCustom) ? f.leaveDaysCustom : []).includes(day) ? 'bg-[#6B1428] border-[#6B1428] text-white' : 'bg-white dark:bg-muted border-[#E5E7EB] dark:border-border text-[#6B7280] hover:border-[#6B1428] hover:text-[#6B1428]'}`}>{day}</button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        {f.employmentStatus === 'Student' && (
          <div className="space-y-4 mb-6">
            <div><Label>Course / Programme</Label><input type="text" value={f.studentCourse} onChange={(e) => set('studentCourse', e.target.value)} placeholder="e.g. MBA at IIM Ahmedabad" className={inputCls} /></div>
            <div><Label>Expected Completion Year</Label><input type="text" value={f.expectedYear} onChange={(e) => set('expectedYear', e.target.value)} placeholder="e.g. 2026" className={inputCls} /></div>
            <div>
              <Label>Current residence</Label>
              <LocationSelect prefix="current" values={f} onChange={(field, value) => set(field, value)} placeholder="Where you live / study from" />
            </div>
          </div>
        )}
        {f.employmentStatus === 'Not Working' && (
          <div className="mb-5 space-y-4">
            <div><Label>Reason / Note</Label><input type="text" value={f.notWorkingReason} onChange={(e) => set('notWorkingReason', e.target.value)} placeholder="e.g. Sabbatical, Health reasons" className={inputCls} /></div>
            <div>
              <Label>Current residence</Label>
              <LocationSelect prefix="current" values={f} onChange={(field, value) => set(field, value)} placeholder="Where you live" />
            </div>
          </div>
        )}
        {f.employmentStatus === 'Employed' && (
          <div className="space-y-2">
            {employments.map((emp, idx) => (
              <CollapsibleFormSection
                key={idx}
                title={emp.isCurrent !== false ? 'Current job' : `Previous job ${idx}`}
                summary={employmentSummary(emp)}
                defaultOpen={idx === 0}
                done={Boolean(emp.designation || emp.companyName)}
              >
              <div className="pt-3 space-y-4">
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${emp.isCurrent ? 'bg-[#DCFCE7] text-[#16A34A]' : 'bg-[#F3F4F6] dark:bg-muted text-[#9CA3AF]'}`}>{emp.isCurrent !== false ? 'Current' : 'Previous'}</span>
                  {employments.length > 1 && <button type="button" onClick={() => setEmployments((p) => p.filter((_, j) => j !== idx))} className="w-8 h-8 rounded-xl flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"><Trash2 className="w-4 h-4" /></button>}
                </div>
                <div className="space-y-4">
                  <div><Label>Designation</Label><input type="text" value={emp.designation} onChange={(e) => setEmp(idx, 'designation', e.target.value)} placeholder="e.g. Software Engineer" className={inputCls} /></div>
                  <div><Label>Employer Type</Label><Select value={emp.employerType} onValueChange={(v) => {
                    setEmployments((p) => p.map((x, j) => {
                      if (j !== idx) return x;
                      const next = { ...x, employerType: v };
                      if (v !== 'Private Sector' && v !== 'MNC') {
                        next.companyDomain = '';
                        next.companyLogoUrl = '';
                      }
                      return next;
                    }));
                  }}><SelectTrigger className="h-[54px] rounded-2xl text-base"><SelectValue placeholder="Select type" /></SelectTrigger><SelectContent>{EMPLOYER_TYPE_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select></div>
                  <div>
                    <Label>Company Name</Label>
                    {emp.employerType === 'Private Sector' || emp.employerType === 'MNC' ? (
                      <CompanyAutocomplete
                        value={emp.companyName || ''}
                        domain={emp.companyDomain || ''}
                        logoUrl={emp.companyLogoUrl || ''}
                        placeholder="Type to search your company"
                        onChange={(name, meta) => {
                          setEmployments((p) => p.map((x, j) => (j === idx ? {
                            ...x,
                            companyName: name,
                            companyDomain: meta?.domain || '',
                            companyLogoUrl: meta?.logoUrl || '',
                          } : x)));
                        }}
                      />
                    ) : (
                      <input type="text" value={emp.companyName} onChange={(e) => setEmp(idx, 'companyName', e.target.value)} placeholder="e.g. Amazon" className={inputCls} />
                    )}
                  </div>
                  <div><Label>Company Address</Label><input type="text" value={emp.companyAddress} onChange={(e) => setEmp(idx, 'companyAddress', e.target.value)} placeholder="e.g. Electronic City" className={inputCls} /></div>
                  <IncomeInput label="Annual Income" amount={emp.annualIncome} currency={emp.annualIncomeCurrency || 'INR'} onAmountChange={(v) => setEmp(idx, 'annualIncome', v)} onCurrencyChange={(v) => setEmp(idx, 'annualIncomeCurrency', v)} />
                  <div className="col-span-2">
                    {emp.isCurrent !== false ? (
                      <WorkLocationWithSameResidence
                        workType={f.workType}
                        workSource={emp}
                        workPrefix="work"
                        currentSource={f}
                        onWorkChange={(field, value) => setEmp(idx, field, value)}
                        onCurrentChange={(field, value) => set(field, value)}
                      />
                    ) : (
                      <>
                        <Label>Work Location</Label>
                        <LocationSelect prefix="work" values={emp} onChange={(field, value) => setEmp(idx, field, value)} />
                      </>
                    )}
                  </div>
                </div>
              </div>
              </CollapsibleFormSection>
            ))}
            <button type="button" onClick={() => setEmployments((p) => [...p, { ...EMPTY_EMPLOYMENT, isCurrent: false }])} className="w-full flex items-center justify-center gap-2 text-sm font-semibold text-[#6B1428] bg-[#FDF8F3] border border-dashed border-[#E8D5A3] hover:bg-[#F5E6D3] min-h-[52px] rounded-2xl transition-colors"><Plus className="w-4 h-4" /> Add Previous Organisation</button>
          </div>
        )}
        {f.employmentStatus === 'Business Owner' && (
          <div className="space-y-3">
            {businesses.map((biz, idx) => (
              <div key={idx} className="relative border border-[#E5E7EB] dark:border-border rounded-2xl p-4 bg-[#FAFAFA] dark:bg-card">
                <div className="flex items-center justify-between mb-4">
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${biz.isCurrent ? 'bg-[#DCFCE7] text-[#16A34A]' : 'bg-[#F3F4F6] dark:bg-muted text-[#9CA3AF]'}`}>{biz.isCurrent ? 'Current' : `Previous ${idx}`}</span>
                  {businesses.length > 1 && <button type="button" onClick={() => setBusinesses((p) => p.filter((_, j) => j !== idx))} className="w-8 h-8 rounded-xl flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"><Trash2 className="w-4 h-4" /></button>}
                </div>
                <div className="space-y-4">
                  <div><Label>Business Name</Label><input type="text" value={biz.businessName} onChange={(e) => setBiz(idx, 'businessName', e.target.value)} placeholder="e.g. Pooja Enterprises" className={inputCls} /></div>
                  <div><Label>Business Address</Label><input type="text" value={biz.businessAddress} onChange={(e) => setBiz(idx, 'businessAddress', e.target.value)} placeholder="e.g. Cuff Parade, Mumbai" className={inputCls} /></div>
                  <div>
                    <Label>Business Type</Label>
                    <Select value={biz.businessType} onValueChange={(v) => {
                      setBiz(idx, 'businessType', v);
                      if (v !== 'Other') setBiz(idx, 'businessTypeOther', '');
                    }}>
                      <SelectTrigger className="h-[54px] rounded-2xl text-base"><SelectValue placeholder="Select type" /></SelectTrigger>
                      <SelectContent>{['Trading / Retail','Manufacturing','Services','Technology / IT','Food & Restaurant','Real Estate','Healthcare','Education','Transport / Logistics','Other'].map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                    </Select>
                    {biz.businessType === 'Other' && (
                      <input type="text" value={biz.businessTypeOther || ''} onChange={(event) => setBiz(idx, 'businessTypeOther', event.target.value)} placeholder="Please specify business type" className={`${inputCls} mt-2`} />
                    )}
                  </div>
                  <div><Label>Nature of Business</Label><input type="text" value={biz.businessNature} onChange={(e) => setBiz(idx, 'businessNature', e.target.value)} placeholder="Brief description" className={inputCls} /></div>
                  <IncomeInput label="Annual Turnover" amount={biz.annualTurnover} currency={biz.annualTurnoverCurrency || 'INR'} onAmountChange={(v) => setBiz(idx, 'annualTurnover', v)} onCurrencyChange={(v) => setBiz(idx, 'annualTurnoverCurrency', v)} placeholder="e.g. 2000000" />
                  <div><Label>No. of Employees</Label><input type="text" inputMode="numeric" value={biz.employeeCount} onChange={(e) => setBiz(idx, 'employeeCount', e.target.value)} placeholder="e.g. 15" className={inputCls} /></div>
                </div>
              </div>
            ))}
            <button type="button" onClick={() => setBusinesses((p) => [...p, { ...EMPTY_BUSINESS, isCurrent: false }])} className="w-full flex items-center justify-center gap-2 text-sm font-semibold text-[#6B1428] bg-[#FDF8F3] border border-dashed border-[#E8D5A3] hover:bg-[#F5E6D3] min-h-[52px] rounded-2xl transition-colors"><Plus className="w-4 h-4" /> Add Another Business</button>
            <div className="rounded-xl border border-[#E5E7EB] dark:border-border p-4 bg-[#FAFAFA] dark:bg-card">
              <WorkLocationWithSameResidence
                workType={f.workType}
                workSource={f}
                workPrefix="work"
                currentSource={f}
                onWorkChange={(field, value) => set(field, value)}
                onCurrentChange={(field, value) => set(field, value)}
                label={isRemoteWorkType(f.workType) ? 'Works from (city)' : 'Business / Work Location'}
                remoteHint="City you operate from when remote — not only the registered office."
              />
            </div>
          </div>
        )}
        {f.employmentStatus === 'Self-Employed' && (
          <div className="space-y-4 mb-6">
            <div>
              <Label>Profession / What do you do?</Label>
              <input type="text" value={f.occupation} onChange={(e) => set('occupation', e.target.value)} placeholder="e.g. Freelance Designer, Consultant, Doctor" className={inputCls} />
            </div>
            <IncomeInput label="Annual Income" amount={f.annualIncome} currency={f.annualIncomeCurrency || 'INR'} onAmountChange={(v) => set('annualIncome', v)} onCurrencyChange={(v) => set('annualIncomeCurrency', v)} placeholder="e.g. 600000" />
            <div>
              <WorkLocationWithSameResidence
                workType={f.workType}
                workSource={f}
                workPrefix="work"
                currentSource={f}
                onWorkChange={(field, value) => set(field, value)}
                onCurrentChange={(field, value) => set(field, value)}
                remoteHint="Your city while remote — not a client HQ abroad."
              />
            </div>
          </div>
        )}
      </div>
      )}
      {activeTab === 'income' && (
      <div>
        {(f.employmentStatus === 'Employed' || f.employmentStatus === 'Business Owner' || f.employmentStatus === 'Self-Employed' || incomeSources.length > 0 || f.annualIncome) && (
          <div className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <div>
                <Label>Additional Income Sources</Label>
                <p className="text-xs text-[#9CA3AF] dark:text-muted-foreground -mt-1">Rental, investment, farming, etc.</p>
              </div>
              <button type="button" onClick={() => setIncomeSources((p) => [...p, { ...EMPTY_INCOME_SRC }])} className="flex items-center gap-1.5 text-sm font-semibold text-[#6B1428] bg-[#FDF8F3] border border-[#F5E6D3] hover:bg-[#F5E6D3] px-4 py-2.5 rounded-xl transition-colors flex-shrink-0"><Plus className="w-4 h-4" /> Add</button>
            </div>
            {incomeSources.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E5E7EB] dark:border-border bg-[#F8F9FB] dark:bg-card py-5 text-center"><p className="text-sm text-[#9CA3AF]">No additional income sources added</p></div>
            ) : (
              <div className="space-y-2">
                {incomeSources.map((src, idx) => (
                  <CollapsibleFormSection
                    key={idx}
                    title={`Income source ${idx + 1}`}
                    summary={incomeSourceSummary(src)}
                    defaultOpen={idx === incomeSources.length - 1}
                    done={Boolean(src.source)}
                  >
                  <div className="pt-3 space-y-4">
                    <div className="flex justify-end -mt-1 mb-1">
                      <button type="button" onClick={() => setIncomeSources((p) => p.filter((_, j) => j !== idx))} className="w-8 h-8 rounded-xl flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"><Trash2 className="w-4 h-4" /></button>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <Label>Source Type</Label>
                        <Select value={src.source} onValueChange={(v) => setSrc(idx, 'source', v)}>
                          <SelectTrigger className="h-[54px] rounded-2xl text-base"><SelectValue placeholder="Select source" /></SelectTrigger>
                          <SelectContent>{INCOME_SOURCE_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                        </Select>
                        {src.source === 'Other' && <input type="text" value={src.sourceOther} onChange={(e) => setSrc(idx, 'sourceOther', e.target.value)} placeholder="Specify source" className={`${inputCls} mt-2`} />}
                      </div>
                      <IncomeInput label="Amount (per year)" amount={src.amount} currency={src.amountCurrency || 'INR'} onAmountChange={(v) => setSrc(idx, 'amount', v)} onCurrencyChange={(v) => setSrc(idx, 'amountCurrency', v)} placeholder="e.g. 120000" />
                    </div>
                  </div>
                  </CollapsibleFormSection>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      )}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Step 4 — Family Background
───────────────────────────────────────────────────────────────────────────── */
function Step4Form({ f, set, siblings, setSiblings, kakas, setKakas, mamas, setMamas, fuvas, setFuvas, mavsas, setMavsas, customRelatives, setCustomRelatives, addresses, setAddresses, noSiblings, setNoSiblings, pendingTab, pendingSubTab, onConsumePendingTab }) {
  const [activeTab, setActiveTab] = usePersistedTab('wc-edit-step4-tab', 'overview');
  const [parentsSubTab, setParentsSubTab] = usePersistedTab('wc-edit-step4-parents-tab', 'father');
  const [relativesSubTab, setRelativesSubTab] = usePersistedTab('wc-edit-step4-relatives-tab', 'kaka');
  const [grandparentsSubTab, setGrandparentsSubTab] = usePersistedTab('wc-edit-step4-grandparents-tab', 'paternal');

  useEffect(() => {
    if (pendingTab) {
      setActiveTab(pendingTab);
      onConsumePendingTab?.();
    }
  }, [pendingTab, onConsumePendingTab, setActiveTab]);

  useEffect(() => {
    if (pendingSubTab) {
      if (['father', 'mother', 'addresses'].includes(pendingSubTab)) setParentsSubTab(pendingSubTab);
      else if (['kaka', 'mama', 'fuva', 'mavsa'].includes(pendingSubTab)) setRelativesSubTab(pendingSubTab);
      else if (['paternal', 'maternal'].includes(pendingSubTab)) setGrandparentsSubTab(pendingSubTab);
    }
  }, [pendingSubTab, setParentsSubTab, setRelativesSubTab, setGrandparentsSubTab]);
  const setSib   = (i, k, v) => setSiblings((p) => p.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const setKaka  = (i, k, v) => setKakas((p) => p.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const setMama  = (i, k, v) => setMamas((p) => p.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const setFuva  = (i, k, v) => setFuvas((p) => p.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const setMavsa = (i, k, v) => setMavsas((p) => p.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const setCust  = (i, k, v) => setCustomRelatives((p) => p.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const setAddr  = (i, fieldOrPatch, v) => setAddresses((p) => p.map((x, j) => {
    if (j !== i) return x;
    if (fieldOrPatch && typeof fieldOrPatch === 'object' && v === undefined) {
      return { ...x, ...fieldOrPatch };
    }
    return { ...x, [fieldOrPatch]: v };
  }));

  const sectionTabs = [
    {
      id: 'overview',
      label: 'Overview',
      done: Boolean(f.familyType),
      hint: 'Family type and high-level details',
    },
    {
      id: 'parents',
      label: 'Parents',
      done: Boolean(f.fatherName) || Boolean(f.motherName) || addresses.length > 0,
      hint: 'Father, mother, and addresses',
    },
    {
      id: 'siblings',
      label: 'Siblings',
      done: siblings.length > 0,
      hint: 'Brother and sister details',
    },
    {
      id: 'relatives',
      label: 'Relatives',
      done: kakas.length > 0 || mamas.length > 0 || fuvas.length > 0 || mavsas.length > 0,
      hint: 'Kaka, mama, fuva, mavsa',
    },
    {
      id: 'other-relatives',
      label: 'Other Relatives',
      done: customRelatives.length > 0,
      hint: 'Family connections outside the standard groups',
    },
    {
      id: 'grandparents',
      label: 'Grandparents',
      done: Boolean(f.paternalGrandName) || Boolean(f.maternalGrandName),
      hint: 'Paternal and maternal grandfather',
    },
  ];

  const parentsSubTabs = [
    { id: 'father', label: 'Father', done: Boolean(f.fatherName) },
    { id: 'mother', label: 'Mother', done: Boolean(f.motherName) },
    { id: 'addresses', label: 'Addresses', done: addresses.length > 0 },
  ];

  const relativesSubTabs = [
    { id: 'kaka', label: 'Kaka', done: kakas.length > 0 },
    { id: 'mama', label: 'Mama', done: mamas.length > 0 },
    { id: 'fuva', label: 'Fuva', done: fuvas.length > 0 },
    { id: 'mavsa', label: 'Mavsa', done: mavsas.length > 0 },
  ];

  const grandparentsSubTabs = [
    { id: 'paternal', label: 'Paternal', done: Boolean(f.paternalGrandName) },
    { id: 'maternal', label: 'Maternal', done: Boolean(f.maternalGrandName) },
  ];

  const addSibling = () => setSiblings((p) => [...p, { ...EMPTY_SIBLING }]);

  return (
    <div className="space-y-4">
      <div className="space-y-4">
        <div className="sticky top-0 z-10 -mx-1 px-1 py-1 bg-[#F7F3EE]/95 dark:bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-[#F7F3EE]/85">
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {sectionTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-shrink-0 min-h-[44px] px-4 rounded-2xl border text-sm font-semibold transition-all ${
                  activeTab === tab.id
                    ? 'bg-[#6B1428] border-[#6B1428] text-white shadow-sm'
                    : tab.done
                      ? 'bg-[#FDF1E8] border-[#E8C9A9] text-[#6B1428]'
                      : 'bg-white dark:bg-muted border-[#E5E7EB] dark:border-border text-[#6B1428] dark:text-[#E8D5A3]'
                }`}
              >
                {tab.done ? `✓ ${tab.label}` : tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-[28px] border border-[#E8DDD4] dark:border-border bg-card px-4 py-4 shadow-[0_2px_12px_rgba(0,0,0,0.04)] dark:shadow-none">
          <div className="mb-3">
            <p className="text-[17px] font-bold text-foreground">
              {sectionTabs.find((tab) => tab.id === activeTab)?.label}
            </p>
            <p className="text-xs text-[#9CA3AF] dark:text-muted-foreground mt-0.5">
              {sectionTabs.find((tab) => tab.id === activeTab)?.hint}
            </p>
          </div>

          {activeTab === 'overview' && (
            <div>
              <Label>Family Type</Label>
              <ButtonGroup options={['Nuclear','Joint','Extended']} value={f.familyType} onChange={(v) => set('familyType', v)} />
              <p className="text-xs text-[#9CA3AF] dark:text-muted-foreground mt-1.5">Nuclear = you + parents/spouse. Joint = multiple generations together. Extended = includes grandparents or relatives.</p>
            </div>
          )}

          {activeTab === 'parents' && (
            <div className="space-y-4">
              <SubPillRow tabs={parentsSubTabs} activeId={parentsSubTab} onChange={setParentsSubTab} />

              {parentsSubTab === 'father' && (
                <FamilyParentBlock f={f} set={set} prefix="father" title="Father's Details" />
              )}

              {parentsSubTab === 'mother' && (
                <FamilyParentBlock f={f} set={set} prefix="mother" title="Mother's Details" />
              )}

              {parentsSubTab === 'addresses' && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-semibold text-[#4A0D1C] dark:text-foreground">Family Addresses</p>
                    <button type="button" onClick={() => setAddresses((p) => [...p, { ...EMPTY_ADDRESS }])} className="flex items-center gap-1.5 text-sm font-semibold text-[#6B1428] bg-[#FDF8F3] border border-[#F5E6D3] hover:bg-[#F5E6D3] px-3 py-2 rounded-xl transition-colors"><Plus className="w-4 h-4" /> Add</button>
                  </div>
                  {addresses.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#E5E7EB] dark:border-border bg-[#F8F9FB] dark:bg-card py-4 text-center"><p className="text-xs text-[#9CA3AF]">No addresses added yet</p></div>
                  ) : (
                    <div className="space-y-2">
                      {addresses.map((addr, idx) => (
                        <CollapsibleFormSection
                          key={idx}
                          title={`Address ${idx + 1}`}
                          summary={addressCardSummary(addr, idx)}
                          defaultOpen={idx === addresses.length - 1}
                          done={Boolean(addr.line1?.trim() || addr.city?.trim())}
                        >
                          <div className="pt-3 space-y-4">
                            <div className="flex justify-end -mt-1 mb-1">
                              <button type="button" onClick={() => setAddresses((p) => p.filter((_, j) => j !== idx))} className="w-8 h-8 rounded-xl flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"><Trash2 className="w-4 h-4" /></button>
                            </div>
                            <div><Label>Label</Label><input type="text" value={addr.label} onChange={(e) => setAddr(idx, 'label', e.target.value)} placeholder="e.g. Home, Native Place, Office" className={inputCls} /></div>
                            <div><Label>Address Line</Label><input type="text" value={addr.line1} onChange={(e) => setAddr(idx, 'line1', e.target.value)} placeholder="Street / Building / Area / Village" className={inputCls} /></div>
                            <div>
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
                            <div><Label>Pincode</Label><input type="text" value={addr.pincode} onChange={(e) => setAddr(idx, 'pincode', e.target.value)} placeholder="e.g. 411001" className={inputCls} inputMode="numeric" /></div>
                          </div>
                        </CollapsibleFormSection>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'siblings' && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-[#4A0D1C] dark:text-foreground">Brothers & Sisters</p>
                {!noSiblings && (
                  <button type="button" onClick={addSibling} className="flex items-center gap-1.5 text-sm font-semibold text-[#6B1428] bg-[#FDF8F3] border border-[#F5E6D3] hover:bg-[#F5E6D3] px-3 py-2 rounded-xl transition-colors"><Plus className="w-4 h-4" /> Add</button>
                )}
              </div>
              <button
                type="button"
                onClick={() => { setNoSiblings((v) => !v); if (!noSiblings) setSiblings([]); }}
                className={`w-full min-h-[48px] mb-3 flex items-center justify-between px-4 rounded-2xl border transition-all ${noSiblings ? 'bg-[#FDF8F3] dark:bg-[#2a1f14] border-[#6B1428]' : 'bg-white dark:bg-muted border-[#E5E7EB] dark:border-border'}`}
              >
                <span className={`text-sm font-semibold ${noSiblings ? 'text-[#6B1428]' : 'text-[#374151] dark:text-muted-foreground'}`}>I have no siblings</span>
                <span className={`text-xs font-bold ${noSiblings ? 'text-[#6B1428]' : 'text-[#9CA3AF]'}`}>{noSiblings ? '✓' : ''}</span>
              </button>
              {!noSiblings && siblings.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E5E7EB] dark:border-border bg-[#F8F9FB] dark:bg-card py-4 text-center"><p className="text-xs text-[#9CA3AF]">No siblings added yet</p></div>
              ) : null}
              {!noSiblings && siblings.length > 0 ? (
                <div className="space-y-2">
                  {siblings.map((sib, idx) => (
                    <CollapsibleFormSection
                      key={idx}
                      title={`Sibling ${idx + 1}`}
                      summary={siblingCardSummary(sib, idx)}
                      defaultOpen={idx === siblings.length - 1}
                      done={Boolean(sib.name?.trim())}
                    >
                      <div className="pt-3 space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex border border-[#E5E7EB] dark:border-border rounded-2xl overflow-hidden text-sm font-semibold flex-shrink-0">
                            {['Brother','Sister'].map((t) => (
                              <button key={t} type="button" onClick={() => setSib(idx, 'type', t)} className={`min-h-[44px] px-5 transition-colors ${sib.type === t ? 'bg-[#6B1428] text-white' : 'bg-white dark:bg-muted text-[#6B7280] hover:text-[#6B1428]'}`}>{t}</button>
                            ))}
                          </div>
                          <div className="flex items-center gap-2 ml-auto">
                            <DeceasedToggle compact checked={Boolean(sib.isDeceased)} onChange={(checked) => setDeceasedWithLateTitle((field, value) => setSib(idx, field, value), 'title', 'isDeceased', checked)} />
                            <button type="button" onClick={() => setSiblings((p) => p.filter((_, j) => j !== idx))} className="w-8 h-8 rounded-xl flex items-center justify-center text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <div className="grid grid-cols-[100px_1fr] gap-3">
                            <div><Label>Title</Label><TitleSelect value={sib.title} onChange={(v) => setSib(idx, 'title', v)} disabled={sib.isDeceased} className={titleSelectDarkCls} /></div>
                            <div><Label>Full Name</Label><input type="text" value={sib.name} onChange={(e) => setSib(idx, 'name', e.target.value)} placeholder="Full name" className={inputCls} /></div>
                          </div>
                          <div><Label>Occupation</Label><input type="text" value={sib.occupation} onChange={(e) => setSib(idx, 'occupation', e.target.value)} placeholder="e.g. Engineer at TCS" className={inputCls} /></div>
                          {!sib.isDeceased && <StoredPhoneInput label="Mobile Number" value={sib.mobile} onChange={(v) => setSib(idx, 'mobile', v)} placeholder="Phone number" />}
                          <div><Label>City</Label><input type="text" value={sib.city || ''} onChange={(e) => setSib(idx, 'city', e.target.value)} placeholder="e.g. Mumbai" className={inputCls} /></div>
                          <div><Label>Education</Label><input type="text" value={sib.education} onChange={(e) => setSib(idx, 'education', e.target.value)} placeholder="e.g. B.Tech" className={inputCls} /></div>
                        </div>

                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => setSib(idx, 'isMarried', !sib.isMarried)}
                            className={`w-full min-h-[48px] flex items-center justify-between px-4 rounded-2xl border transition-all ${sib.isMarried ? 'bg-[#FDF8F3] dark:bg-[#2a1f14] border-[#6B1428]' : 'bg-white dark:bg-muted border-[#E5E7EB] dark:border-border'}`}
                          >
                            <span className={`text-sm font-semibold ${sib.isMarried ? 'text-[#6B1428]' : 'text-[#374151] dark:text-muted-foreground'}`}>
                              {sib.isMarried ? '✓ Married' : 'Married?'}
                            </span>
                            <div className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors ${sib.isMarried ? 'bg-[#6B1428]' : 'bg-[#E5E7EB] dark:bg-elevated'}`}>
                              <span className={`inline-block transform rounded-full bg-white shadow-sm transition-transform ${sib.isMarried ? 'translate-x-[22px]' : 'translate-x-1'}`} style={{ width: '18px', height: '18px' }} />
                            </div>
                          </button>
                        </div>

                        {sib.isMarried && (
                          <div className="space-y-3">
                            <CollapsibleFormSection
                              title={sib.type === 'Brother' ? "Brother's Wife" : "Sister's Husband"}
                              summary={sib.spouseName?.trim() || 'Add spouse details'}
                              defaultOpen={Boolean(sib.spouseName?.trim())}
                              done={Boolean(sib.spouseName?.trim())}
                            >
                              <div className="pt-3 space-y-4">
                                <div className="flex items-center justify-end gap-2 -mt-1 mb-1">
                                  <DeceasedToggle compact checked={Boolean(sib.spouseIsDeceased)} onChange={(checked) => setDeceasedWithLateTitle((field, value) => setSib(idx, field, value), 'spouseTitle', 'spouseIsDeceased', checked)} />
                                </div>
                                <div className="grid grid-cols-[100px_1fr] gap-3">
                                  <div><Label>Title</Label><TitleSelect value={sib.spouseTitle} onChange={(v) => setSib(idx, 'spouseTitle', v)} disabled={sib.spouseIsDeceased} className={titleSelectDarkCls} /></div>
                                  <div><Label>Spouse Name</Label><input type="text" value={sib.spouseName} onChange={(e) => setSib(idx, 'spouseName', e.target.value)} placeholder="Full name" className={inputCls} /></div>
                                </div>
                                <div><Label>Occupation</Label><input type="text" value={sib.spouseOccupation} onChange={(e) => setSib(idx, 'spouseOccupation', e.target.value)} placeholder="e.g. Doctor" className={inputCls} /></div>
                                {!sib.spouseIsDeceased && <StoredPhoneInput label="Spouse Mobile" value={sib.spouseMobile} onChange={(v) => setSib(idx, 'spouseMobile', v)} placeholder="Phone number" />}
                                <div><Label>Spouse City</Label><input type="text" value={sib.spouseCity || ''} onChange={(e) => setSib(idx, 'spouseCity', e.target.value)} placeholder="e.g. Pune" className={inputCls} /></div>
                                <div><Label>Spouse Education</Label><input type="text" value={sib.spouseEducation} onChange={(e) => setSib(idx, 'spouseEducation', e.target.value)} placeholder="e.g. MBBS" className={inputCls} /></div>
                              </div>
                            </CollapsibleFormSection>

                            <CollapsibleFormSection
                              title="Father-in-Law"
                              summary={sib.filName?.trim() || 'Add father-in-law details'}
                              defaultOpen={Boolean(sib.filName?.trim())}
                              done={Boolean(sib.filName?.trim())}
                            >
                              <div className="pt-3 space-y-4">
                                <div className="flex items-center justify-end gap-2 -mt-1 mb-1">
                                  <DeceasedToggle compact checked={Boolean(sib.filIsDeceased)} onChange={(checked) => setDeceasedWithLateTitle((field, value) => setSib(idx, field, value), 'filTitle', 'filIsDeceased', checked)} />
                                </div>
                                <div className="grid grid-cols-[100px_1fr] gap-3">
                                  <div><Label>Title</Label><TitleSelect value={sib.filTitle} onChange={(v) => setSib(idx, 'filTitle', v)} disabled={sib.filIsDeceased} className={titleSelectDarkCls} /></div>
                                  <div><Label>Full Name</Label><input type="text" value={sib.filName} onChange={(e) => setSib(idx, 'filName', e.target.value)} placeholder="Full name" className={inputCls} /></div>
                                </div>
                                <div><Label>Occupation</Label><input type="text" value={sib.filOccupation} onChange={(e) => setSib(idx, 'filOccupation', e.target.value)} placeholder="e.g. Retired Government Officer" className={inputCls} /></div>
                                {!sib.filIsDeceased && <StoredPhoneInput label="Mobile Number" value={sib.filMobile} onChange={(v) => setSib(idx, 'filMobile', v)} placeholder="Phone number" />}
                                <div><Label>City</Label><input type="text" value={sib.filCity || ''} onChange={(e) => setSib(idx, 'filCity', e.target.value)} placeholder="e.g. Delhi" className={inputCls} /></div>
                              </div>
                            </CollapsibleFormSection>
                          </div>
                        )}
                      </div>
                    </CollapsibleFormSection>
                  ))}
                </div>
              ) : null}
            </div>
          )}

          {activeTab === 'relatives' && (
            <div className="space-y-4">
              <SubPillRow tabs={relativesSubTabs} activeId={relativesSubTab} onChange={setRelativesSubTab} />
              {relativesSubTab === 'kaka' && (
                <>
                  <FamilyRelativeSection compact label="Kaka (Paternal Uncle)" items={kakas} setItem={setKaka} addItem={() => setKakas((p) => [...p, { ...EMPTY_RELATIVE }])} removeItem={(i) => setKakas((p) => p.filter((_, j) => j !== i))} />
                  {kakas.length === 0 && <p className="text-xs text-center text-[#9CA3AF]">Don&apos;t have this relative? You can skip.</p>}
                </>
              )}
              {relativesSubTab === 'mama' && (
                <FamilyRelativeSection compact label="Mama (Maternal Uncle)" items={mamas} setItem={setMama} addItem={() => setMamas((p) => [...p, { ...EMPTY_RELATIVE }])} removeItem={(i) => setMamas((p) => p.filter((_, j) => j !== i))} />
              )}
              {relativesSubTab === 'fuva' && (
                <FamilyRelativeSection compact label="Fuva (Father's Sister's Husband)" items={fuvas} setItem={setFuva} addItem={() => setFuvas((p) => [...p, { ...EMPTY_RELATIVE }])} removeItem={(i) => setFuvas((p) => p.filter((_, j) => j !== i))} />
              )}
              {relativesSubTab === 'mavsa' && (
                <FamilyRelativeSection compact label="Mavsa (Mother's Sister's Husband)" items={mavsas} setItem={setMavsa} addItem={() => setMavsas((p) => [...p, { ...EMPTY_RELATIVE }])} removeItem={(i) => setMavsas((p) => p.filter((_, j) => j !== i))} />
              )}
            </div>
          )}

          {activeTab === 'other-relatives' && (
            <FamilyRelativeSection compact label="Other Relatives" items={customRelatives} setItem={setCust} addItem={() => setCustomRelatives((p) => [...p, { ...EMPTY_RELATIVE }])} removeItem={(i) => setCustomRelatives((p) => p.filter((_, j) => j !== i))} />
          )}

          {activeTab === 'grandparents' && (
            <div className="space-y-4">
              <SubPillRow tabs={grandparentsSubTabs} activeId={grandparentsSubTab} onChange={setGrandparentsSubTab} />
              {grandparentsSubTab === 'paternal' && (
                <GrandparentBlock f={f} set={set} prefix="paternalGrand" title="Paternal Grandfather" />
              )}
              {grandparentsSubTab === 'maternal' && (
                <GrandparentBlock f={f} set={set} prefix="maternalGrand" title="Maternal Grandfather" />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Contact Details accordion — collapsed by default.
   Shows email/phone verification status at a glance; expand to manage.
───────────────────────────────────────────────────────────────────────────── */
function CollapsibleContactCard({ contactInfo, onUpdated, contactSectionRef }) {
  const [open, setOpen] = useState(false);
  return (
    <div ref={contactSectionRef} className="border-t border-[#F3F4F6] dark:border-border">
      {/* Collapsed header — always visible */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left"
        aria-expanded={open}
      >
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground">Contact Details</p>
          <div className="flex items-center gap-3 mt-0.5">
            <span className={`text-xs flex items-center gap-1 ${contactInfo.emailVerified ? 'text-[#166534] dark:text-[#86EFAC]' : 'text-[#B45309] dark:text-[#FCD34D]'}`}>
              {contactInfo.emailVerified ? '✓' : '!'} Email {contactInfo.emailVerified ? 'verified' : 'unverified'}
            </span>
            <span className={`text-xs flex items-center gap-1 ${contactInfo.phoneVerified ? 'text-[#166534] dark:text-[#86EFAC]' : 'text-[#B45309] dark:text-[#FCD34D]'}`}>
              {contactInfo.phoneVerified ? '✓' : '!'} WhatsApp {contactInfo.phoneVerified ? 'verified' : 'unverified'}
            </span>
          </div>
        </div>
        <span className="text-xs font-semibold text-[#6B1428] dark:text-[#E8D5A3] pr-1">
          {open ? 'Close' : 'Manage →'}
        </span>
      </button>
      {/* Expanded form */}
      {open && (
        <div className="px-4 pb-4">
          <ContactUpdateCard
            email={contactInfo.email}
            phone={contactInfo.phone}
            phoneCountryCode={contactInfo.phoneCountryCode}
            emailVerified={contactInfo.emailVerified}
            phoneVerified={contactInfo.phoneVerified}
            onUpdated={onUpdated}
          />
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Profile Strength + Verification accordion card
   On mobile: collapsed by default to keep section menu visible immediately.
   On desktop (sm+): always expanded.
───────────────────────────────────────────────────────────────────────────── */
function ProfileStrengthAndVerification({
  completionPct, isVerifiedReady, needsEmailVerify, needsPhoneVerify,
  aadhaarNeedsUpload, aadhaarUnderReview, verificationStatus, photos,
  contactInfo, token, profileId, ctxProfileId, login,
  scrollToContact, scrollToVerification, onSetStep, onStatusChange, onContactUpdated,
  verificationSectionRef, contactSectionRef,
}) {
  const [open, setOpen] = useState(false);

  const hasAlert = needsEmailVerify || needsPhoneVerify || aadhaarNeedsUpload || photos.length === 0;
  const alertCount = [needsEmailVerify || needsPhoneVerify, aadhaarNeedsUpload, photos.length === 0].filter(Boolean).length;

  return (
    <div className="bg-card rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.06)] border border-transparent dark:border-border overflow-hidden">
      {/* Summary row — always visible, tap to toggle on mobile */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-4 text-left sm:cursor-default"
        aria-expanded={open}
      >
        {/* Progress ring summary */}
        <div className="relative w-12 h-12 flex-shrink-0">
          <svg viewBox="0 0 44 44" className="w-full h-full -rotate-90">
            <circle cx="22" cy="22" r="18" fill="none" stroke="#F3F4F6" strokeWidth="4" className="dark:stroke-muted" />
            <circle cx="22" cy="22" r="18" fill="none" stroke="#6B1428" strokeWidth="4"
              strokeDasharray={`${2 * Math.PI * 18}`}
              strokeDashoffset={`${2 * Math.PI * 18 * (1 - completionPct / 100)}`}
              strokeLinecap="round"
              className="transition-all duration-500"
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-[#6B1428] dark:text-[#E8D5A3]">{completionPct}%</span>
        </div>

        <div className="flex-1 min-w-0">
          {isVerifiedReady ? (
            <p className="text-sm font-semibold text-[#166534] dark:text-[#86EFAC] flex items-center gap-1.5">
              <BadgeCheck className="w-4 h-4" /> Profile fully verified
            </p>
          ) : (
            <p className="text-sm font-semibold text-foreground">Profile strength</p>
          )}
          <p className="text-xs text-[#7A5C20] dark:text-muted-foreground mt-0.5">
            {hasAlert ? `${alertCount} action${alertCount > 1 ? 's' : ''} needed` : 'Looking good!'}
          </p>
        </div>

        {/* Expand/collapse chevron — mobile only */}
        <div className={`sm:hidden w-8 h-8 rounded-full flex items-center justify-center bg-[#F3F4F6] dark:bg-muted transition-transform flex-shrink-0 ${open ? 'rotate-180' : ''}`}>
          <ChevronDown className="w-4 h-4 text-[#6B7280]" />
        </div>
      </button>

      {/* Expandable body */}
      <div className={`${open ? 'block' : 'hidden'} sm:block border-t border-[#F3F4F6] dark:border-border`}>
        {/* Progress bar */}
        <div className="px-4 pt-4 pb-2">
          <div className="h-2 rounded-full bg-[#F3F4F6] dark:bg-muted overflow-hidden">
            <div className="h-full rounded-full bg-[#6B1428] transition-all duration-500" style={{ width: `${completionPct}%` }} />
          </div>
          <p className="text-xs text-[#7A5C20] dark:text-muted-foreground mt-2 leading-relaxed">
            Complete all sections, verify contact details, and finish Aadhaar verification so families trust your profile.
          </p>
        </div>

        {/* Action buttons */}
        {!isVerifiedReady && (
          <div className="flex flex-wrap gap-2 px-4 pb-3">
            {(needsEmailVerify || needsPhoneVerify) && (
              <button type="button" onClick={scrollToContact}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl text-sm font-semibold border border-[#F59E0B]/50 bg-[#FFFBEB] text-[#B45309] hover:bg-[#FEF3C7] transition-colors">
                <ShieldAlert className="w-4 h-4" />
                {needsEmailVerify && needsPhoneVerify ? 'Verify email & phone' : needsEmailVerify ? 'Verify email' : 'Verify phone'}
              </button>
            )}
            {aadhaarNeedsUpload && (
              <button type="button" onClick={scrollToVerification}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl text-sm font-semibold border border-[#F59E0B]/50 bg-[#FFFBEB] text-[#B45309] hover:bg-[#FEF3C7] transition-colors">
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
              <button type="button" onClick={() => onSetStep(2)}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl text-sm font-semibold border border-[#6B1428]/30 text-[#6B1428] dark:text-[#E8D5A3] hover:bg-[#FDF8F3] dark:hover:bg-muted transition-colors">
                Add photos
              </button>
            )}
          </div>
        )}

        {/* Verification card */}
        <div ref={verificationSectionRef} className="px-4 pb-3">
          <ProfileVerificationCard
            className="mb-0"
            onStatusChange={onStatusChange}
          />
        </div>

        {/* Contact card — collapsed by default, tap to manage */}
        <CollapsibleContactCard
          contactInfo={contactInfo}
          onUpdated={onContactUpdated}
          contactSectionRef={contactSectionRef}
        />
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
  const [landingView,     setLandingView]     = useState('menu');
  const [sectionMenuOpen, setSectionMenuOpen] = useState(true);
  const [profileReloadKey, setProfileReloadKey] = useState(0);
  const [loading,         setLoading]         = useState(true);
  const [saving,          setSaving]          = useState(false);
  const [loadError,       setLoadError]       = useState(null);
  const [saveError,       setSaveError]       = useState('');
  const [savedStep,       setSavedStep]       = useState(null);
  const [savedPartner,    setSavedPartner]    = useState(false);
  const [formDirty,       setFormDirty]       = useState(false);
  const [pendingTab,      setPendingTab]      = useState(null);
  const [pendingSubTab,   setPendingSubTab]   = useState(null);
  const [noSiblings,      setNoSiblings]      = useState(false);
  const [dashboardStats,  setDashboardStats]  = useState(null);
  const [showLogout,      setShowLogout]      = useState(false);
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
    ...emptyLocationFields('current'),
    about: '', expectations: [], expectationsOther: '',
    prefAgeMin: '', prefAgeMax: '', prefHeightMin: '', prefHeightMax: '',
    prefIncomeMinLpa: '', prefMaritalStatuses: [], prefEducationLevels: [],
    prefLocations: [], prefLocationsOther: '',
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
  const set = (k, v) => {
    setFormDirty(true);
    setF((p) => ({ ...p, [k]: v }));
  };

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
    const parsed = parseEditProfileSearch(location.search);
    if (parsed.view === 'partner') {
      setLandingView('partner');
      setSectionMenuOpen(false);
    } else if (parsed.step) {
      setStep(parsed.step);
      setLandingView('section');
      setSectionMenuOpen(false);
      if (parsed.tab) setPendingTab(parsed.tab);
      if (parsed.sub) setPendingSubTab(parsed.sub);
    }
  }, [location.search]);

  useEffect(() => {
    let cancelled = false;
    getHomeDashboard()
      .then((data) => { if (!cancelled) setDashboardStats(data); })
      .catch(() => { if (!cancelled) setDashboardStats(null); });
    return () => { cancelled = true; };
  }, [profileReloadKey]);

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
          const me = (
            (p.candidateUser?.id === user?.id && p.candidateUser)
            || (p.createdByUser?.id === user?.id && p.createdByUser)
            || null
          );
          setContactInfo({
            email: me?.email || user?.email || '',
            phone: me?.phone || user?.phone || '',
            phoneCountryCode: me?.phoneCountryCode || user?.phoneCountryCode || '91',
            emailVerified: Boolean(me?.emailVerified ?? user?.emailVerified),
            phoneVerified: Boolean(me?.phoneVerified ?? user?.phoneVerified),
          });
        }
        setF({
          maritalStatus:       p.maritalStatus       || '',
          community:           p.community           || '',
          gotra:               p.gotra               || '',
          gotraOther:          p.gotraOther          || '',
          kuldevi:             p.kuldevi             || '',
          kuldeviOther:        '',
          currentCity:         p.currentCity         || '',
          currentCityOther:    p.currentCityOther    || '',
          currentState:        p.currentState        || '',
          currentStateOther:   p.currentStateOther   || '',
          currentCountry:      p.currentCountry      || '',
          currentCountryOther: p.currentCountryOther || '',
          currentLatitude:     p.currentLatitude != null ? Number(p.currentLatitude) : null,
          currentLongitude:    p.currentLongitude != null ? Number(p.currentLongitude) : null,
          about:               p.about               || '',
          expectations:        p.expectations        || [],
          expectationsOther:   p.expectationsOther   || '',
          prefAgeMin:          p.prefAgeMin != null ? String(p.prefAgeMin) : '',
          prefAgeMax:          p.prefAgeMax != null ? String(p.prefAgeMax) : '',
          prefHeightMin:       p.prefHeightMin       || '',
          prefHeightMax:       p.prefHeightMax       || '',
          prefIncomeMinLpa:    p.prefIncomeMinLpa != null ? String(p.prefIncomeMinLpa) : '',
          prefMaritalStatuses:  p.prefMaritalStatuses  || [],
          prefEducationLevels: p.prefEducationLevels || [],
          prefLocations:       p.prefLocations       || [],
          prefLocationsOther:  '',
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
          workLatitude:        p.workLatitude != null ? Number(p.workLatitude) : null,
          workLongitude:       p.workLongitude != null ? Number(p.workLongitude) : null,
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
        const collections = hydrateProfileCollections(p);
        setEducations(collections.educations);
        setEmployments(collections.employments);
        setBusinesses(collections.businesses);
        setIncomeSources(collections.incomeSources);
        setPhotos((p.photos || []).filter((photo) => photo.url).map((photo) => ({
          id: photo.id,
          url: photo.url,
          previewUrl: null,
          caption: photo.caption || '',
          name: photo.caption || `Photo ${photo.sortOrder + 1}`,
          size: null,
        })));
        setSiblings(collections.siblings);
        setKakas(collections.kakas);
        setMamas(collections.mamas);
        setFuvas(collections.fuvas);
        setMavsas(collections.mavsas);
        setCustomRelatives(collections.customRelatives);
        setAddresses(collections.addresses);
        setNoSiblings(collections.siblings.length === 0);
        setFormDirty(false);
        setLoading(false);
      } catch (err) {
        if (!cancelled) { setLoadError(err?.response?.data?.message || 'Failed to load profile'); setLoading(false); }
      }
    })();
    return () => { cancelled = true; };
  }, [profileReloadKey]);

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
        assignLocationPayload(step4Payload, 'current', f);
        const filledEdu = educations.filter((e) => e.level).slice(0, 3);
        step4Payload.educations = filledEdu.map((e, i) => ({ ...e, sortOrder: i }));
        if (f.employmentStatus === 'Employed') {
          const filledEmp = employments.filter((e) => e.designation || e.companyName);
          if (filledEmp.length > 0) {
            step4Payload.employments = filledEmp.map((e, i) => ({ ...e, sortOrder: i }));
            const currentEmp = filledEmp.find((e) => e.isCurrent) || filledEmp[0];
            if (currentEmp && hasLocationCity(currentEmp, 'work')) {
              assignLocationPayload(step4Payload, 'work', currentEmp);
            }
          }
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
      setFormDirty(false);
      setTimeout(() => setSavedStep(null), 2500);
    } catch (err) {
      setSaveError(err?.response?.data?.message || 'Save failed. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePartner = async () => {
    if (!profileId) return;
    setSaving(true);
    setSaveError('');
    try {
      await updateStep2(profileId, getPartnerPreferencesPayload(f));
      setSavedPartner(true);
      setFormDirty(false);
      setTimeout(() => setSavedPartner(false), 2500);
    } catch (err) {
      setSaveError(err?.response?.data?.message || 'Save failed. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const consumePendingTab = () => {
    setPendingTab(null);
    setPendingSubTab(null);
  };

  const openSection = (stepId, tab = null, sub = null) => {
    setStep(stepId);
    setLandingView('section');
    setSectionMenuOpen(false);
    if (tab) setPendingTab(tab);
    if (sub) setPendingSubTab(sub);
  };

  const openPartnerPreferences = () => {
    setLandingView('partner');
    setSectionMenuOpen(false);
  };

  const goBackFromEdit = () => {
    if (formDirty && !window.confirm('You have unsaved changes. Leave without saving?')) return;
    if (landingView === 'section' || landingView === 'partner') {
      setLandingView('menu');
      setSectionMenuOpen(true);
      return;
    }
    navigate('/profile/me/view');
  };

  const handleWhatsLeftAction = (action) => {
    if (!action) return;
    if (action.view === 'partner') openPartnerPreferences();
    else if (action.view === 'section') openSection(action.step, action.tab, action.sub);
    else if (action.view === 'menu') {
      setLandingView('menu');
      setSectionMenuOpen(true);
      if (action.scroll === 'contact') setTimeout(scrollToContact, 150);
      if (action.scroll === 'verification') setTimeout(scrollToVerification, 150);
    }
  };

  const scrollToContact = () => {
    contactSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToVerification = () => {
    verificationSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const stepTitles = ['About You', 'Photos & Lifestyle', 'Career & Education', 'Family'];
  const stepDescs  = ['Who you are — bio, community, interests & kundali', 'How you look and how you live', 'Education, employment & income', 'Parents, siblings, relatives & addresses'];
  const completionPct = estimateEditCompletion({ f, photos, hobbies, educations, siblings, kakas, mamas, fuvas, mavsas, customRelatives, contactInfo });
  const sectionDone   = sectionCompletion({ f, photos, hobbies, educations, siblings, kakas, mamas, fuvas, mavsas, customRelatives });
  const sectionCounts = sectionDone.counts;
  const partnerDone = partnerPreferencesDone(f);
  const whatsLeftItems = buildWhatsLeftItems({
    f, photos, hobbies, educations, siblings, sectionDone, contactInfo, verificationStatus, noSiblings,
  });
  const whatsLeftMinutes = estimateWhatsLeftMinutes(whatsLeftItems);
  const sectionGridCtx = { f, photos, hobbies, educations, siblings, incomeSources, noSiblings, sectionDone };
  const matchingGaps = getMissingSignupConfirmFields(f);
  const matchingGapLabels = matchingGaps
    .map((key) => MATCHING_FIELD_LABELS[key] || key)
    .join(', ');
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
    <div className="flex min-h-[100dvh] items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-4 border-[#6B1428] border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-muted-foreground">Loading your profile...</p>
      </div>
    </div>
  );

  if (loadError) return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <div className="text-center">
        <p className="text-[#EF4444] font-semibold mb-2">{loadError}</p>
        <button type="button" onClick={() => window.location.reload()} className="text-sm text-[#6B1428] underline">Retry</button>
      </div>
    </div>
  );

  /* ── Desktop save bar (unchanged layout) ── */
  const desktopSaveBar = (
    <div className="flex items-center justify-between gap-3 w-full">
      <div className="min-w-0">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-2 text-sm font-medium text-muted-foreground hover:text-[#1A1A1A] dark:hover:text-foreground transition-colors"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>
        ) : (
          <span className="text-xs sm:text-sm text-[#9CA3AF] dark:text-muted-foreground pl-1">Step {step} of 4</span>
        )}
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {saveError ? <p className="text-xs text-[#EF4444] max-w-[140px] truncate">{saveError}</p> : null}
        {savedStep === step ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#22C55E]"><Check className="w-3.5 h-3.5" /> Saved</span>
        ) : null}
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold text-white bg-[#6B1428] px-5 rounded-xl hover:bg-[#5A1020] disabled:opacity-60 transition-colors"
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

  /* ── Mobile save action moved into header; no bottom sticky bar needed ── */
  const mobileSaveBarContent = (
    <div className="flex flex-col items-end gap-2 w-full">
      {saveError ? <p className="text-xs text-[#EF4444] px-1 self-stretch">{saveError}</p> : null}
      <div className="flex items-center justify-end w-full">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="min-h-[46px] min-w-[148px] px-5 inline-flex items-center justify-center gap-2 text-[15px] font-semibold text-white bg-[#6B1428] rounded-2xl hover:bg-[#5A1020] active:scale-[0.98] disabled:opacity-60 transition-all shadow-md"
        >
          {saving
            ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Saving…</>
            : savedStep === step
              ? <><Check className="w-4 h-4" /> Saved</>
              : <><Save className="w-4 h-4" /> Save</>
          }
        </button>
      </div>
    </div>
  );

  const mobileSaveBarBottom = `calc(${PROFILE_PWA_TAB_NAV_HEIGHT} + env(safe-area-inset-bottom))`;

  return (
    <div className="flex min-h-[100dvh] max-h-[100dvh] bg-background overflow-hidden">
      <div className="hidden lg:flex h-full flex-shrink-0"><AppSidebar /></div>
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Header — clean, minimal */}
        <header className="shrink-0 border-b border-[#E8DDD4] dark:border-border bg-background px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-3 sm:px-6 flex items-center justify-between gap-3">
          {/* Left: back + title */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={goBackFromEdit}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-muted-foreground hover:bg-black/[0.06] dark:hover:bg-white/10 flex-shrink-0"
              aria-label={sectionMenuOpen ? 'Back to profile' : 'Back to sections'}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-[#4A0D1C] dark:text-foreground font-bold text-lg leading-tight truncate">Edit Profile</h1>
              {!sectionMenuOpen && (
                <p className="text-[11px] text-[#8B7355] dark:text-muted-foreground mt-0.5 truncate">
                  {landingView === 'partner' ? 'Partner Preferences' : STEPS.find((s) => s.id === step)?.label}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            {!sectionMenuOpen && landingView === 'section' ? (
              <button
                type="button"
                onClick={() => navigate('/profile/me/view')}
                className="min-h-[40px] px-3 rounded-full text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] inline-flex items-center gap-1"
              >
                <Eye className="w-4 h-4" /> Preview
              </button>
            ) : null}
            {sectionMenuOpen ? (
              <button
                type="button"
                onClick={() => navigate('/profile/me/view')}
                className="min-h-[40px] px-3.5 rounded-full text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A320] hover:bg-[#6B142822] dark:hover:bg-[#E8D5A335] transition-colors"
              >
                View
              </button>
            ) : (
              <button
                type="button"
                onClick={landingView === 'partner' ? handleSavePartner : handleSave}
                disabled={saving}
                className="min-h-[40px] px-3.5 rounded-full text-sm font-semibold text-white bg-[#6B1428] hover:bg-[#5A1020] disabled:opacity-60 transition-colors inline-flex items-center gap-1.5"
              >
                {saving
                  ? <><div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Saving</>
                  : (landingView === 'partner' ? savedPartner : savedStep === step)
                    ? <><Check className="w-3.5 h-3.5" /> Saved</>
                    : <><Save className="w-3.5 h-3.5" /> Save</>
                }
              </button>
            )}
          </div>
        </header>

        {/* Content */}
        <main className={`flex-1 overflow-y-auto px-3 pt-4 sm:px-6 sm:pt-6 lg:pb-8 pb-[calc(3.75rem+env(safe-area-inset-bottom)+1rem)]`}>
          <div className="flex gap-5 lg:gap-6 items-start">

            {/* Desktop step sidebar */}
            <div className="hidden lg:block w-56 flex-shrink-0 sticky top-0">
              <div className="bg-card rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.06)] overflow-hidden border border-transparent dark:border-border">
                {STEPS.map((s) => (
                  <button key={s.id} type="button" onClick={() => setStep(s.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3.5 text-left border-b border-[#F3F4F6] dark:border-border last:border-0 transition-colors ${step === s.id ? 'bg-[#6B142812]' : 'hover:bg-[#F8F9FB] dark:hover:bg-muted'}`}>
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${step === s.id ? 'bg-[#6B1428]' : 'bg-[#F3F4F6] dark:bg-muted'}`}>
                      <s.icon className={`w-4 h-4 ${step === s.id ? 'text-white' : 'text-muted-foreground'}`} />
                    </div>
                    <div className="text-left min-w-0">
                      <p className={`text-sm font-semibold ${step === s.id ? 'text-[#6B1428] dark:text-[#E8D5A3]' : 'text-[#374151] dark:text-muted-foreground'}`}>{s.label}</p>
                      <p className="text-xs text-[#9CA3AF] dark:text-muted-foreground">{s.desc}</p>
                    </div>
                    {savedStep === s.id && <Check className="w-4 h-4 text-[#22C55E] ml-auto flex-shrink-0" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Form column */}
            <div className="flex-1 min-w-0 space-y-4">

              {/* ── PWA Section Card Menu (mobile only, shown when sectionMenuOpen) ── */}
              <div className="lg:hidden">
                {sectionMenuOpen ? (
                  <div className="space-y-4">

                    {/* ── Hero card: photo + name + progress ── */}
                    <div className="bg-card rounded-3xl shadow-[0_2px_16px_rgba(0,0,0,0.07)] dark:shadow-none border border-[#E8DDD4] dark:border-border overflow-hidden">
                      <div className="flex items-center gap-4 px-5 py-5">
                        <button
                          type="button"
                          onClick={() => openSection(2, 'photos')}
                          className="relative flex-shrink-0 active:scale-[0.97] transition-transform"
                        >
                          {photos.length > 0 ? (
                            <div className="w-[72px] h-[72px] rounded-2xl overflow-hidden border-2 border-[#6B1428]/30">
                              <img src={photos[0].url} alt="Profile" className="w-full h-full object-cover" />
                            </div>
                          ) : (
                            <div className="w-[72px] h-[72px] rounded-2xl bg-[#6B142812] dark:bg-[#E8D5A325] border-2 border-dashed border-[#6B1428]/30 flex flex-col items-center justify-center gap-1">
                              <Camera className="w-7 h-7 text-[#6B1428] dark:text-[#E8D5A3]" />
                              <span className="text-[9px] font-bold text-[#6B1428] dark:text-[#E8D5A3] leading-none">Add photo</span>
                            </div>
                          )}
                          <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white dark:border-card flex items-center justify-center text-[9px] font-bold ${completionPct >= 100 ? 'bg-[#22C55E] text-white' : 'bg-[#6B1428] text-white'}`}>
                            {completionPct >= 100 ? '✓' : `${completionPct}`}
                          </div>
                        </button>

                        <button type="button" onClick={() => openSection(1, 'basic')} className="flex-1 min-w-0 text-left active:opacity-80">
                          <p className="text-[17px] font-bold text-foreground truncate">{displayName}</p>
                          {/* Progress bar */}
                          <div className="flex items-center gap-2 mt-1.5 mb-1">
                            <div className="flex-1 h-2 rounded-full bg-[#F3F4F6] dark:bg-muted overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${completionPct >= 100 ? 'bg-[#22C55E]' : 'bg-[#6B1428]'}`}
                                style={{ width: `${completionPct}%` }}
                              />
                            </div>
                            <span className={`text-xs font-bold flex-shrink-0 ${completionPct >= 100 ? 'text-[#22C55E]' : 'text-[#6B1428] dark:text-[#E8D5A3]'}`}>
                              {completionPct}%
                            </span>
                          </div>
                          {/* Actionable next step hint */}
                          <p className="text-[11px] text-[#7A5C20] dark:text-muted-foreground leading-snug">
                            {completionPct >= 100
                              ? 'Profile complete ✓'
                              : (() => {
                                  if (!sectionDone.photoDone) return 'Add photos to reach ' + Math.min(100, completionPct + 20) + '%';
                                  if (!sectionDone.aboutDone) return 'Complete About You to reach ' + Math.min(100, completionPct + 20) + '%';
                                  if (!sectionDone.careerDone) return 'Add career details to reach ' + Math.min(100, completionPct + 20) + '%';
                                  if (!sectionDone.familyDone) return 'Add family details to reach ' + Math.min(100, completionPct + 20) + '%';
                                  return 'Almost there — finish remaining sections';
                                })()
                            }
                          </p>
                        </button>
                      </div>

                      <QuickStatsRow
                        profileViews={dashboardStats?.stats?.profileViews ?? dashboardStats?.statSignals?.profileViews?.value ?? '—'}
                        interestsSent={dashboardStats?.stats?.interestsSent ?? dashboardStats?.statSignals?.interestsSent?.value ?? '—'}
                        verifiedLabel={isVerifiedReady ? 'Yes' : (aadhaarApproved ? 'Partial' : 'No')}
                      />

                      {matchingGaps.length > 0 && (
                        <button
                          type="button"
                          onClick={() => openSection(1)}
                          className="w-full flex items-center gap-2.5 px-5 py-3 bg-[#FFF7ED] dark:bg-[#2a2218] border-t border-[#FDBA74]/40 text-left"
                        >
                          <ShieldAlert className="w-4 h-4 text-[#B45309] flex-shrink-0" />
                          <span className="text-xs font-medium text-[#B45309] dark:text-[#FCD34D] flex-1 min-w-0 truncate">
                            Add {matchingGapLabels} to enable matching
                          </span>
                          <ChevronDown className="w-3.5 h-3.5 text-[#B45309] -rotate-90 flex-shrink-0" />
                        </button>
                      )}
                    </div>

                    <WhatsLeftCard
                      items={whatsLeftItems}
                      minutes={whatsLeftMinutes}
                      onSelect={handleWhatsLeftAction}
                    />

                    <PartnerPreferencesLandingCard done={partnerDone} onOpen={openPartnerPreferences} />

                    {/* ── 2×2 section pill grid ── */}
                    {[
                      {
                        stepId: 1,
                        icon: Heart,
                        label: 'About You',
                        hint: 'Bio · Community · Interests',
                        done: sectionDone.aboutDone,
                        partial: sectionCounts.about.filled > 0 && !sectionDone.aboutDone,
                        count: sectionCounts.about,
                      },
                      {
                        stepId: 2,
                        icon: Camera,
                        label: 'Photos & Lifestyle',
                        hint: 'Photos · Height · Habits',
                        done: sectionDone.photoDone,
                        partial: sectionCounts.photo.filled > 0 && !sectionDone.photoDone,
                        count: sectionCounts.photo,
                      },
                      {
                        stepId: 3,
                        icon: Briefcase,
                        label: 'Career & Education',
                        hint: 'Job · Degree · Income',
                        done: sectionDone.careerDone,
                        partial: sectionCounts.career.filled > 0 && !sectionDone.careerDone,
                        count: sectionCounts.career,
                      },
                      {
                        stepId: 4,
                        icon: Home,
                        label: 'Family',
                        hint: 'Parents · Siblings · Relatives',
                        done: sectionDone.familyDone,
                        partial: sectionCounts.family.filled > 0 && !sectionDone.familyDone,
                        count: sectionCounts.family,
                      },
                    ].reduce((rows, item, i) => {
                      if (i % 2 === 0) rows.push([]);
                      rows[rows.length - 1].push(item);
                      return rows;
                    }, []).map((row, rowIdx) => (
                      <div key={rowIdx} className="grid grid-cols-2 gap-3">
                        {row.map(({ stepId, icon: Icon, label, hint, done, partial, count }) => (
                          <button
                            key={stepId}
                            type="button"
                            onClick={() => openSection(stepId)}
                            className={`relative flex flex-col items-start gap-3 bg-card rounded-3xl px-4 pt-5 pb-4 border shadow-[0_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none active:scale-[0.97] transition-transform text-left overflow-hidden ${
                              done
                                ? 'border-[#E8DDD4] dark:border-border'
                                : partial
                                  ? 'border-[#FDBA74]/60 dark:border-[#B45309]/40'
                                  : 'border-[#6B1428]/20 dark:border-[#E8D5A3]/20'
                            }`}
                          >
                            {/* Status dot in top-right corner */}
                            <div className={`absolute top-3 right-3 w-2.5 h-2.5 rounded-full ${done ? 'bg-[#22C55E]' : partial ? 'bg-[#F59E0B]' : 'bg-[#E5E7EB] dark:bg-elevated'}`} />

                            {/* Icon */}
                            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${done ? 'bg-[#DCFCE7] dark:bg-[#163227]' : partial ? 'bg-[#FFF7ED] dark:bg-[#2a2218]' : 'bg-[#6B142812] dark:bg-[#E8D5A325]'}`}>
                              <Icon className={`w-5 h-5 ${done ? 'text-[#16A34A]' : partial ? 'text-[#B45309] dark:text-[#FCD34D]' : 'text-[#6B1428] dark:text-[#E8D5A3]'}`} />
                            </div>

                            {/* Label + count */}
                            <div className="flex-1 min-w-0">
                              <p className="text-[14px] font-bold text-foreground leading-tight">{label}</p>
                              <p className="text-[11px] text-[#9CA3AF] dark:text-muted-foreground mt-0.5 leading-snug">
                                {done ? `${count.filled} of ${count.total} filled` : (partial ? `Missing: ${getSectionMissingLabels(stepId, sectionGridCtx)}` : `${count.filled} of ${count.total} filled`)}
                              </p>
                            </div>

                            {/* Status badge */}
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              done
                                ? 'text-[#16A34A] bg-[#DCFCE7] dark:bg-[#163227] dark:text-[#86EFAC]'
                                : partial
                                  ? 'text-[#B45309] bg-[#FFF7ED] dark:bg-[#2a2218] dark:text-[#FCD34D]'
                                  : 'text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325]'
                            }`}>
                              {done ? '✓ Done' : partial ? 'In progress' : '+ Start'}
                            </span>
                          </button>
                        ))}
                      </div>
                    ))}

                    {/* ── Biodata import + Account accordion ── */}
                    <div className="flex items-center justify-center pt-1 pb-1">
                      <BiodataImportButton
                        profileId={profileId}
                        compact
                        label="Have a biodata PDF? Import instead →"
                        className="border-0 bg-transparent shadow-none text-xs font-semibold text-[#6B1428] dark:text-[#E8D5A3] hover:underline px-2 min-h-0"
                        onApplied={(result) => {
                          const firstSection = Math.min(...(result?.affectedSections || [1]));
                          openSection(Math.min(4, Math.max(1, firstSection)));
                          setProfileReloadKey((value) => value + 1);
                        }}
                      />
                    </div>

                    {/* ── Account & Verification accordion ── */}
                    <ProfileStrengthAndVerification
                      completionPct={completionPct}
                      isVerifiedReady={isVerifiedReady}
                      needsEmailVerify={needsEmailVerify}
                      needsPhoneVerify={needsPhoneVerify}
                      aadhaarNeedsUpload={aadhaarNeedsUpload}
                      aadhaarUnderReview={aadhaarUnderReview}
                      verificationStatus={verificationStatus}
                      photos={photos}
                      contactInfo={contactInfo}
                      token={token}
                      profileId={profileId}
                      ctxProfileId={ctxProfileId}
                      login={login}
                      scrollToContact={scrollToContact}
                      scrollToVerification={scrollToVerification}
                      onSetStep={setStep}
                      onStatusChange={(next) => setVerificationStatus(next?.verificationStatus || null)}
                      onContactUpdated={(res) => {
                        const u = res?.user;
                        if (!u) return;
                        setContactInfo({
                          email: u.email || '',
                          phone: u.phone || '',
                          phoneCountryCode: u.phoneCountryCode || '91',
                          emailVerified: Boolean(u.emailVerified),
                          phoneVerified: Boolean(u.phoneVerified),
                        });
                        if (token) login(token, u, res.profileId || profileId || ctxProfileId || null);
                      }}
                      verificationSectionRef={verificationSectionRef}
                      contactSectionRef={contactSectionRef}
                    />
                  </div>
                ) : landingView === 'partner' ? (
                  <div className="bg-card rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.06)] overflow-visible border border-transparent dark:border-border">
                    <div className="px-5 pt-5 pb-4 border-b border-[#F3F4F6] dark:border-border">
                      <h2 className="text-[17px] font-bold text-foreground">Partner Preferences</h2>
                      <p className="text-xs text-[#7A5C20] dark:text-muted-foreground mt-0.5">Who you&apos;re looking for in a life partner</p>
                    </div>
                    <div className="px-5 py-5">
                      <PartnerPreferencesForm f={f} set={set} onPreview={() => navigate('/profile/me/view')} />
                    </div>
                  </div>
                ) : (
                  /* ── PWA Section form view ── */
                  <div className="bg-card rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.06)] overflow-visible border border-transparent dark:border-border">
                    <div className="px-5 pt-5 pb-4 border-b border-[#F3F4F6] dark:border-border">
                      {/* Step chips */}
                      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 mb-4">
                        {STEPS.map((s) => {
                          const doneKey = ['aboutDone', 'photoDone', 'careerDone', 'familyDone'][s.id - 1];
                          const isDone = sectionDone[doneKey];
                          const isPartial = !isDone && sectionCounts[['about', 'photo', 'career', 'family'][s.id - 1]].filled > 0;
                          return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setStep(s.id)}
                            className={`flex-shrink-0 min-h-[40px] px-3 rounded-2xl border text-xs font-semibold transition-all inline-flex items-center gap-2 ${
                              step === s.id
                                ? 'bg-[#6B1428] border-[#6B1428] text-white'
                                : 'bg-[#FDF8F3] dark:bg-card border-[#E8DDD4] dark:border-border text-[#6B1428] dark:text-[#E8D5A3]'
                            }`}
                            aria-label={s.label}
                          >
                            <span className={`w-2 h-2 rounded-full ${isDone ? 'bg-[#22C55E]' : isPartial ? 'bg-[#F59E0B]' : 'bg-[#D1D5DB] dark:bg-elevated'}`} />
                            <s.icon className="w-3.5 h-3.5" />
                            <span>{s.label}</span>
                          </button>
                        );})}
                      </div>
                      {/* Section title with icon */}
                      <div className="flex items-center gap-3">
                        {(() => { const s = STEPS.find((x) => x.id === step); return s ? (
                          <div className="w-10 h-10 rounded-2xl bg-[#6B142812] dark:bg-[#E8D5A325] flex items-center justify-center flex-shrink-0">
                            <s.icon className="w-5 h-5 text-[#6B1428] dark:text-[#E8D5A3]" />
                          </div>
                        ) : null; })()}
                        <div className="min-w-0">
                          <h2 className="text-[17px] font-bold text-foreground leading-tight">{stepTitles[step - 1]}</h2>
                          <p className="text-xs text-[#7A5C20] dark:text-muted-foreground mt-0.5 leading-snug">{stepDescs[step - 1]}</p>
                        </div>
                      </div>
                    </div>
                    <div className="px-5 py-5">
                      {step === 1 && <Step1Form f={f} set={set} hobbies={hobbies} setHobbies={setHobbies} pendingTab={pendingTab} onConsumePendingTab={consumePendingTab} />}
                      {step === 2 && <Step2Form f={f} set={set} photos={photos} setPhotos={setPhotos} photoError={photoError} onPhotoAdd={handlePhotoAdd} onPhotoRemove={handlePhotoRemove} pendingTab={pendingTab} onConsumePendingTab={consumePendingTab} />}
                      {step === 3 && <Step3Form f={f} set={set} educations={educations} setEducations={setEducations} employments={employments} setEmployments={setEmployments} businesses={businesses} setBusinesses={setBusinesses} incomeSources={incomeSources} setIncomeSources={setIncomeSources} pendingTab={pendingTab} onConsumePendingTab={consumePendingTab} />}
                      {step === 4 && <Step4Form f={f} set={set} siblings={siblings} setSiblings={setSiblings} kakas={kakas} setKakas={setKakas} mamas={mamas} setMamas={setMamas} fuvas={fuvas} setFuvas={setFuvas} mavsas={mavsas} setMavsas={setMavsas} customRelatives={customRelatives} setCustomRelatives={setCustomRelatives} addresses={addresses} setAddresses={setAddresses} noSiblings={noSiblings} setNoSiblings={setNoSiblings} pendingTab={pendingTab} pendingSubTab={pendingSubTab} onConsumePendingTab={consumePendingTab} />}
                    </div>
                  </div>
                )}
              </div>

              {/* ── Desktop form (unchanged) ── */}
              <div className="hidden lg:block bg-card rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.06)] overflow-hidden border border-transparent dark:border-border">
                <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[#F3F4F6] dark:border-border">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#6B1428] dark:text-[#E8D5A3] mb-1">Step {step} of 4</p>
                  <h2 className="text-base sm:text-lg font-bold text-foreground">{stepTitles[step - 1]}</h2>
                  <p className="text-sm text-[#7A5C20] dark:text-muted-foreground mt-0.5">{stepDescs[step - 1]}</p>
                </div>
                <div className="px-5 sm:px-6 py-5 sm:py-6">
                  {step === 1 && <Step1Form f={f} set={set} hobbies={hobbies} setHobbies={setHobbies} />}
                  {step === 2 && <Step2Form f={f} set={set} photos={photos} setPhotos={setPhotos} photoError={photoError} onPhotoAdd={handlePhotoAdd} onPhotoRemove={handlePhotoRemove} />}
                  {step === 3 && <Step3Form f={f} set={set} educations={educations} setEducations={setEducations} employments={employments} setEmployments={setEmployments} businesses={businesses} setBusinesses={setBusinesses} incomeSources={incomeSources} setIncomeSources={setIncomeSources} />}
                  {step === 4 && <Step4Form f={f} set={set} siblings={siblings} setSiblings={setSiblings} kakas={kakas} setKakas={setKakas} mamas={mamas} setMamas={setMamas} fuvas={fuvas} setFuvas={setFuvas} mavsas={mavsas} setMavsas={setMavsas} customRelatives={customRelatives} setCustomRelatives={setCustomRelatives} addresses={addresses} setAddresses={setAddresses} />}
                </div>
                {/* Desktop / tablet footer inside card */}
                <div className="flex px-6 py-4 border-t border-[#F3F4F6] dark:border-border bg-[#FAFBFC] dark:bg-card">
                  {desktopSaveBar}
                </div>
              </div>
            </div>
          </div>
        </main>

      </div>

      <AppNavbar />

      {/* Logout modal */}
      <AnimatePresence>
        {showLogout && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.15 }}
              className="bg-card rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm mx-4">
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 bg-[#FEF2F2] rounded-xl flex items-center justify-center"><LogOut className="w-5 h-5 text-[#EF4444]" /></div>
                <button onClick={() => setShowLogout(false)} className="text-[#9CA3AF] hover:text-[#1A1A1A] dark:hover:text-foreground transition-colors"><X className="w-5 h-5" /></button>
              </div>
              <h3 className="text-foreground font-semibold text-base mb-1">Log out of Wani Connect?</h3>
              <p className="text-sm text-muted-foreground mb-5 leading-relaxed">You will be returned to the login screen. Your data and matches will be saved.</p>
              <div className="flex gap-3">
                <button onClick={() => setShowLogout(false)} className="flex-1 py-2.5 border border-[#E5E7EB] dark:border-border rounded-xl text-sm font-medium text-muted-foreground hover:bg-[#F8F9FB] dark:hover:bg-muted transition-colors">Stay</button>
                <button onClick={() => navigate('/')} className="flex-1 py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors">Log Out</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
