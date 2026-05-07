import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import {
  Heart, Users, Briefcase, Home, ChevronLeft,
  Settings, Edit2, LogOut, User, X,
  Star, MapPin, Phone, Mail, Activity,
  BookOpen, GraduationCap,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils } from '../common/navbar';
import { useAuthContext } from '../../context/AuthContext';
import { getMyProfile } from '../../services/profileService';

/* ─────────────────────────────────────────────────────────────────────────────
   Helpers
───────────────────────────────────────────────────────────────────────────── */
function calcAge(dob) {
  if (!dob) return null;
  const diff = Date.now() - new Date(dob).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
}

function fmt(val, other) {
  if (!val) return null;
  return val === 'Other' ? (other || val) : val;
}

/* ─────────────────────────────────────────────────────────────────────────────
   Reusable display primitives
───────────────────────────────────────────────────────────────────────────── */
function InfoRow({ label, value }) {
  if (!value) return null;
  return (
    <div>
      <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8] mb-0.5">{label}</p>
      <p className="text-sm font-medium text-[#1A1A1A] dark:text-[#e8e9f3] leading-snug">{value}</p>
    </div>
  );
}

function TagList({ items }) {
  if (!items || items.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item, i) => (
        <span key={i} className="text-xs px-2.5 py-1 bg-[#F5F3FF] dark:bg-[#252840] text-[#6C5CE7] rounded-full font-medium">
          {item}
        </span>
      ))}
    </div>
  );
}

function Section({ title, step, icon: Icon, onEdit, empty, children }) {
  return (
    <div className="bg-white dark:bg-[#1c1f2e] rounded-2xl p-5 sm:p-6 shadow-[0_4px_24px_rgba(0,0,0,0.06)]">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#F3F4F6] dark:border-[#2d3148]">
        <div className="flex items-center gap-2">
          {Icon && <Icon className="w-4 h-4 text-[#6C5CE7]" />}
          <h3 className="text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">{title}</h3>
        </div>
        <button
          onClick={() => onEdit(step)}
          className="flex items-center gap-1.5 text-xs text-[#6C5CE7] font-medium hover:underline"
        >
          <Edit2 className="w-3 h-3" /> Edit
        </button>
      </div>
      {empty ? (
        <p className="text-xs text-[#9CA3AF] dark:text-[#8b8fa8]">No details added yet. Tap Edit to fill in.</p>
      ) : (
        children
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   ProfileView — renders all DB-sourced sections
───────────────────────────────────────────────────────────────────────────── */
function ProfileView({ p, onEdit }) {
  const age = calcAge(p.candidateDateOfBirth);

  /* map array values, replacing 'Other' with the freeform sibling */
  function mapArr(arr, other) {
    if (!arr || arr.length === 0) return [];
    return arr.map((v) => (v === 'Other' ? (other || v) : v));
  }

  const CATEGORY_LABELS = { KAKA: 'Kaka', MAMA: 'Mama', FUVA: 'Fuva', MAVSA: 'Mavsa', CUSTOM: 'Other Relatives' };

  return (
    <div className="space-y-4">

      {/* ── Identity card ── */}
      <div className="bg-white dark:bg-[#1c1f2e] rounded-2xl p-5 sm:p-6 shadow-[0_4px_24px_rgba(0,0,0,0.06)]">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] flex items-center justify-center text-white text-2xl font-bold flex-shrink-0">
            {(p.candidateFullName || '?')[0].toUpperCase()}
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#1A1A1A] dark:text-[#e8e9f3]">
              {[p.candidateTitle !== 'Other' ? p.candidateTitle : p.candidateTitleOther, p.candidateFullName]
                .filter(Boolean).join(' ')}
            </h2>
            <div className="flex flex-wrap gap-2 mt-1">
              {p.candidateGender && (
                <span className="text-xs px-2 py-0.5 bg-[#F3F4F6] dark:bg-[#252840] text-[#6B7280] dark:text-[#8b8fa8] rounded-full">
                  {p.candidateGender}
                </span>
              )}
              {age && (
                <span className="text-xs px-2 py-0.5 bg-[#F3F4F6] dark:bg-[#252840] text-[#6B7280] dark:text-[#8b8fa8] rounded-full">
                  {age} yrs
                </span>
              )}
              {p.currentCity && (
                <span className="text-xs px-2 py-0.5 bg-[#F3F4F6] dark:bg-[#252840] text-[#6B7280] dark:text-[#8b8fa8] rounded-full flex items-center gap-1">
                  <MapPin className="w-2.5 h-2.5" />{p.currentCity}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {p.candidateEmail && (
            <div className="flex items-center gap-2 text-sm text-[#6B7280] dark:text-[#8b8fa8]">
              <Mail className="w-3.5 h-3.5 flex-shrink-0" /><span>{p.candidateEmail}</span>
            </div>
          )}
          {p.candidatePhone && (
            <div className="flex items-center gap-2 text-sm text-[#6B7280] dark:text-[#8b8fa8]">
              <Phone className="w-3.5 h-3.5 flex-shrink-0" /><span>{p.candidatePhone}</span>
            </div>
          )}
        </div>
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
            <InfoRow label="Current City"         value={p.currentCity} />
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
                <div className="w-8 h-8 rounded-lg bg-[#6C5CE7]/10 flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-4 h-4 text-[#6C5CE7]" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">
                    {[fmt(edu.degreeType, edu.degreeTypeOther), edu.fieldOfStudy].filter(Boolean).join(' — ') || fmt(edu.level, edu.levelOther)}
                  </p>
                  {edu.collegeName && (
                    <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">
                      {edu.collegeName}{edu.collegeCity ? `, ${edu.collegeCity}` : ''}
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
            <InfoRow label="Annual Income"     value={p.annualIncome} />
            <InfoRow label="Work City"         value={p.workCity} />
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
                      {emp.companyName}{emp.workCity ? `, ${emp.workCity}` : ''}
                    </p>
                    {emp.annualIncome && <p className="text-xs text-[#9CA3AF]">{emp.annualIncome}</p>}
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
                  {biz.annualTurnover && <p className="text-xs text-[#9CA3AF]">Turnover: {biz.annualTurnover}</p>}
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
                  {src.amount && <p className="text-sm font-semibold text-[#6C5CE7]">{src.amount}</p>}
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

          {p.paternalGrandName && (
            <div>
              <p className="text-xs font-semibold text-[#6B7280] dark:text-[#8b8fa8] uppercase tracking-wide mb-2">Paternal Grandparents</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <InfoRow label="Name"       value={[p.paternalGrandTitle, p.paternalGrandName].filter(Boolean).join(' ')} />
                <InfoRow label="Occupation" value={p.paternalGrandOccupation} />
                <InfoRow label="City"       value={p.paternalGrandCity} />
                <InfoRow label="Mobile"     value={p.paternalGrandMobile} />
              </div>
            </div>
          )}

          {p.maternalGrandName && (
            <div>
              <p className="text-xs font-semibold text-[#6B7280] dark:text-[#8b8fa8] uppercase tracking-wide mb-2">Maternal Grandparents</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <InfoRow label="Name"       value={[p.maternalGrandTitle, p.maternalGrandName].filter(Boolean).join(' ')} />
                <InfoRow label="Occupation" value={p.maternalGrandOccupation} />
                <InfoRow label="City"       value={p.maternalGrandCity} />
                <InfoRow label="Mobile"     value={p.maternalGrandMobile} />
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
              <div key={i} className="p-3 bg-[#F8F9FB] dark:bg-[#252840] rounded-xl">
                {addr.label && <p className="text-xs font-semibold text-[#6C5CE7] mb-0.5">{addr.label}</p>}
                <p className="text-sm text-[#1A1A1A] dark:text-[#e8e9f3]">
                  {[addr.line1, addr.city, addr.state, addr.pincode].filter(Boolean).join(', ')}
                </p>
              </div>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Section nav steps (left sidebar on desktop)
───────────────────────────────────────────────────────────────────────────── */
const STEPS = [
  { id: 1, label: 'About',    icon: Heart,     desc: 'About & cultural' },
  { id: 2, label: 'Personal', icon: Users,     desc: 'Physical & lifestyle' },
  { id: 3, label: 'Career',   icon: Briefcase, desc: 'Education & career' },
  { id: 4, label: 'Family',   icon: Home,      desc: 'Family background' },
];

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

  const goToEdit = () => navigate('/profile/me/edit');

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
        <header className="bg-white dark:bg-[#1c1f2e] border-b border-[#E5E7EB] dark:border-[#2d3148] px-4 sm:px-6 py-5 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3 sm:gap-4">
            <button onClick={() => navigate('/home')} className="hidden lg:flex items-center justify-center w-9 h-9 bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] rounded-xl flex-shrink-0">
              <Heart className="w-5 h-5 text-white fill-white" />
            </button>
            <button onClick={() => navigate(-1)} className="lg:hidden text-[#6B7280] hover:text-[#1A1A1A]">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h1 className="text-[#1A1A1A] dark:text-[#e8e9f3] font-semibold text-base sm:text-xl">My Profile</h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={goToEdit}
              className="flex items-center gap-2 text-sm font-medium text-[#6C5CE7] px-4 py-2 rounded-xl border border-[#6C5CE7] hover:bg-[#F5F3FF] dark:hover:bg-[#2d3148] transition-colors"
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
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                  {initials}
                </div>
                <div className="text-left leading-tight">
                  <p className="text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">{displayName}</p>
                  <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">{user?.role || ''}</p>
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
        <main className="flex-1 overflow-y-auto px-3 pt-4 sm:px-6 sm:pt-6 pb-24 lg:pb-8">

          {loading && (
            <div className="flex flex-col items-center justify-center py-24 gap-3">
              <div className="w-10 h-10 rounded-full border-4 border-[#6C5CE7] border-t-transparent animate-spin" />
              <p className="text-sm text-[#6B7280] dark:text-[#8b8fa8]">Loading your profile…</p>
            </div>
          )}

          {!loading && error && (
            <div className="flex flex-col items-center justify-center py-24 gap-4">
              <p className="text-sm text-[#EF4444]">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="text-sm text-[#6C5CE7] underline"
              >
                Retry
              </button>
            </div>
          )}

          {!loading && !error && profile && (
            <div className="flex gap-5 lg:gap-6 items-start">
              {/* Desktop section nav sidebar */}
              <div className="hidden lg:block w-56 flex-shrink-0">
                <div className="bg-white dark:bg-[#1c1f2e] rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.06)] overflow-hidden">
                  {STEPS.map((s) => (
                    <button
                      key={s.id}
                      onClick={goToEdit}
                      className="w-full flex items-center gap-3 px-4 py-3.5 text-left border-b border-[#F3F4F6] dark:border-[#2d3148] last:border-0 hover:bg-[#F8F9FB] dark:hover:bg-[#252840] transition-colors"
                    >
                      <div className="w-8 h-8 rounded-xl bg-[#F3F4F6] dark:bg-[#252840] flex items-center justify-center flex-shrink-0">
                        <s.icon className="w-4 h-4 text-[#6B7280] dark:text-[#8b8fa8]" />
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-semibold text-[#374151] dark:text-[#c8cade]">{s.label}</p>
                        <p className="text-xs text-[#9CA3AF] dark:text-[#8b8fa8]">{s.desc}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Profile content */}
              <div className="flex-1 min-w-0">
                <ProfileView p={profile} onEdit={goToEdit} />
              </div>
            </div>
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


