import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import {
  Heart, Users, Briefcase, Home, ChevronLeft,
  Settings, Edit2,
  LogOut, User, X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils } from '../common/navbar';

/* ─────────────────────────────────────────────────────────────────────────────
   Constants
───────────────────────────────────────────────────────────────────────────── */
const STEPS = [
  { id: 1, label: 'About',    icon: Heart,     desc: 'About yourself' },
  { id: 2, label: 'Personal', icon: Users,     desc: 'Personal details' },
  { id: 3, label: 'Career',   icon: Briefcase, desc: 'Education & career' },
  { id: 4, label: 'Family',   icon: Home,      desc: 'Family background' },
];

/* ─────────────────────────────────────────────────────────────────────────────
   Profile view content
───────────────────────────────────────────────────────────────────────────── */
function ProfileView({ formData, onEdit }) {
  const f = formData;

  function Section({ title, step, children }) {
    return (
      <div className="bg-white dark:bg-[#1c1f2e] rounded-2xl p-6 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.06)]">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold text-[#1A1A1A] dark:text-[#e8e9f3]">{title}</h3>
          <button
            onClick={() => onEdit(step)}
            className="flex items-center gap-1.5 text-sm text-[#6C5CE7] font-medium hover:underline"
          >
            <Edit2 className="w-3.5 h-3.5" /> Edit
          </button>
        </div>
        {children}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* About */}
      <Section title="About You" step={1}>
        {(f.about || f.maritalStatus || f.height || f.gotra || f.kuldevi || f.motherTongue || f.expectations?.length > 0) ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {f.about && (
              <div className="sm:col-span-2">
                <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">About</p>
                <p className="font-medium text-[#1A1A1A] dark:text-[#e8e9f3] mt-0.5 leading-relaxed">{f.about}</p>
              </div>
            )}
            {f.maritalStatus && <div><p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">Marital Status</p><p className="font-medium text-[#1A1A1A] dark:text-[#e8e9f3] mt-0.5">{f.maritalStatus}</p></div>}
            {f.height && <div><p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">Height</p><p className="font-medium text-[#1A1A1A] dark:text-[#e8e9f3] mt-0.5">{f.height}</p></div>}
            {f.gotra && <div><p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">Gotra</p><p className="font-medium text-[#1A1A1A] dark:text-[#e8e9f3] mt-0.5">{f.gotra === 'Other' ? f.gotraOther : f.gotra}</p></div>}
            {f.kuldevi && <div><p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">Kuldevi</p><p className="font-medium text-[#1A1A1A] dark:text-[#e8e9f3] mt-0.5">{f.kuldevi === 'Other' ? f.kuldeviOther : f.kuldevi}</p></div>}
            {f.motherTongue && <div><p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">Mother Tongue</p><p className="font-medium text-[#1A1A1A] dark:text-[#e8e9f3] mt-0.5">{f.motherTongue}</p></div>}
            {f.expectations?.length > 0 && (
              <div>
                <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">Partner Preference</p>
                <p className="font-medium text-[#1A1A1A] dark:text-[#e8e9f3] mt-0.5">
                  {f.expectations[0] === 'Other' ? f.expectationsOther : f.expectations[0]}
                </p>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-[#9CA3AF] dark:text-[#8b8fa8]">No information added yet. Tap Edit to fill in your details.</p>
        )}
      </Section>

      {/* Personal — placeholder */}
      <Section title="Personal Details" step={2}>
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#F5F3FF] flex items-center justify-center flex-shrink-0">
            <Users className="w-5 h-5 text-[#6C5CE7]" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-[#1A1A1A] dark:text-[#e8e9f3] mb-0.5">Physical &amp; Lifestyle</p>
            <p className="text-xs text-[#9CA3AF] dark:text-[#8b8fa8]">Height, complexion, diet preferences, hobbies &amp; kundali details</p>
          </div>
          <button
            onClick={() => onEdit(2)}
            className="self-start sm:self-auto text-xs font-semibold text-[#6C5CE7] px-4 py-2 rounded-xl border border-[#6C5CE7] hover:bg-[#F5F3FF] transition-colors whitespace-nowrap"
          >
            + Add Details
          </button>
        </div>
      </Section>

      {/* Career — placeholder */}
      <Section title="Career &amp; Education" step={3}>
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#F5F3FF] flex items-center justify-center flex-shrink-0">
            <Briefcase className="w-5 h-5 text-[#6C5CE7]" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-[#1A1A1A] dark:text-[#e8e9f3] mb-0.5">Education &amp; Employment</p>
            <p className="text-xs text-[#9CA3AF] dark:text-[#8b8fa8]">Qualification, occupation, company &amp; annual income</p>
          </div>
          <button
            onClick={() => onEdit(3)}
            className="self-start sm:self-auto text-xs font-semibold text-[#6C5CE7] px-4 py-2 rounded-xl border border-[#6C5CE7] hover:bg-[#F5F3FF] transition-colors whitespace-nowrap"
          >
            + Add Details
          </button>
        </div>
      </Section>

      {/* Family — placeholder */}
      <Section title="Family Background" step={4}>
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#F5F3FF] flex items-center justify-center flex-shrink-0">
            <Home className="w-5 h-5 text-[#6C5CE7]" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-[#1A1A1A] dark:text-[#e8e9f3] mb-0.5">Parents &amp; Siblings</p>
            <p className="text-xs text-[#9CA3AF] dark:text-[#8b8fa8]">Father, mother, siblings &amp; extended family details</p>
          </div>
          <button
            onClick={() => onEdit(4)}
            className="self-start sm:self-auto text-xs font-semibold text-[#6C5CE7] px-4 py-2 rounded-xl border border-[#6C5CE7] hover:bg-[#F5F3FF] transition-colors whitespace-nowrap"
          >
            + Add Details
          </button>
        </div>
      </Section>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Main screen
───────────────────────────────────────────────────────────────────────────── */
export function ViewProfileScreen() {
  const navigate = useNavigate();

  /* mock profile data — replace with API/context data when ready */
  const formData = {
    maritalStatus: 'Never Married',
    height: "5'10\"",
    gotra: 'Kashyap', gotraOther: '',
    kuldevi: 'Tulja Bhavani', kuldeviOther: '',
    motherTongue: 'Marathi',
    about: 'Software engineer passionate about travel and reading',
    expectations: [], expectationsOther: '',
  };



  const goToEdit = () => navigate('/profile/me/edit');
  const [showLogout,      setShowLogout]      = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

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
            <div className="hidden sm:flex items-center pl-3 border-l border-[#E5E7EB] dark:border-[#2d3148] relative" ref={profileMenuRef}>
              <button
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                  A
                </div>
                <div className="text-left leading-tight">
                  <p className="text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">Atharva Wani</p>
                  <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">Free Plan</p>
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
                      <p className="text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">Atharva Wani</p>
                      <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">atharva@example.com</p>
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

            {/* View content */}
            <div className="flex-1 min-w-0">
              <ProfileView formData={formData} onEdit={goToEdit} />
            </div>

          </div>
        </main>
      </div>

      <AppNavbar />

      {/* Logout modal */}
      <AnimatePresence>
        {showLogout && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="bg-white dark:bg-[#1c1f2e] rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm mx-4"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 bg-[#FEF2F2] rounded-xl flex items-center justify-center">
                  <LogOut className="w-5 h-5 text-[#EF4444]" />
                </div>
                <button onClick={() => setShowLogout(false)} className="text-[#9CA3AF] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3] transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <h3 className="text-[#1A1A1A] dark:text-[#e8e9f3] font-semibold text-base mb-1">Log out of Wani Connect?</h3>
              <p className="text-sm text-[#6B7280] dark:text-[#8b8fa8] mb-5 leading-relaxed">
                You'll be returned to the login screen. Your data and matches will be saved.
              </p>
              <div className="flex gap-3">
                <button onClick={() => setShowLogout(false)} className="flex-1 py-2.5 border border-[#E5E7EB] dark:border-[#2d3148] rounded-xl text-sm font-medium text-[#6B7280] dark:text-[#8b8fa8] hover:bg-[#F8F9FB] dark:hover:bg-[#252840] transition-colors">
                  Stay
                </button>
                <button onClick={() => navigate('/')} className="flex-1 py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors">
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
