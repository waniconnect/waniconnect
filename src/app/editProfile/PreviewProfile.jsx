import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router';
import {
  Heart, Users, Briefcase, Home, ChevronLeft, ChevronRight, ChevronDown,
  Settings, Edit2, LogOut, User, X,
  Star, MapPin, Phone, Mail, Activity,
  BookOpen, GraduationCap, BadgeCheck, ShieldAlert, Camera, CheckCircle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils, HeaderUserAvatar, formatUserRoleLabel } from '../common/navbar';
import { useAuthContext } from '../../context/AuthContext';
import { getMyProfile } from '../../services/profileService';
import { formatFullLocation, formatPersonName, formatMoney } from '../../config/constants';
import { formatPhoneDisplay, normalizeCountryCodeDigits, normalizePhoneDigits } from '../utils/phoneData';
import { ContactUpdateCard } from './ContactUpdateCard';

/* Same visual language as ProfileViewScreen (not a replica — own-profile CTAs kept). */
const BRAND = '#6B1428';
const BRAND_LIGHT = '#8B2540';
const PRIMARY_BTN_GRADIENT = `linear-gradient(135deg, ${BRAND}, ${BRAND_LIGHT})`;
const shellBorder = 'border-[#E5E7EB] dark:border-[#2d3148]';
const surfaceCard = `bg-white dark:bg-[#1c1f2e] border ${shellBorder}`;
const textHeading = 'text-[#4A0D1C] dark:text-[#e8e9f3]';
const textValue = 'text-[#1A1A1A] dark:text-[#e8e9f3]';
const textBody = 'text-[#7A5C20] dark:text-[#8b8fa8]';
const textMuted = 'text-[#6B7280] dark:text-[#9CA3AF]';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const brandChip = 'bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3]';
const softWell = 'bg-[#FDF8F3] dark:bg-[#252a3f]';
const hoverRow = 'hover:bg-[#FDF8F3] dark:hover:bg-[#252a3f]';

function calcAge(dob) {
  if (!dob) return null;
  const diff = Date.now() - new Date(dob).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
}

function fmt(val, other) {
  if (!val) return null;
  return val === 'Other' ? (other || val) : val;
}

function computeMyProfileCompletion(profile) {
  if (!profile) return 0;
  const aboutDone = Boolean(
    profile.about || profile.maritalStatus || profile.community || profile.motherTongue || profile.nativePlace || profile.currentCity,
  );
  const photoDone = Array.isArray(profile.photos) && profile.photos.some((ph) => ph?.url);
  const personalDone = Boolean(
    profile.height || profile.complexion || profile.diet || (Array.isArray(profile.hobbies) && profile.hobbies.length > 0),
  );
  const careerDone = Boolean(
    profile.employmentStatus || profile.occupation
    || (Array.isArray(profile.educations) && profile.educations.length > 0)
    || (Array.isArray(profile.employments) && profile.employments.length > 0),
  );
  const familyDone = Boolean(
    profile.familyType || profile.fatherName || profile.motherName
    || (Array.isArray(profile.siblings) && profile.siblings.length > 0),
  );
  const done = [aboutDone, photoDone, personalDone, careerDone, familyDone].filter(Boolean).length;
  return Math.round((done / 5) * 100);
}

function InfoRow({ label, value }) {
  if (!value) return null;
  return (
    <div>
      <p className={`text-sm ${textBody} mb-0.5`}>{label}</p>
      <p className={`text-base font-medium ${textValue} leading-snug`}>{value}</p>
    </div>
  );
}

function TagList({ items }) {
  if (!items || items.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item, i) => (
        <span key={i} className={`text-sm px-3 py-1.5 rounded-full font-medium ${brandChip}`}>
          {item}
        </span>
      ))}
    </div>
  );
}

/** ProfileViewScreen-style collapsible + Edit action for own profile. */
function Section({ title, step, onEdit, empty, children, defaultOpen = true, trailing = null, icon: _Icon }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`${surfaceCard} rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
      <div className={`min-h-[56px] flex items-center gap-2 px-3 sm:px-4 ${hoverRow}`}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex-1 min-w-0 flex items-center justify-between gap-3 px-2 py-3.5 text-left"
        >
          <span className={`${textHeading} text-base sm:text-lg font-semibold truncate`}>{title}</span>
          <ChevronDown
            className={`w-5 h-5 ${textBody} transition-transform duration-200 flex-shrink-0 ${open ? 'rotate-180' : ''}`}
            strokeWidth={1.75}
          />
        </button>
        {trailing}
        <button
          type="button"
          onClick={() => onEdit(step)}
          className={`min-h-[44px] shrink-0 inline-flex items-center gap-1.5 px-3 rounded-xl text-sm font-semibold ${textBrand} ${hoverRow}`}
        >
          <Edit2 className="w-3.5 h-3.5" /> Edit
        </button>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 sm:px-6 sm:pb-6 pt-1 border-t border-[#F3F4F6] dark:border-[#2d3148]">
              <div className="pt-4">
                {empty ? (
                  <p className={`text-sm ${textMuted}`}>No details added yet. Tap Edit to fill in.</p>
                ) : (
                  children
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Left column photo card — same 3:4 + thumbs pattern as ProfileViewScreen. */
function PhotoColumn({ p, age, onEditPhotos }) {
  const photos = useMemo(() => {
    const list = (p.photos || []).filter((ph) => ph?.url);
    return [...list].sort((a, b) => {
      if (a.isPrimary && !b.isPrimary) return -1;
      if (!a.isPrimary && b.isPrimary) return 1;
      return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
    });
  }, [p.photos]);
  const [photoIndex, setPhotoIndex] = useState(0);
  const active = photos[Math.min(photoIndex, Math.max(photos.length - 1, 0))] || null;
  const displayName = [p.candidateTitle !== 'Other' ? p.candidateTitle : p.candidateTitleOther, p.candidateFullName]
    .filter(Boolean).join(' ');
  const locationLine = formatFullLocation({
    city: p.currentCity, cityOther: p.currentCityOther,
    state: p.currentState, stateOther: p.currentStateOther,
    country: p.currentCountry, countryOther: p.currentCountryOther,
  }) || p.nativePlace || '';

  return (
    <div className={`${surfaceCard} rounded-2xl overflow-hidden shadow-[0px_2px_12px_rgba(0,0,0,0.05)]`}>
      <div className="relative" style={{ aspectRatio: '3/4' }}>
        {active?.url ? (
          <img src={active.url} alt={displayName || 'Profile'} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-3 bg-[#F3F4F6] dark:bg-[#252a3f] px-4">
            <Camera className={`w-12 h-12 ${textMuted}`} />
            <p className={`text-sm ${textMuted}`}>No photo yet</p>
            <button
              type="button"
              onClick={onEditPhotos}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 rounded-xl text-sm font-semibold text-white"
              style={{ background: PRIMARY_BTN_GRADIENT }}
            >
              Add photos
            </button>
          </div>
        )}
        {photos.length > 0 && (
          <>
            <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-black/50 backdrop-blur-sm px-2.5 py-1 rounded-full">
              <Camera className="w-3 h-3 text-white" />
              <span className="text-xs text-white">{photoIndex + 1}/{photos.length}</span>
            </div>
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setPhotoIndex((i) => (i - 1 + photos.length) % photos.length)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/40 hover:bg-black/60 rounded-full flex items-center justify-center text-white transition-colors"
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPhotoIndex((i) => (i + 1) % photos.length)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/40 hover:bg-black/60 rounded-full flex items-center justify-center text-white transition-colors"
                  aria-label="Next photo"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/70 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4">
              <h2 className="text-white text-xl sm:text-2xl font-semibold">
                {displayName || 'My Profile'}{age ? `, ${age}` : ''}
              </h2>
              {locationLine ? (
                <div className="flex items-center gap-1.5 mt-1.5">
                  <MapPin className="w-4 h-4 text-white/85" />
                  <span className="text-white/85 text-sm sm:text-base truncate">{locationLine}</span>
                </div>
              ) : null}
            </div>
          </>
        )}
      </div>
      {photos.length > 1 ? (
        <div className="flex gap-2 p-3">
          {photos.map((ph, i) => (
            <button
              key={ph.id || ph.url || i}
              type="button"
              onClick={() => setPhotoIndex(i)}
              className={`relative flex-1 rounded-lg overflow-hidden border-2 transition-colors ${
                i === photoIndex ? 'border-[#6B1428] dark:border-[#E8D5A3]' : 'border-transparent opacity-60 hover:opacity-100'
              }`}
              style={{ aspectRatio: '1' }}
            >
              <img src={ph.url} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
      {photos.length > 0 && photos.length < 4 ? (
        <div className="px-3 pb-3">
          <button
            type="button"
            onClick={onEditPhotos}
            className={`w-full min-h-[40px] rounded-xl text-sm font-semibold border border-dashed border-[#6B1428]/40 ${textBrand} ${hoverRow}`}
          >
            + Add more photos ({photos.length}/4)
          </button>
        </div>
      ) : null}
    </div>
  );
}

function StatsCard({ p, age }) {
  return (
    <div className={`${surfaceCard} rounded-2xl p-4 sm:p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]`}>
      <div className="grid grid-cols-3 divide-x divide-[#E5E7EB] dark:divide-[#2d3148] text-center mb-2">
        <div className="py-1.5">
          <p className={`text-base font-semibold ${textHeading}`}>{age ? `${age} yrs` : '—'}</p>
          <p className={`text-sm ${textBody} mt-1`}>Age</p>
        </div>
        <div className="py-1.5">
          <p className={`text-base font-semibold ${textHeading}`}>{p.height || '—'}</p>
          <p className={`text-sm ${textBody} mt-1`}>Height</p>
        </div>
        <div className="py-1.5">
          <p className={`text-base font-semibold ${textHeading}`}>{p.diet || '—'}</p>
          <p className={`text-sm ${textBody} mt-1`}>Diet</p>
        </div>
      </div>
      <div className="grid grid-cols-2 divide-x divide-[#E5E7EB] dark:divide-[#2d3148] text-center border-t border-[#E5E7EB] dark:border-[#2d3148] pt-2">
        <div className="py-1.5">
          <p className={`text-base font-semibold ${textHeading}`}>{p.complexion || '—'}</p>
          <p className={`text-sm ${textBody} mt-1`}>Complexion</p>
        </div>
        <div className="py-1.5">
          <p className={`text-base font-semibold ${textHeading}`}>{p.bloodGroup || '—'}</p>
          <p className={`text-sm ${textBody} mt-1`}>Blood Group</p>
        </div>
      </div>
    </div>
  );
}

function StatusBanner({ p, onEdit, onScrollContact }) {
  const owner = p.candidateUser || p.createdByUser || null;
  const emailVerified = Boolean(owner?.emailVerified);
  const phoneVerified = Boolean(owner?.phoneVerified || p.candidatePhoneVerified);
  const completion = computeMyProfileCompletion(p);
  const fullyVerified = completion >= 100 && emailVerified && phoneVerified;
  const needsEmail = Boolean(owner?.email || p.candidateEmail) && !emailVerified;
  const needsPhone = Boolean(owner?.phone || p.candidatePhone) && !phoneVerified;

  return (
    <div className={`${surfaceCard} rounded-2xl p-4 sm:p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]`}>
      <div className="flex items-center justify-between gap-2 mb-2">
        <p className={`text-sm font-semibold ${textHeading}`}>Profile strength</p>
        <span className={`text-sm font-bold ${textBrand}`}>{completion}%</span>
      </div>
      <div className="h-2 rounded-full bg-[#F3F4F6] dark:bg-[#2d3148] overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${completion}%`, background: PRIMARY_BTN_GRADIENT }} />
      </div>
      <p className={`text-sm ${textBody} mt-2`}>
        {fullyVerified
          ? 'Complete and verified — this is how matches see you.'
          : 'Finish sections and verify contact so families trust your profile.'}
      </p>
      <div className="flex flex-wrap gap-2 mt-3">
        {fullyVerified ? (
          <span className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-full text-sm font-medium bg-[#DCFCE7] text-[#166534]">
            <BadgeCheck className="w-4 h-4" /> Verified
          </span>
        ) : (
          <>
            {(needsEmail || needsPhone) && (
              <button
                type="button"
                onClick={onScrollContact}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-xl text-sm font-semibold border border-[#F59E0B]/50 bg-[#FFFBEB] text-[#B45309] hover:bg-[#FEF3C7]"
              >
                <ShieldAlert className="w-4 h-4" />
                {needsEmail && needsPhone ? 'Verify email & phone' : needsEmail ? 'Verify email' : 'Verify phone'}
              </button>
            )}
            {completion < 100 && (
              <button
                type="button"
                onClick={() => onEdit(completion < 40 ? 1 : 2)}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-xl text-sm font-semibold text-white"
                style={{ background: PRIMARY_BTN_GRADIENT }}
              >
                Complete profile
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   ProfileView — renders all DB-sourced sections
───────────────────────────────────────────────────────────────────────────── */
function ProfileView({ p, onEdit, onContactUpdated }) {
  const age = calcAge(p.candidateDateOfBirth);
  const owner = p.candidateUser || p.createdByUser || null;
  const contactEmail = owner?.email || p.candidateEmail || '';
  const contactPhone = owner?.phone || p.candidatePhone || '';
  const contactPhoneCc = owner?.phoneCountryCode || p.candidatePhoneCountryCode || '91';
  const emailVerified = Boolean(owner?.emailVerified);
  const phoneVerified = Boolean(owner?.phoneVerified || p.candidatePhoneVerified);
  const contactRef = useRef(null);

  /* map array values, replacing 'Other' with the freeform sibling */
  function mapArr(arr, other) {
    if (!arr || arr.length === 0) return [];
    return arr.map((v) => (v === 'Other' ? (other || v) : v));
  }

  const CATEGORY_LABELS = { KAKA: 'Kaka', MAMA: 'Mama', FUVA: 'Fuva', MAVSA: 'Mavsa', CUSTOM: 'Other Relatives' };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6 items-start">

      {/* Left column — mirrors ProfileViewScreen photo + stats */}
      <div className="lg:col-span-2 flex flex-col gap-4 sm:gap-5">
        <PhotoColumn p={p} age={age} onEditPhotos={() => onEdit(2)} />
        <StatsCard p={p} age={age} />
        <StatusBanner
          p={p}
          onEdit={onEdit}
          onScrollContact={() => contactRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
        />
      </div>

      {/* Right column — identity, contact, sections */}
      <div className="lg:col-span-3 flex flex-col gap-4 sm:gap-5">
        <div className={`${surfaceCard} rounded-2xl p-5 sm:p-6 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]`}>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className={`${textHeading} text-xl sm:text-2xl font-semibold`}>
                  {[p.candidateTitle !== 'Other' ? p.candidateTitle : p.candidateTitleOther, p.candidateFullName]
                    .filter(Boolean).join(' ') || 'My Profile'}
                </h2>
                {emailVerified && phoneVerified ? (
                  <div className="flex items-center gap-1.5 bg-[#22C55E15] px-2.5 py-1 rounded-full">
                    <CheckCircle className="w-4 h-4 text-[#22C55E]" />
                    <span className="text-sm font-medium text-[#22C55E]">Verified</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => contactRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                    className={`text-sm font-medium ${brandChip} px-2.5 py-1 rounded-full hover:opacity-90`}
                  >
                    Verify Profile
                  </button>
                )}
              </div>
              <div className={`flex items-center gap-2 mt-2 flex-wrap text-sm sm:text-base ${textBody}`}>
                <span>
                  {age ? `${age} yrs` : 'Age not set'}
                  {p.height ? ` • ${p.height}` : ''}
                  {p.candidateGender ? ` • ${p.candidateGender}` : ''}
                </span>
                {(p.currentCity || p.nativePlace) && (
                  <>
                    <span className="text-[#D1D5DB]">•</span>
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {formatFullLocation({
                        city: p.currentCity, cityOther: p.currentCityOther,
                        state: p.currentState, stateOther: p.currentStateOther,
                        country: p.currentCountry, countryOther: p.currentCountryOther,
                      }) || p.nativePlace}
                    </div>
                  </>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onEdit(1)}
              className="min-h-[44px] shrink-0 inline-flex items-center gap-2 px-4 rounded-xl text-sm font-semibold text-white"
              style={{ background: PRIMARY_BTN_GRADIENT }}
            >
              <Edit2 className="w-4 h-4" /> Edit Profile
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              p.maritalStatus && { icon: Heart, text: p.maritalStatus },
              p.occupation && { icon: Briefcase, text: p.occupation },
              p.educations?.[0] && {
                icon: GraduationCap,
                text: fmt(p.educations[0].degreeType, p.educations[0].degreeTypeOther)
                  || fmt(p.educations[0].level, p.educations[0].levelOther)
                  || 'Education',
              },
              p.community && { icon: Users, text: p.community },
            ].filter(Boolean).map((fact) => (
              <div
                key={fact.text}
                className={`flex items-center gap-2 ${softWell} px-3.5 py-2 rounded-full text-sm ${textHeading} border border-[#E8D5A340] dark:border-[#3d4460]`}
              >
                <fact.icon className={`w-4 h-4 ${textBrand} flex-shrink-0`} />
                <span className="font-medium">{fact.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div ref={contactRef}>
          <ContactUpdateCard
            email={contactEmail}
            phone={contactPhone}
            phoneCountryCode={contactPhoneCc}
            emailVerified={emailVerified}
            phoneVerified={phoneVerified}
            onUpdated={onContactUpdated}
          />
        </div>

      {/* ── About ── */}
      <Section
        title="About"
        step={1}
        icon={Heart}
        onEdit={onEdit}
        empty={!p.about && !p.maritalStatus && !p.gotra && !p.kuldevi && !p.motherTongue && !p.community && !p.nativePlace}
      >
        <div className="space-y-4">
          {p.about && (
            <p className="text-sm text-[#374151] dark:text-[#c8cade] leading-relaxed">{p.about}</p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <InfoRow label="Marital Status"       value={p.maritalStatus} />
            <InfoRow label="Mother Tongue"        value={fmt(p.motherTongue, p.motherTongueOther)} />
            <InfoRow label="Community"            value={p.community} />
            <InfoRow label="Religious Practice"   value={p.religiousPractice} />
            <InfoRow label="Gotra"                value={fmt(p.gotra, p.gotraOther)} />
            <InfoRow label="Kuldevi"              value={p.kuldevi} />
            <InfoRow label="Native Place"         value={p.nativePlace} />
            <InfoRow label="Current Residence" value={formatFullLocation({
              city: p.currentCity, cityOther: p.currentCityOther,
              state: p.currentState, stateOther: p.currentStateOther,
              country: p.currentCountry, countryOther: p.currentCountryOther,
            })} />
          </div>
          {p.expectations?.length > 0 && (
            <div>
              <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8] mb-1.5">Partner Preferences</p>
              <TagList items={mapArr(p.expectations, p.expectationsOther)} />
            </div>
          )}
          {p.expectationsOther && p.expectations?.includes('Other') === false && (
            <InfoRow label="Partner Preference (other)" value={p.expectationsOther} />
          )}
        </div>
      </Section>

      {/* ── Kundali / Horoscope ── */}
      <Section
        title="Kundali / Horoscope"
        step={1}
        icon={Star}
        onEdit={onEdit}
        empty={!p.rashi && !p.nakshatra && !p.manglik && !p.birthPlace && !p.birthTime && !p.birthName}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <InfoRow label="Rashi"            value={p.rashi} />
          <InfoRow label="Nakshatra"        value={p.nakshatra} />
          <InfoRow label="Manglik"          value={p.manglik} />
          <InfoRow label="Kundali Available" value={p.kundaliAvailable} />
          <InfoRow label="Birth Name"       value={p.birthName} />
          <InfoRow label="Birth Place"      value={p.birthPlace} />
          <InfoRow label="Birth Time"       value={p.birthTime} />
        </div>
      </Section>

      {/* ── Physical & Lifestyle ── */}
      <Section
        title="Physical & Lifestyle"
        step={2}
        icon={Activity}
        onEdit={onEdit}
        empty={!p.height && !p.complexion && !p.bloodGroup && !p.diet && !p.exercise && !p.hobbies?.length}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <InfoRow label="Height"     value={p.height} />
            <InfoRow label="Complexion" value={p.complexion} />
            <InfoRow label="Blood Group" value={p.bloodGroup} />
            <InfoRow label="Disability" value={fmt(p.disability, p.disabilityOther)} />
            <InfoRow label="Diet"       value={p.diet} />
            <InfoRow label="Exercise"   value={p.exercise} />
            <InfoRow label="Smoking"    value={p.smoking} />
            <InfoRow label="Drinking"   value={p.drinking} />
          </div>
          {[
            { label: 'Hobbies',             items: p.hobbies,       other: null },
            { label: 'Languages Known',     items: p.languagesKnown, other: p.languagesKnownOther },
            { label: 'Favourite Cuisine',   items: p.favCuisine,    other: p.favCuisineOther },
            { label: 'Favourite Music',     items: p.favMusic,      other: p.favMusicOther },
            { label: 'Sports & Fitness',    items: p.favSports,     other: p.favSportsOther },
            { label: 'Favourite Movies',    items: p.favMovies,     other: p.favMoviesOther },
            { label: 'Travel Preferences',  items: p.favTravel,     other: p.favTravelOther },
          ].filter(({ items }) => items?.length > 0).map(({ label, items, other }) => (
            <div key={label}>
              <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8] mb-1.5">{label}</p>
              <TagList items={mapArr(items, other)} />
            </div>
          ))}
        </div>
      </Section>

      {/* ── Education ── */}
      {p.educations?.length > 0 && (
        <Section title="Education" step={3} icon={GraduationCap} onEdit={onEdit}>
          <div className="space-y-2">
            {p.educations.map((edu, i) => (
              <div key={i} className="flex gap-3 p-3 bg-[#F8F9FB] dark:bg-[#252840] rounded-xl">
                <div className="w-8 h-8 rounded-lg bg-[#6B1428]/10 flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-4 h-4 text-[#6B1428]" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">
                    {[fmt(edu.degreeType, edu.degreeTypeOther), edu.fieldOfStudy].filter(Boolean).join(' — ') || fmt(edu.level, edu.levelOther)}
                  </p>
                  {edu.collegeName && (
                    <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">
                      {edu.collegeName}{formatFullLocation({
                        city: edu.collegeCity, cityOther: edu.collegeCityOther,
                        state: edu.collegeState, stateOther: edu.collegeStateOther,
                        country: edu.collegeCountry, countryOther: edu.collegeCountryOther,
                      }) ? `, ${formatFullLocation({
                        city: edu.collegeCity, cityOther: edu.collegeCityOther,
                        state: edu.collegeState, stateOther: edu.collegeStateOther,
                        country: edu.collegeCountry, countryOther: edu.collegeCountryOther,
                      })}` : ''}
                    </p>
                  )}
                  {edu.cgpa && <p className="text-xs text-[#9CA3AF]">CGPA / %: {edu.cgpa}</p>}
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* ── Career ── */}
      <Section
        title="Career"
        step={3}
        icon={Briefcase}
        onEdit={onEdit}
        empty={!p.employmentStatus && !p.employments?.length && !p.businesses?.length && !p.incomeSources?.length}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <InfoRow label="Employment Status" value={p.employmentStatus} />
            <InfoRow label="Occupation"        value={p.occupation} />
            <InfoRow label="Annual Income"     value={formatMoney(p.annualIncome, p.annualIncomeCurrency)} />
            <InfoRow label="Work Location"     value={formatFullLocation({
              city: p.workCity, cityOther: p.workCityOther,
              state: p.workState, stateOther: p.workStateOther,
              country: p.workCountry, countryOther: p.workCountryOther,
            })} />
            <InfoRow label="Work Type"         value={p.workType} />
            {p.leaveDays && (
              <InfoRow label="Leave Days" value={Array.isArray(p.leaveDays) ? p.leaveDays.join(', ') : p.leaveDays} />
            )}
            {p.leaveDaysCustom?.length > 0 && (
              <InfoRow label="Custom Leave Days" value={p.leaveDaysCustom.join(', ')} />
            )}
            {p.studentCourse && <InfoRow label="Course"                value={p.studentCourse} />}
            {p.expectedYear  && <InfoRow label="Expected Graduation"   value={p.expectedYear} />}
            {p.notWorkingReason && <InfoRow label="Reason not working" value={p.notWorkingReason} />}
          </div>

          {p.employments?.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-[#F3F4F6] dark:border-[#2d3148]">
              <p className="text-xs font-semibold text-[#6B7280] dark:text-[#8b8fa8] uppercase tracking-wide">Employment History</p>
              {p.employments.map((emp, i) => (
                <div key={i} className="flex gap-3 p-3 bg-[#F8F9FB] dark:bg-[#252840] rounded-xl">
                  <div>
                    <p className="text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">{emp.designation || '—'}</p>
                    <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">
                      {emp.companyName}{formatFullLocation({
                        city: emp.workCity, cityOther: emp.workCityOther,
                        state: emp.workState, stateOther: emp.workStateOther,
                        country: emp.workCountry, countryOther: emp.workCountryOther,
                      }) ? `, ${formatFullLocation({
                        city: emp.workCity, cityOther: emp.workCityOther,
                        state: emp.workState, stateOther: emp.workStateOther,
                        country: emp.workCountry, countryOther: emp.workCountryOther,
                      })}` : ''}
                    </p>
                    {emp.annualIncome && <p className="text-xs text-[#9CA3AF]">{formatMoney(emp.annualIncome, emp.annualIncomeCurrency)}</p>}
                    {emp.isCurrent && (
                      <span className="text-xs text-[#22C55E] font-medium">Current</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {p.businesses?.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-[#F3F4F6] dark:border-[#2d3148]">
              <p className="text-xs font-semibold text-[#6B7280] dark:text-[#8b8fa8] uppercase tracking-wide">Business</p>
              {p.businesses.map((biz, i) => (
                <div key={i} className="p-3 bg-[#F8F9FB] dark:bg-[#252840] rounded-xl">
                  <p className="text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">{biz.businessName || '—'}</p>
                  {biz.businessType && (
                    <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">
                      {biz.businessType}{biz.businessNature ? ` · ${biz.businessNature}` : ''}
                    </p>
                  )}
                  {biz.annualTurnover && <p className="text-xs text-[#9CA3AF]">Turnover: {formatMoney(biz.annualTurnover, biz.annualTurnoverCurrency)}</p>}
                  {biz.employeeCount  && <p className="text-xs text-[#9CA3AF]">Employees: {biz.employeeCount}</p>}
                  {biz.isCurrent && <span className="text-xs text-[#22C55E] font-medium">Current</span>}
                </div>
              ))}
            </div>
          )}

          {p.incomeSources?.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-[#F3F4F6] dark:border-[#2d3148]">
              <p className="text-xs font-semibold text-[#6B7280] dark:text-[#8b8fa8] uppercase tracking-wide">Other Income Sources</p>
              {p.incomeSources.map((src, i) => (
                <div key={i} className="flex justify-between items-center p-3 bg-[#F8F9FB] dark:bg-[#252840] rounded-xl">
                  <p className="text-sm text-[#374151] dark:text-[#c8cade]">
                    {src.source === 'Other' ? (src.sourceOther || src.source) : src.source}
                  </p>
                  {src.amount && <p className="text-sm font-semibold text-[#6B1428]">{formatMoney(src.amount, src.amountCurrency)}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </Section>

      {/* ── Family Background ── */}
      <Section
        title="Family Background"
        step={4}
        icon={Home}
        onEdit={onEdit}
        empty={!p.fatherName && !p.motherName && !p.familyType}
      >
        <div className="space-y-4">
          {p.familyType && <InfoRow label="Family Type" value={p.familyType} />}

          {(p.fatherName || p.fatherOccupation) && (
            <div>
              <p className="text-xs font-semibold text-[#6B7280] dark:text-[#8b8fa8] uppercase tracking-wide mb-2">Father</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <InfoRow label="Name"       value={[p.fatherTitle, p.fatherName].filter(Boolean).join(' ')} />
                <InfoRow label="Occupation" value={p.fatherOccupation} />
                <InfoRow label="City"       value={p.fatherCity} />
                <InfoRow label="Mobile"     value={p.fatherMobile} />
              </div>
            </div>
          )}

          {(p.motherName || p.motherOccupation) && (
            <div>
              <p className="text-xs font-semibold text-[#6B7280] dark:text-[#8b8fa8] uppercase tracking-wide mb-2">Mother</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <InfoRow label="Name"       value={[p.motherTitle, p.motherName].filter(Boolean).join(' ')} />
                <InfoRow label="Occupation" value={p.motherOccupation} />
                <InfoRow label="City"       value={p.motherCity} />
                <InfoRow label="Mobile"     value={p.motherMobile} />
              </div>
            </div>
          )}

          {(p.paternalGrandName || p.paternalGrandmotherName) && (
            <div>
              <p className="text-xs font-semibold text-[#6B7280] dark:text-[#8b8fa8] uppercase tracking-wide mb-2">Paternal Grandparents</p>
              <div className="space-y-3">
                {p.paternalGrandName && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <InfoRow label="Grandfather" value={formatPersonName(p.paternalGrandTitle, p.paternalGrandName, p.paternalGrandIsDeceased)} />
                    <InfoRow label="Occupation" value={p.paternalGrandOccupation} />
                    <InfoRow label="City" value={p.paternalGrandCity} />
                    {!p.paternalGrandIsDeceased && <InfoRow label="Mobile" value={p.paternalGrandMobile} />}
                  </div>
                )}
                {p.paternalGrandmotherName && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <InfoRow label="Grandmother" value={formatPersonName(p.paternalGrandmotherTitle, p.paternalGrandmotherName, p.paternalGrandmotherIsDeceased)} />
                    <InfoRow label="Occupation" value={p.paternalGrandmotherOccupation} />
                    <InfoRow label="City" value={p.paternalGrandmotherCity} />
                    {!p.paternalGrandmotherIsDeceased && <InfoRow label="Mobile" value={p.paternalGrandmotherMobile} />}
                  </div>
                )}
              </div>
            </div>
          )}

          {(p.maternalGrandName || p.maternalGrandmotherName) && (
            <div>
              <p className="text-xs font-semibold text-[#6B7280] dark:text-[#8b8fa8] uppercase tracking-wide mb-2">Maternal Grandparents</p>
              <div className="space-y-3">
                {p.maternalGrandName && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <InfoRow label="Grandfather" value={formatPersonName(p.maternalGrandTitle, p.maternalGrandName, p.maternalGrandIsDeceased)} />
                    <InfoRow label="Occupation" value={p.maternalGrandOccupation} />
                    <InfoRow label="City" value={p.maternalGrandCity} />
                    {!p.maternalGrandIsDeceased && <InfoRow label="Mobile" value={p.maternalGrandMobile} />}
                  </div>
                )}
                {p.maternalGrandmotherName && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <InfoRow label="Grandmother" value={formatPersonName(p.maternalGrandmotherTitle, p.maternalGrandmotherName, p.maternalGrandmotherIsDeceased)} />
                    <InfoRow label="Occupation" value={p.maternalGrandmotherOccupation} />
                    <InfoRow label="City" value={p.maternalGrandmotherCity} />
                    {!p.maternalGrandmotherIsDeceased && <InfoRow label="Mobile" value={p.maternalGrandmotherMobile} />}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </Section>

      {/* ── Siblings ── */}
      {p.siblings?.length > 0 && (
        <Section title="Siblings" step={4} icon={Users} onEdit={onEdit}>
          <div className="space-y-3">
            {p.siblings.map((sib, i) => (
              <div key={i} className="p-4 bg-[#F8F9FB] dark:bg-[#252840] rounded-xl">
                <div className="flex items-start justify-between mb-1">
                  <div>
                    <p className="text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">
                      {[sib.title, sib.name].filter(Boolean).join(' ') || sib.type}
                    </p>
                    <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">
                      {sib.type}{sib.occupation ? ` · ${sib.occupation}` : ''}{sib.city ? ` · ${sib.city}` : ''}
                    </p>
                    {sib.education && <p className="text-xs text-[#9CA3AF]">{sib.education}</p>}
                  </div>
                  {sib.isMarried && (
                    <span className="text-xs px-2 py-0.5 bg-[#F0FDF4] text-[#22C55E] rounded-full font-medium flex-shrink-0">Married</span>
                  )}
                </div>
                {sib.isMarried && sib.spouseName && (
                  <div className="mt-2 pt-2 border-t border-[#E5E7EB] dark:border-[#3a3d5c] space-y-0.5">
                    <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">
                      Spouse: {[sib.spouseTitle, sib.spouseName].filter(Boolean).join(' ')}{sib.spouseOccupation ? ` · ${sib.spouseOccupation}` : ''}
                    </p>
                    {sib.filName && (
                      <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">
                        FIL: {[sib.filTitle, sib.filName].filter(Boolean).join(' ')}{sib.filOccupation ? ` · ${sib.filOccupation}` : ''}{sib.filCity ? `, ${sib.filCity}` : ''}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* ── Relatives ── */}
      {p.relatives?.length > 0 && (
        <Section title="Relatives" step={4} icon={Users} onEdit={onEdit}>
          {(() => {
            const grouped = p.relatives.reduce((acc, r) => {
              if (!acc[r.category]) acc[r.category] = [];
              acc[r.category].push(r);
              return acc;
            }, {});
            return (
              <div className="space-y-4">
                {Object.entries(grouped).map(([cat, list]) => (
                  <div key={cat}>
                    <p className="text-xs font-semibold text-[#6B7280] dark:text-[#8b8fa8] uppercase tracking-wide mb-2">
                      {CATEGORY_LABELS[cat] || cat}
                    </p>
                    <div className="space-y-1.5">
                      {list.map((rel, i) => (
                        <div key={i} className="p-3 bg-[#F8F9FB] dark:bg-[#252840] rounded-xl">
                          <p className="text-sm font-medium text-[#1A1A1A] dark:text-[#e8e9f3]">
                            {[rel.title, rel.name].filter(Boolean).join(' ') || '—'}
                          </p>
                          <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">
                            {rel.occupation}{rel.city ? ` · ${rel.city}` : ''}
                            {rel.customRelation ? ` (${rel.customRelation})` : ''}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </Section>
      )}

      {/* ── Addresses ── */}
      {p.addresses?.length > 0 && (
        <Section title="Addresses" step={4} icon={MapPin} onEdit={onEdit}>
          <div className="space-y-2">
            {p.addresses.map((addr, i) => (
              <div key={i} className={`p-3 rounded-xl ${softWell}`}>
                {addr.label && <p className={`text-xs font-semibold ${textBrand} mb-0.5`}>{addr.label}</p>}
                <p className={`text-sm ${textValue}`}>
                  {[addr.line1, addr.city, addr.state, addr.pincode].filter(Boolean).join(', ')}
                </p>
              </div>
            ))}
          </div>
        </Section>
      )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Main screen
───────────────────────────────────────────────────────────────────────────── */
export function ViewProfileScreen() {
  const navigate            = useNavigate();
  const { user }            = useAuthContext();

  const [profile,        setProfile]        = useState(null);
  const [loading,        setLoading]        = useState(true);
  const [error,          setError]          = useState(null);
  const [showLogout,     setShowLogout]     = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);

  /* Fetch the authenticated user's own profile */
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    getMyProfile()
      .then((data) => { if (!cancelled) setProfile(data); })
      .catch((err) => { if (!cancelled) setError(err?.response?.data?.message || 'Failed to load profile'); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, []);

  /* Close profile dropdown on outside click */
  useEffect(() => {
    const handler = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const goToEdit = (step) => {
    const n = Number(step);
    if (Number.isInteger(n) && n >= 1 && n <= 4) {
      navigate(`/profile/me/edit?step=${n}`);
      return;
    }
    navigate('/profile/me/edit');
  };

  /* Display name for header avatar */
  const displayName  = user?.fullName || 'My Account';
  const displayEmail = user?.email    || '';
  const initials     = displayName.trim()[0]?.toUpperCase() || 'A';

  return (
    <div className="flex h-screen bg-[#F8F9FB] dark:bg-[#0f1117] overflow-hidden">

      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* ── Header ── */}
        <header className="bg-white dark:bg-[#1c1f2e] border-b border-[#E5E7EB] dark:border-[#2d3148] px-4 sm:px-6 h-[57px] box-border flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => navigate(-1)} className="lg:hidden text-[#6B7280] hover:text-[#1A1A1A]">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h1 className="text-[#1A1A1A] dark:text-[#e8e9f3] font-semibold text-base sm:text-xl truncate">My Profile</h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => goToEdit()}
              className="min-h-[44px] flex items-center gap-2 text-sm font-semibold text-white px-4 py-2 rounded-xl hover:opacity-90 transition-opacity"
              style={{ background: BRAND }}
            >
              <Edit2 className="w-4 h-4" /> Edit Profile
            </button>
            <NavbarUtils />

            {/* Avatar / profile dropdown */}
            <div className="hidden sm:flex items-center pl-3 border-l border-[#E5E7EB] dark:border-[#2d3148] relative" ref={profileMenuRef}>
              <button
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
              >
                <HeaderUserAvatar initials={initials} />
                <div className="text-left leading-tight">
                  <p className="text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">{displayName}</p>
                  <p className="text-xs text-[#7A5C20] dark:text-[#8b8fa8]">{formatUserRoleLabel(user?.role)}</p>
                </div>
              </button>
              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-52 bg-white dark:bg-[#1c1f2e] border border-[#E5E7EB] dark:border-[#2d3148] rounded-2xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden z-40"
                  >
                    <div className="px-4 py-3 border-b border-[#E5E7EB] dark:border-[#2d3148]">
                      <p className="text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">{displayName}</p>
                      <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">{displayEmail}</p>
                    </div>
                    <div className="py-1">
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/profile/me/view'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] dark:text-[#e8e9f3] hover:bg-[#F8F9FB] dark:hover:bg-[#252840] transition-colors"
                      >
                        <User className="w-4 h-4 text-[#6B7280] dark:text-[#8b8fa8]" />
                        View Profile
                      </button>
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/settings'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] dark:text-[#e8e9f3] hover:bg-[#F8F9FB] dark:hover:bg-[#252840] transition-colors"
                      >
                        <Settings className="w-4 h-4 text-[#6B7280] dark:text-[#8b8fa8]" />
                        Settings
                      </button>
                    </div>
                    <div className="border-t border-[#E5E7EB] dark:border-[#2d3148] py-1">
                      <button
                        onClick={() => { setProfileMenuOpen(false); setShowLogout(true); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Log Out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* ── Content ── */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-6 pb-24 lg:pb-6">

          {loading && (
            <div className="flex flex-col items-center justify-center py-24 gap-3">
              <div className="w-10 h-10 rounded-full border-4 border-[#6B1428] border-t-transparent animate-spin" />
              <p className={`text-sm ${textMuted}`}>Loading your profile…</p>
            </div>
          )}

          {!loading && error && (
            <div className="flex flex-col items-center justify-center py-24 gap-4">
              <p className="text-sm text-[#EF4444]">{error}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className={`min-h-[44px] text-sm font-semibold ${textBrand} underline`}
              >
                Retry
              </button>
            </div>
          )}

          {!loading && !error && profile && (
            <ProfileView
              p={profile}
              onEdit={goToEdit}
              onContactUpdated={() => {
                getMyProfile()
                  .then((data) => setProfile(data))
                  .catch(() => {});
              }}
            />
          )}
        </main>
      </div>

      <AppNavbar />

      {/* Logout confirmation modal */}
      <AnimatePresence>
        {showLogout && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-[#1c1f2e] rounded-2xl p-6 w-80 mx-4 shadow-2xl"
            >
              <div className="flex items-start justify-between mb-4">
                <h3 className="text-base font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">Log Out?</h3>
                <button onClick={() => setShowLogout(false)} className="text-[#9CA3AF] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3]">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-[#6B7280] dark:text-[#8b8fa8] mb-5">Are you sure you want to log out?</p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowLogout(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] text-sm font-medium text-[#374151] dark:text-[#c8cade] hover:bg-[#F8F9FB] dark:hover:bg-[#252840] transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => { navigate('/login'); }}
                  className="flex-1 py-2.5 rounded-xl bg-[#EF4444] text-white text-sm font-medium hover:bg-[#DC2626] transition-colors"
                >
                  Log Out
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}


