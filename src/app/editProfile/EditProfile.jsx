import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart, Users, Briefcase, Home, ChevronLeft, ChevronRight, Check,
  Settings, Save,
  LogOut, User, X,
} from 'lucide-react';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../components/ui/select';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils } from '../common/navbar';

/* ─────────────────────────────────────────────────────────────────────────────
   Constants & tiny helpers
───────────────────────────────────────────────────────────────────────────── */
const STEPS = [
  { id: 1, label: 'About',    icon: Heart,     desc: 'About yourself' },
  { id: 2, label: 'Personal', icon: Users,     desc: 'Personal details' },
  { id: 3, label: 'Career',   icon: Briefcase, desc: 'Education & career' },
  { id: 4, label: 'Family',   icon: Home,      desc: 'Family background' },
];

const inputCls = 'w-full py-3 px-4 rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] text-sm text-[#1A1A1A] dark:text-[#e8e9f3] placeholder:text-[#9CA3AF] dark:placeholder:text-[#8b8fa8] bg-[#F8F9FB] dark:bg-[#252840] focus:outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10 transition-all';

function Label({ children }) {
  return <label className="block text-xs font-semibold text-[#374151] dark:text-[#c8cade] mb-1.5">{children}</label>;
}

const HEIGHTS = ["4'6\"","4'8\"","4'10\"","5'0\"","5'1\"","5'2\"","5'3\"","5'4\"","5'5\"","5'6\"","5'7\"","5'8\"","5'9\"","5'10\"","5'11\"","6'0\"","6'1\"","6'2\"","6'3\"","6'4\"","6'5\""];

/* ─────────────────────────────────────────────────────────────────────────────
   Main screen
───────────────────────────────────────────────────────────────────────────── */
export function EditProfileScreen() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [hasChanges, setHasChanges] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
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

  /* ── form state (pre-filled with user's existing data) ── */
  const [formData, setFormData] = useState({
    nameTitle: 'Mr.', name: 'Atharva Wani', email: 'atharva@example.com',
    phone: '+91-9876543210', gender: 'Male', dob: '1998-03-15', residenceCity: 'Mumbai',
    profileFor: 'Self', profileForOther: '',
    creatorTitle: '', creatorName: '', creatorRelation: '', creatorPhone: '', creatorEmail: '', creatorGender: '',
    gotra: 'Kashyap', gotraOther: '', kuldevi: 'Tulja Bhavani', kuldeviOther: '',
    motherTongue: 'Marathi', maritalStatus: 'Never Married',
    height: "5'10\"", weight: '75 kg', about: 'Software engineer passionate about travel and reading',
    complexion: 'Wheatish', bodyType: 'Athletic', diet: 'Vegetarian', smoking: 'No', drinking: 'No', exercise: 'Daily',
    disability: '', bloodGroup: 'B+',
    favCuisine: '', favMusic: '', favSports: '', languagesKnown: '', idealWeekend: '',
    birthNameTitle: '', birthName: '', birthPlace: '', birthTime: '', birthTimePeriod: 'AM',
    manglik: 'Non-Manglik', kundaliAvailable: 'Yes', rashi: '', nakshatra: '',
    occupation: 'Software Engineer', employedIn: 'Private Job', income: '₹15 LPA', workCity: 'Mumbai',
    employmentStatus: 'Employed', companyName: 'Tech Corp', designation: 'Senior Developer',
    employerType: '', businessName: '', businessType: '', businessNature: '', annualTurnover: '',
    employeeCount: '', annualIncome: '', notWorkingReason: '', studentCourse: '', expectedYear: '',
    fatherTitle: 'Mr.', fatherName: 'Rajesh Wani', fatherMobile: '+91-9876543200',
    motherTitle: 'Smt.', motherName: 'Priya Wani', motherMobile: '+91-9876543201',
    paternalGrandTitle: '', paternalGrandName: '', paternalGrandOccupation: '', paternalGrandMobile: '',
    maternalGrandTitle: '', maternalGrandName: '', maternalGrandOccupation: '', maternalGrandMobile: '',
    familyType: 'Joint', familyStatus: 'Middle Class', fatherOccupation: 'Retired', fatherCity: 'Mumbai',
    motherOccupation: 'Homemaker', motherCity: 'Mumbai', paternalGrandCity: '', maternalGrandCity: '',
    expectations: [], expectationsOther: '', workType: '', leaveDays: '', leaveDaysCustom: [],
  });

  const set = (field, value) => {
    setFormData((p) => ({ ...p, [field]: value }));
    setHasChanges(true);
  };
  const f = formData;



  const stepTitles = [
    'Tell Us About Yourself',
    'Personal Details',
    'Career & Education',
    'Family Background',
  ];
  const stepDescs = [
    'Update your basic profile information visible to matches',
    'Physical attributes, lifestyle & hobbies',
    'Education, employment & income',
    'Parents, siblings & extended family',
  ];

  const handleSave = () => setShowSaveModal(true);
  const confirmSave = () => {
    setShowSaveModal(false);
    setHasChanges(false);
    // TODO: persist to API
  };

  /* ── step renderer ── */
  const renderStep = () => {
    /* Step 1 — About (fully implemented, mirrors SignupScreen step 2) */
    if (step === 1) return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">

          <div>
            <Label>Marital Status</Label>
            <Select value={f.maritalStatus} onValueChange={(v) => set('maritalStatus', v)}>
              <SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
              <SelectContent>
                {['Never Married', 'Divorced', 'Widowed', 'Separated'].map((o) => (
                  <SelectItem key={o} value={o}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Height</Label>
            <Select value={f.height} onValueChange={(v) => set('height', v)}>
              <SelectTrigger><SelectValue placeholder="Select height" /></SelectTrigger>
              <SelectContent>
                {HEIGHTS.map((h) => <SelectItem key={h} value={h}>{h}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Gotra</Label>
            <Select value={f.gotra} onValueChange={(v) => set('gotra', v)}>
              <SelectTrigger><SelectValue placeholder="Select Gotra" /></SelectTrigger>
              <SelectContent>
                {['Kashyap', 'Bharadwaj', 'Vasishtha', 'Atri', 'Gautama', 'Agastya', 'Vishwamitra', 'Garg', 'Other'].map((o) => (
                  <SelectItem key={o} value={o}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {f.gotra === 'Other' && (
              <input
                type="text"
                value={f.gotraOther}
                onChange={(e) => set('gotraOther', e.target.value)}
                placeholder="Enter your gotra"
                className={`${inputCls} mt-2`}
              />
            )}
          </div>

          <div>
            <Label>Kuldevi</Label>
            <Select value={f.kuldevi} onValueChange={(v) => set('kuldevi', v)}>
              <SelectTrigger><SelectValue placeholder="Select Kuldevi" /></SelectTrigger>
              <SelectContent>
                {['Tulja Bhavani', 'Renukamata', 'Amba Mata', 'Chamundeshwari', 'Mahur Bhavani', 'Saptashringi', 'Ekvira Devi', 'Other'].map((o) => (
                  <SelectItem key={o} value={o}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {f.kuldevi === 'Other' && (
              <input
                type="text"
                value={f.kuldeviOther}
                onChange={(e) => set('kuldeviOther', e.target.value)}
                placeholder="Enter your kuldevi"
                className={`${inputCls} mt-2`}
              />
            )}
          </div>

          <div>
            <Label>Mother Tongue</Label>
            <Select value={f.motherTongue} onValueChange={(v) => set('motherTongue', v)}>
              <SelectTrigger><SelectValue placeholder="Select mother tongue" /></SelectTrigger>
              <SelectContent>
                {['Marathi', 'Hindi', 'Urdu', 'English', 'Gujarati', 'Punjabi', 'Bengali', 'Telugu', 'Tamil', 'Kannada', 'Malayalam', 'Odia', 'Other'].map((o) => (
                  <SelectItem key={o} value={o}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Partner Preferences</Label>
            <Select value={f.expectations[0] || ''} onValueChange={(v) => set('expectations', [v])}>
              <SelectTrigger><SelectValue placeholder="Select preference" /></SelectTrigger>
              <SelectContent>
                {['Educated & Career-Oriented', 'Simple & Family-Oriented', 'Ambitious & Independent', 'Homely & Traditional', 'Spiritual & Values-Driven', 'Open-Minded & Modern', 'Caring & Supportive', 'Other'].map((o) => (
                  <SelectItem key={o} value={o}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {f.expectations[0] === 'Other' && (
              <input
                type="text"
                value={f.expectationsOther}
                onChange={(e) => set('expectationsOther', e.target.value)}
                placeholder="Describe what you're looking for..."
                className={`${inputCls} mt-2`}
              />
            )}
          </div>

        </div>

        <div>
          <Label>About Yourself</Label>
          <textarea
            value={f.about}
            onChange={(e) => set('about', e.target.value)}
            rows={4}
            placeholder="Tell potential matches about yourself, your interests and what you are looking for..."
            className={`${inputCls} resize-none`}
          />
        </div>
      </div>
    );

    /* Steps 2, 3, 4 — coming soon placeholders */
    const icons = { 2: Users, 3: Briefcase, 4: Home };
    const Icon = icons[step];
    return (
      <div className="py-12 text-center">
        <div className="w-14 h-14 rounded-2xl bg-[#F5F3FF] flex items-center justify-center mx-auto mb-4">
          <Icon className="w-6 h-6 text-[#6C5CE7]" />
        </div>
        <h4 className="text-base font-bold text-[#1A1A1A] dark:text-[#e8e9f3] mb-1">{stepTitles[step - 1]}</h4>
        <p className="text-sm text-[#9CA3AF] dark:text-[#8b8fa8]">This section is coming soon. You'll be able to edit these details shortly.</p>
      </div>
    );
  };

  return (
    <div className="flex h-screen bg-[#F8F9FB] dark:bg-[#0f1117] overflow-hidden">

      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* ── Header ── */}
        <header className="bg-white dark:bg-[#1c1f2e] border-b border-[#E5E7EB] dark:border-[#2d3148] px-4 sm:px-6 py-3.5 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3 sm:gap-4">
            <button onClick={() => navigate('/home')} className="hidden lg:flex items-center justify-center w-9 h-9 bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] rounded-xl flex-shrink-0">
              <Heart className="w-5 h-5 text-white fill-white" />
            </button>
            <button onClick={() => navigate(-1)} className="lg:hidden text-[#6B7280] hover:text-[#1A1A1A]">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-[#1A1A1A] dark:text-[#e8e9f3] font-semibold text-base sm:text-xl">Edit Profile</h1>
              <p className="text-[#6B7280] dark:text-[#8b8fa8] text-xs sm:text-sm">
                Step {step} of {STEPS.length} — {STEPS[step - 1].label}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasChanges && (
              <button
                onClick={handleSave}
                className="flex items-center gap-2 text-sm font-medium text-white px-4 py-2 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] transition-colors"
              >
                <Save className="w-4 h-4" /> Save
              </button>
            )}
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

              {/* Desktop step list sidebar */}
              <div className="hidden lg:block w-56 flex-shrink-0">
                <div className="bg-white dark:bg-[#1c1f2e] rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.06)] overflow-hidden">
                  {STEPS.map((s) => {
                    const done = step > s.id;
                    const active = step === s.id;
                    return (
                      <button
                        key={s.id}
                        onClick={() => setStep(s.id)}
                        className={`w-full flex items-center gap-3 px-4 py-3.5 text-left border-b border-[#F3F4F6] dark:border-[#2d3148] last:border-0 transition-colors ${
                          active ? 'bg-[#F5F3FF] dark:bg-[#2d3148]' : 'hover:bg-[#F8F9FB] dark:hover:bg-[#252840]'
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          active ? 'bg-[#6C5CE7]' : done ? 'bg-[#DCFCE7]' : 'bg-[#F3F4F6] dark:bg-[#252840]'
                        }`}>
                          {done
                            ? <Check className="w-4 h-4 text-[#16A34A]" />
                            : <s.icon className={`w-4 h-4 ${active ? 'text-white' : 'text-[#6B7280] dark:text-[#8b8fa8]'}`} />
                          }
                        </div>
                        <div className="text-left">
                          <p className={`text-sm font-semibold ${active ? 'text-[#6C5CE7]' : done ? 'text-[#16A34A]' : 'text-[#6B7280] dark:text-[#8b8fa8]'}`}>{s.label}</p>
                          <p className="text-xs text-[#9CA3AF] dark:text-[#8b8fa8]">{s.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Form area */}
              <div className="flex-1 min-w-0">

              {/* Mobile step pills */}
              <div className="lg:hidden flex items-center gap-2 mb-5 overflow-x-auto pb-1 no-scrollbar">
                {STEPS.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setStep(s.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold flex-shrink-0 border transition-all ${
                      step === s.id
                        ? 'bg-[#6C5CE7] text-white border-[#6C5CE7]'
                        : step > s.id
                        ? 'bg-[#DCFCE7] text-[#16A34A] border-[#DCFCE7]'
                        : 'bg-white dark:bg-[#1c1f2e] text-[#6B7280] dark:text-[#8b8fa8] border-[#E5E7EB] dark:border-[#2d3148]'
                    }`}
                  >
                    {step > s.id ? <Check className="w-3 h-3" /> : <s.icon className="w-3 h-3" />}
                    {s.label}
                  </button>
                ))}
              </div>

              <motion.div key={step} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.28 }}>
                <div className="mb-5">
                  <h2 className="text-2xl font-bold text-[#1A1A1A] dark:text-[#e8e9f3]">{stepTitles[step - 1]}</h2>
                  <p className="text-[#6B7280] dark:text-[#8b8fa8] text-sm mt-1">{stepDescs[step - 1]}</p>
                </div>

                <div className="bg-white dark:bg-[#1c1f2e] rounded-2xl p-6 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.06)] mb-6">
                  {renderStep()}
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    {step > 1 ? (
                      <button
                        onClick={() => setStep((s) => s - 1)}
                        className="flex items-center gap-2 text-sm font-medium text-[#6B7280] dark:text-[#8b8fa8] border border-[#E5E7EB] dark:border-[#2d3148] bg-white dark:bg-[#1c1f2e] px-4 py-3 rounded-xl hover:border-[#D1D5DB] dark:hover:border-[#3d4168] transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" /> Back
                      </button>
                    ) : (
                      <button
                        onClick={() => navigate('/profile/me/view')}
                        className="text-sm text-[#6C5CE7] font-semibold hover:underline"
                      >
                        ← View Profile
                      </button>
                    )}
                  </div>

                  {step < STEPS.length ? (
                    <button
                      onClick={() => setStep((s) => s + 1)}
                      className="flex items-center gap-2 text-sm font-semibold text-white px-6 py-3 rounded-xl hover:opacity-90 transition-opacity"
                      style={{ background: 'linear-gradient(135deg,#6C5CE7,#A29BFE)' }}
                    >
                      Continue <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={handleSave}
                      className="flex items-center gap-2 text-sm font-semibold text-white px-6 py-3 rounded-xl hover:opacity-90 transition-opacity"
                      style={{ background: 'linear-gradient(135deg,#6C5CE7,#A29BFE)' }}
                    >
                      Save Changes <Check className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </motion.div>
              </div>{/* /form area */}
            </div>
        </main>
      </div>

      <AppNavbar />

      {/* ── Logout modal ── */}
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

      {/* ── Save confirmation modal ── */}
      <AnimatePresence>
        {showSaveModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-[#1c1f2e] rounded-2xl p-6 max-w-sm mx-4 w-full"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-11 h-11 bg-[#D1FAE5] rounded-xl flex items-center justify-center">
                  <Check className="w-5 h-5 text-[#22C55E]" />
                </div>
                <h3 className="text-lg font-bold text-[#1A1A1A] dark:text-[#e8e9f3]">Save Changes?</h3>
              </div>
              <p className="text-sm text-[#6B7280] dark:text-[#8b8fa8] mb-6">
                Your profile updates will be saved and visible to potential matches.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowSaveModal(false)}
                  className="flex-1 py-2.5 border border-[#E5E7EB] dark:border-[#2d3148] rounded-xl text-sm font-medium text-[#6B7280] dark:text-[#8b8fa8] hover:bg-[#F8F9FB] dark:hover:bg-[#252840] transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmSave}
                  className="flex-1 py-2.5 bg-[#22C55E] text-white rounded-xl text-sm font-medium hover:bg-[#16A34A] transition-colors"
                >
                  Save
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
