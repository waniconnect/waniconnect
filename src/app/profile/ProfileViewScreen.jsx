import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart, MessageCircle, MapPin, Briefcase, GraduationCap, Users,
  LogOut, Settings, CreditCard, Filter,
  Sparkles, Share2, Flag, MoreHorizontal, BookmarkPlus,
  X, UserX, ChevronLeft, ChevronRight, Eye,
  Camera, Phone, Globe, User, CheckCircle, Home, Star,
  Utensils, Music, Activity, Sun, Calendar, Clock,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils } from '../common/navbar';

/* ─── Rich profile object — mirrors every SignupScreen field ─────────────── */
const profile = {
  /* Step 1 — Account */
  id: '1',
  nameTitle: 'Ms.',
  name: 'Priya Sharma',
  gender: 'Female',
  dob: '15 March 1999',
  age: 26,
  phone: '+91 98765 43210',
  residenceCity: 'Mumbai',
  location: 'Mumbai, Maharashtra',
  hometown: 'Pune, Maharashtra',
  profileFor: 'Self',
  online: true,
  profileViews: 342,

  /* Step 2 — About */
  height: "5'6\"",
  weight: '58 kg',
  complexion: 'Fair',
  bodyType: 'Slim',
  about:
    'A passionate product manager who loves creating meaningful user experiences. I enjoy traveling, reading, and exploring new cuisines. Looking for a partner who shares similar values and strong family roots.',
  motherTongue: 'Marathi',
  languagesKnown: ['Marathi', 'Hindi', 'English'],
  maritalStatus: 'Never Married',
  gotra: 'Kashyap',
  gotraOther: '',
  kuldevi: 'Tulja Bhavani',
  kuldeviOther: '',

  /* Lifestyle (Step 2 / Step 3) */
  diet: 'Vegetarian',
  exercise: 'Regular',
  favCuisine: 'Maharashtrian, Italian',
  favMusic: 'Classical, Indie Pop',
  favSports: 'Badminton, Yoga',
  idealWeekend: 'Hiking, reading books, and trying new recipes at home.',
  interests: ['Reading', 'Traveling', 'Cooking', 'Yoga', 'Photography'],

  /* Step 2 — Birth & Horoscope */
  birthNameInitial: 'P',
  birthPlace: 'Pune, Maharashtra',
  birthTime: '07:30 AM',
  bloodGroup: 'A+',
  manglik: 'Non-Manglik',
  kundaliAvailable: 'Yes',
  rashi: 'Dhanu (Sagittarius)',
  nakshatra: 'Moola',
  disability: 'None',

  /* Step 3 — Physical */
  religion: 'Hindu',
  caste: 'Brahmin',
  subCaste: 'Deshastha',

  /* Step 4 — Career & Education */
  employmentStatus: 'Employed',
  employerType: 'Private Company',
  companyName: 'TechCorp India Ltd.',
  designation: 'Senior Product Manager',
  workCity: 'Mumbai',
  workType: 'Work from Office',
  leaveDays: 'Saturday, Sunday',
  income: '₹18 LPA',
  educations: [
    {
      level: "Master's",
      degreeType: 'MBA',
      fieldOfStudy: 'Marketing & Strategy',
      collegeName: 'IIM Bangalore',
      universityName: 'IIM Bangalore',
      collegeCity: 'Bangalore',
      cgpa: '3.8 / 4.0',
    },
    {
      level: "Bachelor's",
      degreeType: 'BBA',
      fieldOfStudy: 'Business Administration',
      collegeName: 'Symbiosis College of Management',
      universityName: 'Symbiosis International University',
      collegeCity: 'Pune',
      cgpa: '8.9 / 10',
    },
  ],
  /* Primary display education (derived from educations[0]) */
  education: 'MBA, IIM Bangalore',
  occupation: 'Sr. Product Manager, TechCorp',

  /* Step 5 — Family */
  familyType: 'Nuclear',
  familyStatus: 'Middle Class',
  familyValues: 'Moderate',
  fatherTitle: 'Dr.',
  fatherName: 'Rajesh Sharma',
  fatherOccupation: 'Businessman',
  fatherCity: 'Pune',
  fatherMobile: '+91 98765 11111',
  motherTitle: 'Smt.',
  motherName: 'Meera Sharma',
  motherOccupation: 'School Teacher',
  motherCity: 'Pune',
  motherMobile: '+91 98765 22222',
  paternalGrandName: 'Late Shri. Ramesh Sharma',
  paternalGrandOccupation: 'Retired Government Officer',
  paternalGrandCity: 'Nagpur',
  paternalGrandMobile: '+91 98765 33333',
  maternalGrandName: 'Shri. Vijay Patil',
  maternalGrandOccupation: 'Farmer',
  maternalGrandCity: 'Satara',
  maternalGrandMobile: '+91 98765 44444',
  siblings: [
    {
      type: 'Brother',
      name: 'Ankit Sharma',
      occupation: 'Software Engineer',
      city: 'Pune',
      education: "B.Tech",
      isMarried: true,
      spouseName: 'Sneha Sharma',
      spouseOccupation: 'Doctor',
      mobile: '+91 98765 55555',
    },
  ],
  kakas: [
    { name: 'Shri. Suresh Sharma', occupation: 'Businessman', city: 'Nagpur', mobile: '+91 98765 66666' },
  ],
  mamas: [
    { name: 'Shri. Pramod Patil', occupation: 'Teacher', city: 'Satara', mobile: '+91 98765 77777' },
  ],
  fuvas: [
    { name: 'Shri. Dilip Joshi', occupation: 'Engineer', city: 'Nashik', mobile: '+91 98765 88888' },
  ],
  mavsas: [
    { name: 'Shri. Sachin Deshmukh', occupation: 'Doctor', city: 'Aurangabad', mobile: '+91 98765 99999' },
  ],
  addresses: [
    { label: 'Current', line1: 'Flat 402, Lotus Apartments, Andheri West', city: 'Mumbai', state: 'Maharashtra', pincode: '400053' },
    { label: 'Native',  line1: 'Plot 15, Shivaji Nagar',                   city: 'Pune',   state: 'Maharashtra', pincode: '411005' },
  ],

  /* Partner expectations */
  expectations: 'Looking for an educated, career-oriented partner who respects family values and appreciates Maharashtrian culture.',

  /* Compatibility */
  compatibility: 95,
  compatibilityBreakdown: [
    { label: 'Values',    score: 98 },
    { label: 'Lifestyle', score: 92 },
    { label: 'Education', score: 95 },
    { label: 'Family',    score: 90 },
  ],
  photos: [
    'https://images.unsplash.com/photo-1645856048695-8ca6260c1f10?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxpbmRpYW4lMjBicmlkZSUyMHBvcnRyYWl0JTIwcHJvZmVzc2lvbmFsfGVufDF8fHx8MTc3NjQyMzg3NHww&ixlib=rb-4.1.0&q=80&w=1080',
    'https://images.unsplash.com/photo-1577878317861-2a54eb46ed42?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxpbmRpYW4lMjB3b21hbiUyMHByb2Zlc3Npb25hbCUyMGhlYWRzaG90fGVufDF8fHx8MTc3NjMyOTQ3N3ww&ixlib=rb-4.1.0&q=80&w=1080',
  ],
  /* Step 3 — Physical */
  religion: 'Hindu',
  caste: 'Brahmin',
  subCaste: 'Deshastha',

  /* Step 4 — Career & Education */
  employmentStatus: 'Employed',
  employerType: 'Private Company',
  companyName: 'TechCorp India Ltd.',
  designation: 'Senior Product Manager',
  workCity: 'Mumbai',
  workType: 'Work from Office',
  leaveDays: 'Saturday, Sunday',
  income: '₹18 LPA',
  educations: [
    {
      level: "Master's",
      degreeType: 'MBA',
      fieldOfStudy: 'Marketing & Strategy',
      collegeName: 'IIM Bangalore',
      universityName: 'IIM Bangalore',
      collegeCity: 'Bangalore',
      cgpa: '3.8 / 4.0',
    },
    {
      level: "Bachelor's",
      degreeType: 'BBA',
      fieldOfStudy: 'Business Administration',
      collegeName: 'Symbiosis College of Management',
      universityName: 'Symbiosis International University',
      collegeCity: 'Pune',
      cgpa: '8.9 / 10',
    },
  ],
  /* Primary display education (derived from educations[0]) */
  education: 'MBA, IIM Bangalore',
  occupation: 'Sr. Product Manager, TechCorp',

  /* Step 5 — Family */
  familyType: 'Nuclear',
  familyStatus: 'Middle Class',
  familyValues: 'Moderate',
  fatherTitle: 'Dr.',
  fatherName: 'Rajesh Sharma',
  fatherOccupation: 'Businessman',
  fatherCity: 'Pune',
  fatherMobile: '+91 98765 11111',
  motherTitle: 'Smt.',
  motherName: 'Meera Sharma',
  motherOccupation: 'School Teacher',
  motherCity: 'Pune',
  motherMobile: '+91 98765 22222',
  paternalGrandName: 'Late Shri. Ramesh Sharma',
  paternalGrandOccupation: 'Retired Government Officer',
  paternalGrandCity: 'Nagpur',
  paternalGrandMobile: '+91 98765 33333',
  maternalGrandName: 'Shri. Vijay Patil',
  maternalGrandOccupation: 'Farmer',
  maternalGrandCity: 'Satara',
  maternalGrandMobile: '+91 98765 44444',
  siblings: [
    {
      type: 'Brother',
      name: 'Ankit Sharma',
      occupation: 'Software Engineer',
      city: 'Pune',
      education: "B.Tech",
      isMarried: true,
      spouseName: 'Sneha Sharma',
      spouseOccupation: 'Doctor',
      spouseMobile: '+91 98765 55556',
      mobile: '+91 98765 55555',
      fatherInLawName: 'Shri. Ramkrishna Kulkarni',
      fatherInLawOccupation: 'Retired Engineer',
      fatherInLawCity: 'Pune',
      fatherInLawMobile: '+91 98765 55557',
    },
    {
      type: 'Sister',
      name: 'Pooja Sharma',
      occupation: 'School Teacher',
      city: 'Nashik',
      education: "B.Ed",
      isMarried: true,
      spouseName: 'Rohan Desai',
      spouseOccupation: 'Chartered Accountant',
      spouseMobile: '+91 98765 66661',
      mobile: '+91 98765 66660',
      fatherInLawName: 'Shri. Hemant Desai',
      fatherInLawOccupation: 'Businessman',
      fatherInLawCity: 'Nashik',
      fatherInLawMobile: '+91 98765 66662',
    },
    {
      type: 'Brother',
      name: 'Rahul Sharma',
      occupation: 'MBA Student',
      city: 'Pune',
      education: "B.Com",
      isMarried: false,
      mobile: '+91 98765 77770',
    },
  ],
  kakas: [
    { name: 'Shri. Suresh Sharma', occupation: 'Businessman', city: 'Nagpur', mobile: '+91 98765 66666' },
    { name: 'Shri. Mahesh Sharma', occupation: 'Retired Government Officer', city: 'Nagpur', mobile: '+91 98765 66667' },
    { name: 'Shri. Vinod Sharma', occupation: 'Civil Engineer', city: 'Pune', mobile: '+91 98765 66668' },
  ],
  mamas: [
    { name: 'Shri. Pramod Patil', occupation: 'Teacher', city: 'Satara', mobile: '+91 98765 77777' },
    { name: 'Shri. Anil Patil', occupation: 'Farmer', city: 'Kolhapur', mobile: '+91 98765 77778' },
  ],
  fuvas: [
    { name: 'Shri. Dilip Joshi', occupation: 'Engineer', city: 'Nashik', mobile: '+91 98765 88888' },
  ],
  mavsas: [
    { name: 'Shri. Sachin Deshmukh', occupation: 'Doctor', city: 'Aurangabad', mobile: '+91 98765 99999' },
  ],
  addresses: [
    { label: 'Current', line1: 'Flat 402, Lotus Apartments, Andheri West', city: 'Mumbai', state: 'Maharashtra', pincode: '400053' },
    { label: 'Native',  line1: 'Plot 15, Shivaji Nagar',                   city: 'Pune',   state: 'Maharashtra', pincode: '411005' },
  ],

  /* Partner expectations */
  expectations: 'Looking for an educated, career-oriented partner who respects family values and appreciates Maharashtrian culture.',

  /* Compatibility */
  compatibility: 95,
  compatibilityBreakdown: [
    { label: 'Values',    score: 98 },
    { label: 'Lifestyle', score: 92 },
    { label: 'Education', score: 95 },
    { label: 'Family',    score: 90 },
  ],
  photos: [
    'https://images.unsplash.com/photo-1645856048695-8ca6260c1f10?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxpbmRpYW4lMjBicmlkZSUyMHBvcnRyYWl0JTIwcHJvZmVzc2lvbmFsfGVufDF8fHx8MTc3NjQyMzg3NHww&ixlib=rb-4.1.0&q=80&w=1080',
    'https://images.unsplash.com/photo-1577878317861-2a54eb46ed42?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxpbmRpYW4lMjB3b21hbiUyMHByb2Zlc3Npb25hbCUyMGhlYWRzaG90fGVufDF8fHx8MTc3NjMyOTQ3N3ww&ixlib=rb-4.1.0&q=80&w=1080',
  ],
};

/* ─── Reusable sub-components ───────────────────────────────────────────── */
function InfoRow({ label, value }) {
  if (!value) return null;
  return (
    <div>
      <p className="text-xs text-[#9CA3AF] mb-0.5">{label}</p>
      <p className="text-sm font-medium text-[#1A1A1A] leading-snug">{value}</p>
    </div>
  );
}

function SectionCard({ title, icon: Icon, children }) {
  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]">
      <h3 className="text-[#1A1A1A] text-sm font-semibold mb-4 pb-2 border-b border-[#F3F4F6] flex items-center gap-2">
        {Icon && <Icon className="w-4 h-4 text-[#6C5CE7]" />}
        {title}
      </h3>
      {children}
    </div>
  );
}



export function ProfileViewScreen() {
  const navigate     = useNavigate();
  const moreRef      = useRef(null);
  const profileMenuRef = useRef(null);

  const [photoIndex,     setPhotoIndex]     = useState(0);
  const [shortlisted,    setShortlisted]    = useState(false);
  const [interestSent,   setInterestSent]   = useState(false);
  const [moreOpen,       setMoreOpen]       = useState(false);
  const [reportOpen,     setReportOpen]     = useState(false);
  const [selectedReason, setSelectedReason] = useState('');
  const [showLogout,     setShowLogout]     = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  /* close more-menu and profile-menu on outside click */
  useEffect(() => {
    const handler = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) setMoreOpen(false);
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="flex h-screen bg-[#F8F9FB] overflow-hidden">

      {/* Desktop sidebar */}
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Top bar */}
        <header className="bg-white border-b border-[#E5E7EB] px-4 sm:px-6 py-5 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              onClick={() => navigate('/home')}
              className="hidden lg:flex items-center justify-center w-9 h-9 bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] rounded-xl flex-shrink-0"
            >
              <Heart className="w-5 h-5 text-white fill-white" />
            </button>
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-1.5 text-[#6B7280] hover:text-[#1A1A1A] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="text-sm font-medium hidden sm:inline">Back to Matches</span>
            </button>
            <span className="text-[#E5E7EB] select-none hidden sm:inline">|</span>
            <h1 className="text-[#1A1A1A] text-base sm:text-lg font-semibold">{profile.nameTitle} {profile.name}'s Profile</h1>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <NavbarUtils />
            <div className="hidden sm:flex items-center pl-3 border-l border-[#E5E7EB] relative" ref={profileMenuRef}>
              <button
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                  A
                </div>
                <div className="text-left leading-tight">
                  <p className="text-sm font-semibold text-[#1A1A1A]">Atharva Wani</p>
                  <p className="text-xs text-[#6B7280]">Free Plan</p>
                </div>
              </button>
              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-52 bg-white border border-[#E5E7EB] rounded-2xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden z-40"
                  >
                    <div className="px-4 py-3 border-b border-[#E5E7EB]">
                      <p className="text-sm font-semibold text-[#1A1A1A]">Atharva Wani</p>
                      <p className="text-xs text-[#6B7280]">atharva@example.com</p>
                    </div>
                    <div className="py-1">
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/profile/me/view'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] hover:bg-[#F8F9FB] transition-colors"
                      >
                        <User className="w-4 h-4 text-[#6B7280]" />
                        View Profile
                      </button>
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/settings'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] hover:bg-[#F8F9FB] transition-colors"
                      >
                        <Settings className="w-4 h-4 text-[#6B7280]" />
                        Settings
                      </button>
                    </div>
                    <div className="border-t border-[#E5E7EB] py-1">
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

        {/* Scrollable content */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-6 pb-20 lg:pb-6">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6 items-start">

            {/* ── LEFT COLUMN ── */}
            <div className="lg:col-span-2 flex flex-col gap-4 sm:gap-5">

              {/* Photo Gallery */}
              <div className="bg-white rounded-2xl overflow-hidden shadow-[0px_2px_12px_rgba(0,0,0,0.05)]">
                <div className="relative" style={{ aspectRatio: '3/4' }}>
                  <ImageWithFallback
                    src={profile.photos[photoIndex]}
                    alt={profile.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-full">
                    <span className="w-2 h-2 bg-[#22C55E] rounded-full" />
                    <span className="text-xs font-medium text-[#1A1A1A]">Online now</span>
                  </div>
                  <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-black/50 backdrop-blur-sm px-2.5 py-1 rounded-full">
                    <Camera className="w-3 h-3 text-white" />
                    <span className="text-xs text-white">{photoIndex + 1}/{profile.photos.length}</span>
                  </div>
                  {profile.photos.length > 1 && (
                    <>
                      <button
                        onClick={() => setPhotoIndex((i) => (i - 1 + profile.photos.length) % profile.photos.length)}
                        className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/40 hover:bg-black/60 rounded-full flex items-center justify-center text-white transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setPhotoIndex((i) => (i + 1) % profile.photos.length)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/40 hover:bg-black/60 rounded-full flex items-center justify-center text-white transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/70 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4">
                    <h2 className="text-white text-xl font-semibold">{profile.name}, {profile.age}</h2>
                    <div className="flex items-center gap-1 mt-1">
                      <MapPin className="w-3.5 h-3.5 text-white/80" />
                      <span className="text-white/80 text-sm">{profile.location}</span>
                    </div>
                  </div>
                </div>
                {profile.photos.length > 1 && (
                  <div className="flex gap-2 p-3">
                    {profile.photos.map((photo, i) => (
                      <button
                        key={i}
                        onClick={() => setPhotoIndex(i)}
                        className={`relative flex-1 rounded-lg overflow-hidden border-2 transition-colors ${
                          i === photoIndex ? 'border-[#6C5CE7]' : 'border-transparent opacity-60 hover:opacity-100'
                        }`}
                        style={{ aspectRatio: '1' }}
                      >
                        <ImageWithFallback src={photo} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick stats */}
              <div className="bg-white rounded-2xl p-4 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]">
                <div className="grid grid-cols-3 divide-x divide-[#E5E7EB] text-center mb-2">
                  <div className="py-1">
                    <p className="text-sm font-semibold text-[#1A1A1A]">{profile.age} yrs</p>
                    <p className="text-xs text-[#6B7280] mt-0.5">Age</p>
                  </div>
                  <div className="py-1">
                    <p className="text-sm font-semibold text-[#1A1A1A]">{profile.height}</p>
                    <p className="text-xs text-[#6B7280] mt-0.5">Height</p>
                  </div>
                  <div className="py-1">
                    <p className="text-sm font-semibold text-[#1A1A1A]">{profile.diet}</p>
                    <p className="text-xs text-[#6B7280] mt-0.5">Diet</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 divide-x divide-[#E5E7EB] text-center border-t border-[#E5E7EB] pt-2">
                  <div className="py-1">
                    <p className="text-sm font-semibold text-[#1A1A1A]">{profile.complexion}</p>
                    <p className="text-xs text-[#6B7280] mt-0.5">Complexion</p>
                  </div>
                  <div className="py-1">
                    <p className="text-sm font-semibold text-[#1A1A1A]">{profile.bloodGroup}</p>
                    <p className="text-xs text-[#6B7280] mt-0.5">Blood Group</p>
                  </div>
                </div>
              </div>

              {/* Compatibility */}
              <div className="bg-white rounded-2xl p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[#1A1A1A] text-sm font-semibold">Compatibility Score</h3>
                  <div className="flex items-center gap-1.5 bg-[#6C5CE715] px-2.5 py-1 rounded-full">
                    <Sparkles className="w-3 h-3 text-[#6C5CE7]" />
                    <span className="text-sm font-semibold text-[#6C5CE7]">{profile.compatibility}%</span>
                  </div>
                </div>
                <div className="flex flex-col gap-3">
                  {profile.compatibilityBreakdown.map((item) => (
                    <div key={item.label}>
                      <div className="flex justify-between mb-1">
                        <span className="text-xs text-[#6B7280]">{item.label}</span>
                        <span className="text-xs font-medium text-[#1A1A1A]">{item.score}%</span>
                      </div>
                      <div className="h-1.5 bg-[#F3F4F6] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#6C5CE7] to-[#A29BFE] rounded-full"
                          style={{ width: `${item.score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action buttons */}
              <div className="bg-white rounded-2xl p-4 shadow-[0px_2px_12px_rgba(0,0,0,0.05)] flex flex-col gap-3">
                <button
                  onClick={() => setInterestSent((v) => !v)}
                  className={`w-full py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-all ${
                    interestSent
                      ? 'bg-[#22C55E] text-white'
                      : 'bg-gradient-to-r from-[#6C5CE7] to-[#A29BFE] text-white hover:opacity-90'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${interestSent ? 'fill-white' : ''}`} />
                  {interestSent ? 'Interest Sent ✓' : 'Send Interest'}
                </button>
                <button
                  onClick={() => navigate('/chat/1')}
                  className="w-full py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2 border border-[#6C5CE7] text-[#6C5CE7] hover:bg-[#6C5CE715] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Send Message
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setShortlisted((v) => !v)}
                    className={`py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 border transition-colors ${
                      shortlisted
                        ? 'border-[#F59E0B] bg-[#F59E0B15] text-[#F59E0B]'
                        : 'border-[#E5E7EB] text-[#6B7280] hover:border-[#F59E0B] hover:text-[#F59E0B]'
                    }`}
                  >
                    <BookmarkPlus className="w-4 h-4" />
                    {shortlisted ? 'Saved' : 'Shortlist'}
                  </button>
                  <button className="py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 border border-[#E5E7EB] text-[#6B7280] hover:border-[#6C5CE7] hover:text-[#6C5CE7] transition-colors">
                    <Phone className="w-4 h-4" />
                    Request Call
                  </button>
                </div>
                <button className="w-full py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 border border-[#E5E7EB] text-[#6B7280] hover:bg-[#F8F9FB] transition-colors">
                  <Camera className="w-4 h-4" />
                  Request Photos
                </button>
              </div>

              {/* Share / More */}
              <div className="bg-white rounded-2xl p-4 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]">
                <div className="flex gap-2">
                  <button className="flex-1 py-2.5 rounded-xl text-sm flex items-center justify-center gap-1.5 text-[#6B7280] hover:bg-[#F8F9FB] transition-colors border border-[#E5E7EB]">
                    <Share2 className="w-4 h-4" />
                    Share Profile
                  </button>
                  <div className="relative" ref={moreRef}>
                    <button
                      onClick={() => setMoreOpen((v) => !v)}
                      className="py-2.5 px-3.5 rounded-xl text-sm flex items-center justify-center text-[#6B7280] hover:bg-[#F8F9FB] transition-colors border border-[#E5E7EB]"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                    <AnimatePresence>
                      {moreOpen && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95, y: -4 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95, y: -4 }}
                          className="absolute bottom-full right-0 mb-2 w-44 bg-white rounded-xl shadow-[0px_8px_32px_rgba(0,0,0,0.12)] border border-[#E5E7EB] overflow-hidden z-20"
                        >
                          <button
                            onClick={() => setMoreOpen(false)}
                            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#6B7280] hover:bg-[#F8F9FB] transition-colors"
                          >
                            <UserX className="w-4 h-4" />
                            Block Profile
                          </button>
                          <button
                            onClick={() => { setMoreOpen(false); setReportOpen(true); }}
                            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"
                          >
                            <Flag className="w-4 h-4" />
                            Report Profile
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </div>

            {/* ── RIGHT COLUMN ── */}
            <div className="lg:col-span-3 flex flex-col gap-4 sm:gap-5">

              {/* Header info card */}
              <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-[#1A1A1A] text-xl sm:text-2xl font-semibold">{profile.nameTitle} {profile.name}</h2>
                      <div className="flex items-center gap-1 bg-[#22C55E15] px-2 py-0.5 rounded-full">
                        <CheckCircle className="w-3.5 h-3.5 text-[#22C55E]" />
                        <span className="text-xs font-medium text-[#22C55E]">Verified</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-1 flex-wrap text-sm text-[#6B7280]">
                      <span>{profile.age} yrs • {profile.height} • {profile.gender}</span>
                      <span className="text-[#D1D5DB]">•</span>
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {profile.location}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                    <div className="flex items-center gap-1.5 text-sm text-[#22C55E] font-medium">
                      <span className="w-2 h-2 bg-[#22C55E] rounded-full" />
                      Online now
                    </div>
                    <div className="flex items-center gap-1 text-xs text-[#6B7280]">
                      <Eye className="w-3 h-3" />
                      {profile.profileViews} views
                    </div>
                  </div>
                </div>
                {/* Fact chips */}
                <div className="flex flex-wrap gap-2">
                  {[
                    { icon: GraduationCap, text: profile.education },
                    { icon: Briefcase,     text: profile.occupation },
                    { icon: User,          text: `${profile.religion} • ${profile.caste}` },
                    { icon: Globe,         text: profile.motherTongue },
                  ].map((fact) => (
                    <div key={fact.text} className="flex items-center gap-1.5 bg-[#F8F9FB] px-3 py-1.5 rounded-full text-sm text-[#6B7280] border border-[#E5E7EB]">
                      <fact.icon className="w-3.5 h-3.5 text-[#6C5CE7] flex-shrink-0" />
                      <span>{fact.text}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── About ── */}
              <SectionCard title="About" icon={User}>
                <div className="space-y-5">
                  <div>
                    <h4 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-2">About Me</h4>
                    <p className="text-[#6B7280] leading-relaxed text-sm">{profile.about}</p>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-2">Interests & Hobbies</h4>
                    <div className="flex flex-wrap gap-2">
                      {profile.interests.map((interest) => (
                        <span key={interest} className="bg-[#6C5CE715] text-[#6C5CE7] px-3 py-1.5 rounded-full text-sm font-medium">
                          {interest}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <h4 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-2">Languages Known</h4>
                      <div className="flex flex-wrap gap-2">
                        {profile.languagesKnown.map((lang) => (
                          <span key={lang} className="bg-[#F8F9FB] border border-[#E5E7EB] text-[#6B7280] px-3 py-1.5 rounded-full text-sm">
                            {lang}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-2">Family Type</h4>
                      <p className="text-sm font-medium text-[#1A1A1A]">{profile.familyType}</p>
                    </div>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-2">Disability</h4>
                    <p className="text-sm font-medium text-[#1A1A1A]">{profile.disability}</p>
                  </div>
                </div>
              </SectionCard>

              {/* ── Career & Education ── */}
              <SectionCard title="Career & Education" icon={Briefcase}>
                {/* Employment highlight */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                  <div className="flex items-start gap-3 p-3 bg-[#6C5CE715] rounded-xl">
                    <div className="w-9 h-9 bg-[#6C5CE7] rounded-xl flex items-center justify-center flex-shrink-0">
                      <Briefcase className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <p className="text-xs text-[#6B7280] mb-0.5">Current Role</p>
                      <p className="text-sm font-semibold text-[#1A1A1A]">{profile.designation}</p>
                      <p className="text-xs text-[#6C5CE7]">{profile.companyName}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 bg-[#A29BFE15] rounded-xl">
                    <div className="w-9 h-9 bg-[#A29BFE] rounded-xl flex items-center justify-center flex-shrink-0">
                      <GraduationCap className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <p className="text-xs text-[#6B7280] mb-0.5">Highest Education</p>
                      <p className="text-sm font-semibold text-[#1A1A1A]">{profile.educations[0].degreeType}</p>
                      <p className="text-xs text-[#9CA3AF]">{profile.educations[0].collegeName}</p>
                    </div>
                  </div>
                </div>

                {/* Employment details grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 mb-5">
                  <InfoRow label="Employment Status" value={profile.employmentStatus} />
                  <InfoRow label="Employer Type"     value={profile.employerType} />
                  <InfoRow label="Annual Income"     value={profile.income} />
                  <InfoRow label="Work City"         value={profile.workCity} />
                  <InfoRow label="Work Type"         value={profile.workType} />
                  <InfoRow label="Weekly Off"        value={profile.leaveDays} />
                </div>

                {/* All educations */}
                <div>
                  <h4 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-3">Education History</h4>
                  <div className="flex flex-col gap-3">
                    {profile.educations.map((edu, i) => (
                      <div key={i} className="p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]">
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <div>
                            <p className="text-sm font-semibold text-[#1A1A1A]">{edu.degreeType} — {edu.fieldOfStudy}</p>
                            <p className="text-xs text-[#6B7280]">{edu.collegeName}, {edu.collegeCity}</p>
                            <p className="text-xs text-[#9CA3AF]">{edu.universityName}</p>
                          </div>
                          <span className="flex-shrink-0 text-xs font-medium text-[#6C5CE7] bg-[#6C5CE715] px-2 py-0.5 rounded-full">
                            {edu.level}
                          </span>
                        </div>
                        {edu.cgpa && (
                          <p className="text-xs text-[#6B7280]">CGPA / Score: <span className="font-medium text-[#1A1A1A]">{edu.cgpa}</span></p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </SectionCard>

              {/* ── Lifestyle & Habits ── */}
              <SectionCard title="Lifestyle & Habits" icon={Activity}>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 mb-4">
                  <InfoRow label="Diet"           value={profile.diet} />
                  <InfoRow label="Exercise"       value={profile.exercise} />
                  <InfoRow label="Mother Tongue"  value={profile.motherTongue} />
                  <InfoRow label="Marital Status" value={profile.maritalStatus} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 pt-4 border-t border-[#F3F4F6]">
                  <InfoRow label="Favourite Cuisine" value={profile.favCuisine} />
                  <InfoRow label="Favourite Music"   value={profile.favMusic} />
                  <InfoRow label="Favourite Sports"  value={profile.favSports} />
                </div>
              </SectionCard>

              {/* ── Birth & Horoscope ── */}
              <SectionCard title="Birth & Horoscope" icon={Star}>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4">
                  <InfoRow label="Birth Name Initial" value={profile.birthNameInitial} />
                  <InfoRow label="Date of Birth"      value={profile.dob} />
                  <InfoRow label="Birth Place"        value={profile.birthPlace} />
                  <InfoRow label="Birth Time"         value={profile.birthTime} />
                  <InfoRow label="Gotra"              value={profile.gotra} />
                  <InfoRow label="Kuldevi"            value={profile.kuldevi} />
                  <InfoRow label="Manglik"            value={profile.manglik} />
                  <InfoRow label="Kundali Available"  value={profile.kundaliAvailable} />
                  <InfoRow label="Rashi"              value={profile.rashi} />
                </div>
              </SectionCard>

              {/* ── Family Details ── */}
              <SectionCard title="Family Details" icon={Home}>
                {/* Parents */}
                <h4 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-3">Parents</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                  <div className="p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]">
                    <p className="text-xs text-[#9CA3AF] mb-2">Father</p>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                      <div>
                        <p className="text-[10px] text-[#9CA3AF]">Name</p>
                        <p className="text-sm font-semibold text-[#1A1A1A] leading-snug">{profile.fatherTitle} {profile.fatherName}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#9CA3AF]">Occupation</p>
                        <p className="text-sm font-medium text-[#1A1A1A] leading-snug">{profile.fatherOccupation}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#9CA3AF]">City</p>
                        <p className="text-sm font-medium text-[#1A1A1A] leading-snug">{profile.fatherCity}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#9CA3AF]">Mobile</p>
                        <p className="text-sm font-medium text-[#6C5CE7] leading-snug">{profile.fatherMobile}</p>
                      </div>
                    </div>
                  </div>
                  <div className="p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]">
                    <p className="text-xs text-[#9CA3AF] mb-2">Mother</p>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                      <div>
                        <p className="text-[10px] text-[#9CA3AF]">Name</p>
                        <p className="text-sm font-semibold text-[#1A1A1A] leading-snug">{profile.motherTitle} {profile.motherName}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#9CA3AF]">Occupation</p>
                        <p className="text-sm font-medium text-[#1A1A1A] leading-snug">{profile.motherOccupation}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#9CA3AF]">City</p>
                        <p className="text-sm font-medium text-[#1A1A1A] leading-snug">{profile.motherCity}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#9CA3AF]">Mobile</p>
                        <p className="text-sm font-medium text-[#6C5CE7] leading-snug">{profile.motherMobile}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Grandparents */}
                {(profile.paternalGrandName || profile.maternalGrandName) && (
                  <>
                    <h4 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-3">Grandparents</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                      {profile.paternalGrandName && (
                        <div className="p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]">
                          <p className="text-xs text-[#9CA3AF] mb-2">Paternal Grandfather</p>
                          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                            <div><p className="text-[10px] text-[#9CA3AF]">Name</p><p className="text-sm font-semibold text-[#1A1A1A] leading-snug">{profile.paternalGrandName}</p></div>
                            <div><p className="text-[10px] text-[#9CA3AF]">Occupation</p><p className="text-sm font-medium text-[#1A1A1A] leading-snug">{profile.paternalGrandOccupation}</p></div>
                            <div><p className="text-[10px] text-[#9CA3AF]">City</p><p className="text-sm font-medium text-[#1A1A1A] leading-snug">{profile.paternalGrandCity}</p></div>
                            <div><p className="text-[10px] text-[#9CA3AF]">Mobile</p><p className="text-sm font-medium text-[#6C5CE7] leading-snug">{profile.paternalGrandMobile}</p></div>
                          </div>
                        </div>
                      )}
                      {profile.maternalGrandName && (
                        <div className="p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]">
                          <p className="text-xs text-[#9CA3AF] mb-2">Maternal Grandfather</p>
                          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                            <div><p className="text-[10px] text-[#9CA3AF]">Name</p><p className="text-sm font-semibold text-[#1A1A1A] leading-snug">{profile.maternalGrandName}</p></div>
                            <div><p className="text-[10px] text-[#9CA3AF]">Occupation</p><p className="text-sm font-medium text-[#1A1A1A] leading-snug">{profile.maternalGrandOccupation}</p></div>
                            <div><p className="text-[10px] text-[#9CA3AF]">City</p><p className="text-sm font-medium text-[#1A1A1A] leading-snug">{profile.maternalGrandCity}</p></div>
                            <div><p className="text-[10px] text-[#9CA3AF]">Mobile</p><p className="text-sm font-medium text-[#6C5CE7] leading-snug">{profile.maternalGrandMobile}</p></div>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* Siblings */}
                {profile.siblings.length > 0 && (
                  <>
                    <h4 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-3">Siblings</h4>
                    <div className="flex flex-col gap-3 mb-5">
                      {profile.siblings.map((sib, i) => (
                        <div key={i} className="flex flex-col gap-2">
                          {/* Sibling + Spouse side by side */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {/* Sibling card */}
                            <div className="p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]">
                              <div className="flex items-center justify-between mb-2">
                                <p className="text-xs text-[#9CA3AF]">{sib.type}</p>
                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                  sib.isMarried ? 'bg-green-50 text-green-700' : 'bg-white text-[#6B7280] border border-[#E5E7EB]'
                                }`}>
                                  {sib.isMarried ? 'Married' : 'Unmarried'}
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                                <div><p className="text-[10px] text-[#9CA3AF]">Name</p><p className="text-sm font-semibold text-[#1A1A1A] leading-snug">{sib.name}</p></div>
                                <div><p className="text-[10px] text-[#9CA3AF]">Occupation</p><p className="text-sm font-medium text-[#1A1A1A] leading-snug">{sib.occupation}</p></div>
                                <div><p className="text-[10px] text-[#9CA3AF]">City</p><p className="text-sm font-medium text-[#1A1A1A] leading-snug">{sib.city}</p></div>
                                <div><p className="text-[10px] text-[#9CA3AF]">Mobile</p><p className="text-sm font-medium text-[#6C5CE7] leading-snug">{sib.mobile}</p></div>
                              </div>
                            </div>
                            {/* Spouse card (same size as sibling) */}
                            {sib.isMarried && sib.spouseName && (
                              <div className="p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]">
                                <p className="text-xs text-[#9CA3AF] mb-2">Spouse</p>
                                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                                  <div><p className="text-[10px] text-[#9CA3AF]">Name</p><p className="text-sm font-semibold text-[#1A1A1A] leading-snug">{sib.spouseName}</p></div>
                                  <div><p className="text-[10px] text-[#9CA3AF]">Occupation</p><p className="text-sm font-medium text-[#1A1A1A] leading-snug">{sib.spouseOccupation}</p></div>
                                  {sib.spouseMobile && <div className="col-span-2"><p className="text-[10px] text-[#9CA3AF]">Mobile</p><p className="text-sm font-medium text-[#6C5CE7] leading-snug">{sib.spouseMobile}</p></div>}
                                </div>
                              </div>
                            )}
                          </div>
                          {/* Father-in-law card */}
                          {sib.isMarried && sib.fatherInLawName && (
                            <div className="p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]">
                              <p className="text-xs text-[#9CA3AF] mb-2">Father-in-law</p>
                              <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                                <div><p className="text-[10px] text-[#9CA3AF]">Name</p><p className="text-sm font-semibold text-[#1A1A1A] leading-snug">{sib.fatherInLawName}</p></div>
                                <div><p className="text-[10px] text-[#9CA3AF]">Occupation</p><p className="text-sm font-medium text-[#1A1A1A] leading-snug">{sib.fatherInLawOccupation}</p></div>
                                <div><p className="text-[10px] text-[#9CA3AF]">City</p><p className="text-sm font-medium text-[#1A1A1A] leading-snug">{sib.fatherInLawCity}</p></div>
                                <div><p className="text-[10px] text-[#9CA3AF]">Mobile</p><p className="text-sm font-medium text-[#6C5CE7] leading-snug">{sib.fatherInLawMobile}</p></div>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* Extended family */}
                {(profile.kakas.length > 0 || profile.mamas.length > 0 || profile.fuvas.length > 0 || profile.mavsas.length > 0) && (
                  <>
                    <h4 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-3">Extended Family</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                      {profile.kakas.map((k, i) => (
                        <div key={`kaka-${i}`} className="p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]">
                          <p className="text-xs text-[#9CA3AF] mb-2">Kaka (Paternal Uncle)</p>
                          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                            <div><p className="text-[10px] text-[#9CA3AF]">Name</p><p className="text-sm font-semibold text-[#1A1A1A] leading-snug">{k.name}</p></div>
                            <div><p className="text-[10px] text-[#9CA3AF]">Occupation</p><p className="text-sm font-medium text-[#1A1A1A] leading-snug">{k.occupation}</p></div>
                            <div><p className="text-[10px] text-[#9CA3AF]">City</p><p className="text-sm font-medium text-[#1A1A1A] leading-snug">{k.city}</p></div>
                            <div><p className="text-[10px] text-[#9CA3AF]">Mobile</p><p className="text-sm font-medium text-[#6C5CE7] leading-snug">{k.mobile}</p></div>
                          </div>
                        </div>
                      ))}
                      {profile.mamas.map((m, i) => (
                        <div key={`mama-${i}`} className="p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]">
                          <p className="text-xs text-[#9CA3AF] mb-2">Mama (Maternal Uncle)</p>
                          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                            <div><p className="text-[10px] text-[#9CA3AF]">Name</p><p className="text-sm font-semibold text-[#1A1A1A] leading-snug">{m.name}</p></div>
                            <div><p className="text-[10px] text-[#9CA3AF]">Occupation</p><p className="text-sm font-medium text-[#1A1A1A] leading-snug">{m.occupation}</p></div>
                            <div><p className="text-[10px] text-[#9CA3AF]">City</p><p className="text-sm font-medium text-[#1A1A1A] leading-snug">{m.city}</p></div>
                            <div><p className="text-[10px] text-[#9CA3AF]">Mobile</p><p className="text-sm font-medium text-[#6C5CE7] leading-snug">{m.mobile}</p></div>
                          </div>
                        </div>
                      ))}
                      {profile.fuvas.map((f, i) => (
                        <div key={`fuva-${i}`} className="p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]">
                          <p className="text-xs text-[#9CA3AF] mb-2">Fuva (Paternal Aunt's Husband)</p>
                          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                            <div><p className="text-[10px] text-[#9CA3AF]">Name</p><p className="text-sm font-semibold text-[#1A1A1A] leading-snug">{f.name}</p></div>
                            <div><p className="text-[10px] text-[#9CA3AF]">Occupation</p><p className="text-sm font-medium text-[#1A1A1A] leading-snug">{f.occupation}</p></div>
                            <div><p className="text-[10px] text-[#9CA3AF]">City</p><p className="text-sm font-medium text-[#1A1A1A] leading-snug">{f.city}</p></div>
                            <div><p className="text-[10px] text-[#9CA3AF]">Mobile</p><p className="text-sm font-medium text-[#6C5CE7] leading-snug">{f.mobile}</p></div>
                          </div>
                        </div>
                      ))}
                      {profile.mavsas.map((mv, i) => (
                        <div key={`mavsa-${i}`} className="p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]">
                          <p className="text-xs text-[#9CA3AF] mb-2">Mavsa (Maternal Aunt's Husband)</p>
                          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                            <div><p className="text-[10px] text-[#9CA3AF]">Name</p><p className="text-sm font-semibold text-[#1A1A1A] leading-snug">{mv.name}</p></div>
                            <div><p className="text-[10px] text-[#9CA3AF]">Occupation</p><p className="text-sm font-medium text-[#1A1A1A] leading-snug">{mv.occupation}</p></div>
                            <div><p className="text-[10px] text-[#9CA3AF]">City</p><p className="text-sm font-medium text-[#1A1A1A] leading-snug">{mv.city}</p></div>
                            <div><p className="text-[10px] text-[#9CA3AF]">Mobile</p><p className="text-sm font-medium text-[#6C5CE7] leading-snug">{mv.mobile}</p></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* Addresses */}
                {profile.addresses.length > 0 && (
                  <>
                    <h4 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-3">Addresses</h4>
                    <div className="flex flex-col gap-2">
                      {profile.addresses.map((addr, i) => (
                        <div key={i} className="p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB] flex items-start gap-3">
                          <MapPin className="w-3.5 h-3.5 text-[#6C5CE7] mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-xs font-semibold text-[#6C5CE7] mb-0.5">{addr.label} Address</p>
                            <p className="text-sm text-[#1A1A1A]">{addr.line1}</p>
                            <p className="text-xs text-[#6B7280]">{addr.city}, {addr.state} — {addr.pincode}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </SectionCard>

              {/* ── Partner Expectations ── */}
              {profile.expectations && (
                <SectionCard title="Partner Expectations" icon={Heart}>
                  <p className="text-sm text-[#6B7280] leading-relaxed italic">"{profile.expectations}"</p>
                </SectionCard>
              )}

            </div>
          </div>
        </main>
      </div>

      <AppNavbar />

      {/* Report modal */}
      <AnimatePresence>
        {reportOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
            onClick={() => setReportOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-[#1A1A1A] font-semibold">Report Profile</h3>
                <button onClick={() => setReportOpen(false)} className="text-[#6B7280] hover:text-[#1A1A1A] transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-[#6B7280] mb-4">Why are you reporting this profile?</p>
              <div className="flex flex-col gap-2 mb-5">
                {['Fake Profile', 'Inappropriate Content', 'Harassment', 'Scam / Fraud', 'Other'].map((reason) => (
                  <button
                    key={reason}
                    onClick={() => setSelectedReason(reason)}
                    className={`text-left px-4 py-3 rounded-xl border text-sm transition-colors ${
                      selectedReason === reason
                        ? 'border-[#EF4444] bg-[#FEF2F2] text-[#EF4444]'
                        : 'border-[#E5E7EB] text-[#1A1A1A] hover:border-[#EF4444] hover:bg-[#FEF2F2]'
                    }`}
                  >
                    {reason}
                  </button>
                ))}
              </div>
              <button
                onClick={() => { setReportOpen(false); setSelectedReason(''); }}
                disabled={!selectedReason}
                className="w-full py-3 rounded-xl bg-[#EF4444] text-white font-medium text-sm hover:bg-[#DC2626] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Submit Report
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Logout modal */}
      <AnimatePresence>
        {showLogout && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="bg-white rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm mx-4"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 bg-[#FEF2F2] rounded-xl flex items-center justify-center">
                  <LogOut className="w-5 h-5 text-[#EF4444]" />
                </div>
                <button onClick={() => setShowLogout(false)} className="text-[#9CA3AF] hover:text-[#1A1A1A] transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <h3 className="text-[#1A1A1A] font-semibold text-base mb-1">Log out of Wani Connect?</h3>
              <p className="text-sm text-[#6B7280] mb-5 leading-relaxed">
                You'll be returned to the login screen. Your data and matches will be saved.
              </p>
              <div className="flex gap-3">
                <button onClick={() => setShowLogout(false)} className="flex-1 py-2.5 border border-[#E5E7EB] rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F8F9FB] transition-colors">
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
