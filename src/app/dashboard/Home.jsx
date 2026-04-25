import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart, MessageCircle, Settings,
  Eye, TrendingUp, Star, MapPin, Briefcase, ChevronRight,
  Sparkles, LogOut, X, User,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { useTranslation } from 'react-i18next';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils } from '../common/navbar';

const statsMeta = [
  { valueKey: 'home.stats.profileViewsValue',  icon: Eye,        color: '#6C5CE7', bg: '#6C5CE715', labelKey: 'home.stats.profileViews',  deltaKey: 'home.stats.profileViewsDelta'  },
  { valueKey: 'home.stats.totalMatchesValue',  icon: Heart,      color: '#E84393', bg: '#E8439315', labelKey: 'home.stats.totalMatches',   deltaKey: 'home.stats.totalMatchesDelta'   },
  { valueKey: 'home.stats.interestsSentValue', icon: Star,       color: '#22C55E', bg: '#22C55E15', labelKey: 'home.stats.interestsSent',  deltaKey: 'home.stats.interestsSentDelta'  },
  { valueKey: 'home.stats.profileScoreValue',  icon: TrendingUp, color: '#F59E0B', bg: '#F59E0B15', labelKey: 'home.stats.profileScore',   deltaKey: 'home.stats.profileScoreDelta'   },
];

const recentMatches = [
  { id: '1', name: 'Priya Sharma',  age: 26, location: 'Mumbai', occupation: 'Product Manager',     compatibility: 95,
    photo: 'https://images.unsplash.com/photo-1645856048695-8ca6260c1f10?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxpbmRpYW4lMjBicmlkZSUyMHBvcnRyYWl0JTIwcHJvZmVzc2lvbmFsfGVufDF8fHx8MTc3NjQyMzg3NHww&ixlib=rb-4.1.0&q=80&w=400' },
  { id: '2', name: 'Ananya Desai',  age: 25, location: 'Bangalore', occupation: 'Data Scientist',   compatibility: 88,
    photo: 'https://images.unsplash.com/photo-1577878317861-2a54eb46ed42?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxpbmRpYW4lMjB3b21hbiUyMHByb2Zlc3Npb25hbCUyMGhlYWRzaG90fGVufDF8fHx8MTc3NjMyOTQ3N3ww&ixlib=rb-4.1.0&q=80&w=400' },
  { id: '3', name: 'Rahul Patel',   age: 28, location: 'Pune',     occupation: 'Software Engineer', compatibility: 92,
    photo: 'https://images.unsplash.com/photo-1766763845727-6970fb9b5295?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxpbmRpYW4lMjBncm9vbSUyMHByb2Zlc3Npb25hbCUyMHBvcnRyYWl0fGVufDF8fHx8MTc3NjQyMzg3NHww&ixlib=rb-4.1.0&q=80&w=400' },
];



export function HomeScreen() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [showLogout,   setShowLogout]  = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);

  const stats = statsMeta.map((s) => ({
    ...s,
    value: t(s.valueKey),
    label: t(s.labelKey),
    delta: t(s.deltaKey),
  }));

  const activities = [
    { text: t('home.activities.act1', { name: 'Priya Sharma' }),   time: t('home.time.2minAgo'),   dot: '#6C5CE7' },
    { text: t('home.activities.act2', { name: 'Arjun Singh' }),    time: t('home.time.1hrAgo'),    dot: '#E84393' },
    { text: t('home.activities.act3', { name: 'Ananya' }),         time: t('home.time.3hrsAgo'),   dot: '#22C55E' },
    { text: t('home.activities.act4'),                             time: t('home.time.yesterday'), dot: '#F59E0B' },
  ];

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
    <div className="flex h-screen bg-[#F8F9FB] overflow-hidden">
      {/* Desktop sidebar */}
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>



      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Top bar */}
        <header className="bg-white border-b border-[#E5E7EB] px-4 sm:px-6 py-3.5 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              onClick={() => navigate('/home')}
              className="hidden lg:flex items-center justify-center w-9 h-9 bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] rounded-xl flex-shrink-0"
            >
              <Heart className="w-5 h-5 text-white fill-white" />
            </button>
            <div>
              <h1 className="text-[#1A1A1A] font-semibold text-base sm:text-xl leading-tight">{t('home.greeting', { name: 'Atharva' })}</h1>
              <p className="text-[#6B7280] text-xs sm:text-sm hidden sm:block">{t('home.subtitle')}</p>
            </div>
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
                  <p className="text-xs text-[#6B7280]">{t('home.freePlan')}</p>
                </div>
              </button>

              {/* Dropdown menu */}
              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-52 bg-white border border-[#E5E7EB] rounded-2xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden z-40"
                  >
                    {/* Profile header */}
                    <div className="px-4 py-3 border-b border-[#E5E7EB]">
                      <p className="text-sm font-semibold text-[#1A1A1A]">Atharva Wani</p>
                      <p className="text-xs text-[#6B7280]">atharva@example.com</p>
                    </div>
                    {/* Menu items */}
                    <div className="py-1">
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/profile/me/view'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] hover:bg-[#F8F9FB] transition-colors"
                      >
                        <User className="w-4 h-4 text-[#6B7280]" />
                        {t('home.viewProfile')}
                      </button>
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/settings'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] hover:bg-[#F8F9FB] transition-colors"
                      >
                        <Settings className="w-4 h-4 text-[#6B7280]" />
                        {t('home.settings')}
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
        <main className="flex-1 overflow-y-auto px-3 pt-3 sm:px-6 sm:pt-6 pb-20 lg:pb-6">

          {/* Stats row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
            {stats.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
                className="bg-white rounded-2xl p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: stat.bg }}>
                    <stat.icon className="w-5 h-5" style={{ color: stat.color }} />
                  </div>
                  <span className="text-xs text-[#6B7280]">{stat.delta}</span>
                </div>
                <p className="text-2xl font-semibold text-[#1A1A1A]">{stat.value}</p>
                <p className="text-sm text-[#6B7280] mt-0.5">{stat.label}</p>
              </motion.div>
            ))}
          </div>

          {/* Two-column content */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">

            {/* Left: Recent Matches */}
            <div className="lg:col-span-2 flex flex-col gap-4 sm:gap-6">
              <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E7EB]">
                  <h2 className="text-[#1A1A1A] text-base font-semibold">{t('home.recentMatches')}</h2>
                  <button
                    onClick={() => navigate('/search')}
                    className="text-sm text-[#6C5CE7] font-medium flex items-center gap-1 hover:underline"
                  >
                    {t('home.viewAll')} <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="divide-y divide-[#E5E7EB]">
                  {recentMatches.map((match, i) => (
                    <motion.div
                      key={match.id}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.2 + i * 0.07 }}
                      className="flex items-center gap-4 px-6 py-4 hover:bg-[#F8F9FB] transition-colors cursor-pointer"
                      onClick={() => navigate(`/profile/${match.id}`)}
                    >
                      <div className="relative flex-shrink-0">
                        <ImageWithFallback
                          src={match.photo}
                          alt={match.name}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                        <span className="absolute -bottom-1 -right-1 bg-[#22C55E] w-3.5 h-3.5 rounded-full border-2 border-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-[#1A1A1A] text-sm">{match.name}, {match.age}</p>
                        <div className="flex items-center gap-3 mt-0.5">
                          <span className="flex items-center gap-1 text-xs text-[#6B7280]">
                            <MapPin className="w-3 h-3" /> {match.location}
                          </span>
                          <span className="flex items-center gap-1 text-xs text-[#6B7280]">
                            <Briefcase className="w-3 h-3" /> {match.occupation}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <div className="flex items-center gap-1.5 bg-[#6C5CE715] px-2.5 py-1 rounded-full">
                          <Sparkles className="w-3 h-3 text-[#6C5CE7]" />
                          <span className="text-xs font-medium text-[#6C5CE7]">{match.compatibility}%</span>
                        </div>
                        <button
                          onClick={(e) => { e.stopPropagation(); }}
                          className="w-8 h-8 bg-[#E8439315] rounded-full flex items-center justify-center hover:bg-[#E84393] hover:text-white text-[#E84393] transition-colors"
                        >
                          <Heart className="w-4 h-4" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>             
            </div>

            {/* Right: Activity + Profile Strength */}
            <div className="flex flex-col gap-4 sm:gap-6">

              {/* Profile Strength */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="bg-white rounded-2xl p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]"
              >
                <h2 className="text-[#1A1A1A] text-base font-semibold mb-4">{t('home.profileStrength')}</h2>
                <div className="flex items-center justify-center mb-4">
                  <div className="relative w-28 h-28">
                    <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                      <circle cx="50" cy="50" r="40" fill="none" stroke="#E5E7EB" strokeWidth="8" />
                      <circle
                        cx="50" cy="50" r="40" fill="none"
                        stroke="#6C5CE7" strokeWidth="8"
                        strokeDasharray="251.2"
                        strokeDashoffset="37.68"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-semibold text-[#1A1A1A]">{t('home.profileScoreValue')}</span>
                      <span className="text-xs text-[#6B7280]">{t('home.strong')}</span>
                    </div>
                  </div>
                </div>
                {[
                  { labelKey: 'home.photos',      done: true },
                  { labelKey: 'home.bio',         done: true },
                  { labelKey: 'home.preferences', done: true },
                  { labelKey: 'home.horoscope',   done: false },
                ].map((item) => (
                  <div key={item.labelKey} className="flex items-center justify-between py-1.5">
                    <span className="text-sm text-[#6B7280]">{t(item.labelKey)}</span>
                    <span className={`text-xs font-medium ${item.done ? 'text-[#22C55E]' : 'text-[#F59E0B]'}`}>
                      {item.done ? t('home.done') : t('home.add')}
                    </span>
                  </div>
                ))}
                <button
                  onClick={() => navigate('/profile/me/edit')}
                  className="mt-3 w-full border border-[#6C5CE7] text-[#6C5CE7] rounded-xl py-2 text-sm font-medium hover:bg-[#6C5CE715] transition-colors"
                >
                  {t('home.editProfile')}
                </button>
              </motion.div>

              {/* Recent Activity */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 }}
                className="bg-white rounded-2xl p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.05)] flex-1"
              >
                <h2 className="text-[#1A1A1A] text-base font-semibold mb-4">{t('home.recentActivity')}</h2>
                <div className="flex flex-col gap-3">
                  {activities.map((act, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ backgroundColor: act.dot }} />
                      <div>
                        <p className="text-sm text-[#1A1A1A] leading-snug">{act.text}</p>
                        <p className="text-xs text-[#6B7280] mt-0.5">{act.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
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
              <h3 className="text-[#1A1A1A] font-semibold text-base mb-1">{t('home.logout.title')}</h3>
              <p className="text-sm text-[#6B7280] mb-5 leading-relaxed">
                {t('home.logout.message')}
              </p>
              <div className="flex gap-3">
                <button onClick={() => setShowLogout(false)} className="flex-1 py-2.5 border border-[#E5E7EB] rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F8F9FB] transition-colors">
                  {t('home.logout.stay')}
                </button>
                <button onClick={() => navigate('/')} className="flex-1 py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors">
                  {t('home.logout.confirm')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}