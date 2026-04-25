import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart, Users, MessageCircle, Settings, CreditCard,
  LogOut, User, Bell, Lock, Eye, Shield, HelpCircle,
  ChevronRight, X, AlertTriangle, Check, Camera, Mail,
  Phone, Globe, Trash2, Download, Moon, Volume2, EyeOff,
  UserX, Flag, MessageSquare, Key, Smartphone, Clock,
  ToggleLeft, Info
} from 'lucide-react';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils } from '../common/navbar';

/* ─── Toggle switch ───────────────────────────────────────────────────────── */
function Toggle({ enabled, onToggle, disabled }) {
  return (
    <button
      onClick={onToggle}
      disabled={disabled}
      className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${
        disabled ? 'opacity-40 cursor-not-allowed' : ''
      } ${enabled ? 'bg-[#6C5CE7]' : 'bg-[#D1D5DB]'}`}
    >
      <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${enabled ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  );
}

/* ─── Panel: modal overlay ────────────────────────────────────────────────── */
function Panel({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.15 }}
        className="bg-white rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] w-full max-w-md mx-4 overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E7EB]">
          <h3 className="text-base font-semibold text-[#1A1A1A]">{title}</h3>
          <button onClick={onClose} className="text-[#9CA3AF] hover:text-[#1A1A1A] transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </motion.div>
    </div>
  );
}

/* ─── Logout modal ────────────────────────────────────────────────────────── */
function LogoutModal({ onConfirm, onClose }) {
  return (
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
          <button onClick={onClose} className="text-[#9CA3AF] hover:text-[#1A1A1A] transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <h3 className="text-[#1A1A1A] font-semibold text-base mb-1">Log out of Wani Connect?</h3>
        <p className="text-sm text-[#6B7280] mb-5 leading-relaxed">
          You'll be returned to the login screen. Your data and matches will be saved.
        </p>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 border border-[#E5E7EB] rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F8F9FB] transition-colors">
            Stay
          </button>
          <button onClick={onConfirm} className="flex-1 py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors">
            Log Out
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ─── Delete account modal ────────────────────────────────────────────────── */
function DeleteAccountModal({ onConfirm, onClose }) {
  const [typed, setTyped] = useState('');
  return (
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
            <AlertTriangle className="w-5 h-5 text-[#EF4444]" />
          </div>
          <button onClick={onClose} className="text-[#9CA3AF] hover:text-[#1A1A1A] transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <h3 className="text-[#1A1A1A] font-semibold text-base mb-1">Delete Account?</h3>
        <p className="text-sm text-[#6B7280] mb-4 leading-relaxed">
          This is <strong>permanent</strong>. All your matches, messages, and profile data will be deleted and cannot be recovered.
        </p>
        <p className="text-xs text-[#6B7280] mb-2">Type <strong>DELETE</strong> to confirm</p>
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="Type DELETE"
          className="w-full border border-[#E5E7EB] rounded-xl px-3 py-2.5 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-[#EF4444]/30 focus:border-[#EF4444]"
        />
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 border border-[#E5E7EB] rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F8F9FB] transition-colors">
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={typed !== 'DELETE'}
            className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-colors ${
              typed === 'DELETE' ? 'bg-[#EF4444] text-white hover:bg-[#DC2626]' : 'bg-[#F3F4F6] text-[#D1D5DB] cursor-not-allowed'
            }`}
          >
            Delete Account
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ─── Change password panel ───────────────────────────────────────────────── */
function ChangePasswordPanel({ onClose, onSave }) {
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [show, setShow] = useState({ current: false, next: false, confirm: false });
  const [error, setError] = useState('');

  const handleSave = () => {
    if (!form.current) { setError('Enter your current password.'); return; }
    if (form.next.length < 8) { setError('New password must be at least 8 characters.'); return; }
    if (form.next !== form.confirm) { setError('Passwords do not match.'); return; }
    setError('');
    onSave();
  };

  return (
    <Panel title="Change Password" onClose={onClose}>
      <div className="space-y-4">
        {['current', 'next', 'confirm'].map((field) => (
          <div key={field}>
            <label className="block text-xs font-medium text-[#6B7280] mb-1.5 capitalize">
              {field === 'next' ? 'New Password' : field === 'confirm' ? 'Confirm New Password' : 'Current Password'}
            </label>
            <div className="relative">
              <input
                type={show[field] ? 'text' : 'password'}
                value={form[field]}
                onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                className="w-full border border-[#E5E7EB] rounded-xl px-3 py-2.5 text-sm pr-10 focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/30 focus:border-[#6C5CE7]"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShow({ ...show, [field]: !show[field] })}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#6B7280]"
              >
                {show[field] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        ))}
        {error && <p className="text-xs text-[#EF4444]">{error}</p>}
        {form.next && form.next.length >= 8 && (
          <div className="flex gap-1">
            {[
              form.next.length >= 8,
              /[A-Z]/.test(form.next),
              /[0-9]/.test(form.next),
              /[^A-Za-z0-9]/.test(form.next),
            ].map((met, i) => (
              <div key={i} className={`flex-1 h-1 rounded-full ${met ? 'bg-[#22C55E]' : 'bg-[#E5E7EB]'}`} />
            ))}
          </div>
        )}
        <button onClick={handleSave} className="w-full py-2.5 bg-[#6C5CE7] text-white text-sm font-medium rounded-xl hover:bg-[#5B4CD6] transition-colors">
          Update Password
        </button>
      </div>
    </Panel>
  );
}

/* ─── Edit profile panel ──────────────────────────────────────────────────── */
function EditProfilePanel({ onClose, onSave }) {
  const [form, setForm] = useState({ name: 'Aarav Mehta', email: 'aarav@email.com', phone: '+91 98765 43210', bio: 'Software engineer from Mumbai. Love travelling and cooking.' });
  return (
    <Panel title="Edit Profile" onClose={onClose}>
      <div className="space-y-4">
        {/* Avatar */}
        <div className="flex items-center gap-4 pb-2">
          <div className="relative">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] flex items-center justify-center text-white text-xl font-semibold">A</div>
            <button className="absolute -bottom-1 -right-1 w-6 h-6 bg-[#6C5CE7] rounded-full flex items-center justify-center shadow">
              <Camera className="w-3 h-3 text-white" />
            </button>
          </div>
          <div>
            <p className="text-sm font-medium text-[#1A1A1A]">Profile Photo</p>
            <p className="text-xs text-[#9CA3AF]">Click icon to change</p>
          </div>
        </div>
        {[
          { key: 'name',  label: 'Full Name',    icon: User,  type: 'text' },
          { key: 'email', label: 'Email Address', icon: Mail,  type: 'email' },
          { key: 'phone', label: 'Phone Number',  icon: Phone, type: 'tel' },
        ].map(({ key, label, icon: Icon, type }) => (
          <div key={key}>
            <label className="block text-xs font-medium text-[#6B7280] mb-1.5">{label}</label>
            <div className="relative">
              <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]" />
              <input
                type={type}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                className="w-full border border-[#E5E7EB] rounded-xl pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/30 focus:border-[#6C5CE7]"
              />
            </div>
          </div>
        ))}
        <div>
          <label className="block text-xs font-medium text-[#6B7280] mb-1.5">About Me</label>
          <textarea
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            maxLength={200}
            rows={3}
            className="w-full border border-[#E5E7EB] rounded-xl px-3 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/30 focus:border-[#6C5CE7]"
          />
          <p className="text-xs text-[#9CA3AF] text-right mt-1">{form.bio.length}/200</p>
        </div>
        <button onClick={onSave} className="w-full py-2.5 bg-[#6C5CE7] text-white text-sm font-medium rounded-xl hover:bg-[#5B4CD6] transition-colors">
          Save Changes
        </button>
      </div>
    </Panel>
  );
}

/* ─── Main ────────────────────────────────────────────────────────────────── */
export function SettingsScreen() {
  const navigate  = useNavigate();
  const [activeSection,  setActiveSection]  = useState('account');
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

  /* ── modals / panels ── */
  const [modal, setModal] = useState(null); // 'logout' | 'deleteAccount' | 'editProfile' | 'changePassword'

  /* ── toast ── */
  const [toast, setToast] = useState('');
  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  /* ── account toggles ── */
  const [twoFA,           setTwoFA]           = useState(false);
  const [loginAlerts,     setLoginAlerts]      = useState(true);

  /* ── privacy toggles ── */
  const [profileVisible,  setProfileVisible]   = useState(true);
  const [showOnline,      setShowOnline]        = useState(true);
  const [showLastSeen,    setShowLastSeen]      = useState(false);
  const [showPhotosTo,    setShowPhotosTo]      = useState('matches'); // 'all' | 'matches' | 'none'
  const [readReceipts,    setReadReceipts]      = useState(true);
  const [showDistance,    setShowDistance]      = useState(true);

  /* ── notifications ── */
  const [notifMatches,    setNotifMatches]      = useState(true);
  const [notifMessages,   setNotifMessages]     = useState(true);
  const [notifProfileViews, setNotifProfileViews] = useState(false);
  const [notifInterests,  setNotifInterests]    = useState(true);
  const [notifEmail,      setNotifEmail]        = useState(true);
  const [notifSounds,     setNotifSounds]       = useState(true);

  /* ── appearance ── */
  const [darkMode,        setDarkMode]          = useState(false);
  const [language,        setLanguage]          = useState('English');

  /* ── sections nav ── */
  const sections = [
    { id: 'account',       icon: User,        label: 'Account',        desc: 'Profile, password, security' },
    { id: 'privacy',       icon: Shield,      label: 'Privacy',        desc: 'Visibility & data controls' },
    { id: 'notifications', icon: Bell,        label: 'Notifications',  desc: 'Alerts & email preferences' },
    { id: 'subscription',  icon: CreditCard,  label: 'Subscription',   desc: 'Plans, billing & upgrades' },
    { id: 'appearance',    icon: Moon,        label: 'Appearance',     desc: 'Theme & language' },
    { id: 'support',       icon: HelpCircle,  label: 'Help & Support', desc: 'FAQs, contact, report' },
    { id: 'danger',        icon: AlertTriangle, label: 'Manage Account',  desc: 'Delete or deactivate' },
  ];

  const handleLogout     = () => { setModal(null); navigate('/'); };
  const handleDeleteAcct = () => { setModal(null); navigate('/'); };

  /* ─── render section content ─────────────────────────────────────────── */
  const renderSection = () => {
    switch (activeSection) {

      /* ── ACCOUNT ── */
      case 'account': return (
        <div className="flex flex-col gap-5">
          {/* Profile card */}
          <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] p-6 flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] flex items-center justify-center text-white text-2xl font-bold flex-shrink-0">A</div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-[#1A1A1A] text-base">Aarav Mehta</p>
              <p className="text-sm text-[#6B7280]">aarav@email.com · +91 98765 43210</p>
              <p className="text-xs text-[#9CA3AF] mt-0.5">Member since Jan 2026 · Premium Plan</p>
            </div>
            <button
              onClick={() => setModal('editProfile')}
              className="px-4 py-2 bg-[#6C5CE715] text-[#6C5CE7] text-sm font-medium rounded-xl hover:bg-[#6C5CE725] transition-colors flex-shrink-0"
            >
              Edit Profile
            </button>
          </div>

          {/* Security */}
          <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E7EB]">
              <p className="text-sm font-semibold text-[#1A1A1A]">Security</p>
            </div>
            <div className="divide-y divide-[#F3F4F6]">
              <button
                onClick={() => setModal('changePassword')}
                className="w-full flex items-center gap-4 px-6 py-4 hover:bg-[#F8F9FB] transition-colors text-left"
              >
                <div className="w-9 h-9 bg-[#6C5CE715] rounded-xl flex items-center justify-center flex-shrink-0">
                  <Key className="w-4 h-4 text-[#6C5CE7]" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-[#1A1A1A]">Change Password</p>
                  <p className="text-xs text-[#9CA3AF]">Last changed 2 months ago</p>
                </div>
                <ChevronRight className="w-4 h-4 text-[#D1D5DB]" />
              </button>
              <div className="flex items-center gap-4 px-6 py-4">
                <div className="w-9 h-9 bg-[#22C55E15] rounded-xl flex items-center justify-center flex-shrink-0">
                  <Smartphone className="w-4 h-4 text-[#22C55E]" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-[#1A1A1A]">Two-Factor Authentication</p>
                  <p className="text-xs text-[#9CA3AF]">{twoFA ? 'Enabled via authenticator app' : 'Not enabled — add extra security'}</p>
                </div>
                <Toggle enabled={twoFA} onToggle={() => { setTwoFA(!twoFA); showToast(twoFA ? '2FA disabled.' : '2FA enabled. Keep your device safe.'); }} />
              </div>
              <div className="flex items-center gap-4 px-6 py-4">
                <div className="w-9 h-9 bg-[#F59E0B15] rounded-xl flex items-center justify-center flex-shrink-0">
                  <Bell className="w-4 h-4 text-[#F59E0B]" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-[#1A1A1A]">Login Alerts</p>
                  <p className="text-xs text-[#9CA3AF]">Get notified of new sign-ins to your account</p>
                </div>
                <Toggle enabled={loginAlerts} onToggle={() => { setLoginAlerts(!loginAlerts); showToast('Login alerts ' + (!loginAlerts ? 'enabled.' : 'disabled.')); }} />
              </div>
            </div>
          </div>

          {/* Linked accounts */}
          <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E7EB]">
              <p className="text-sm font-semibold text-[#1A1A1A]">Linked Accounts</p>
            </div>
            <div className="divide-y divide-[#F3F4F6]">
              {[
                { label: 'Google',   icon: Globe,  linked: true,  color: '#EF4444' },
                { label: 'Phone',    icon: Phone,  linked: true,  color: '#22C55E' },
                { label: 'Facebook', icon: Users,  linked: false, color: '#1877F2' },
              ].map((acc) => (
                <div key={acc.label} className="flex items-center gap-4 px-6 py-3.5">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${acc.color}15` }}>
                    <acc.icon className="w-4 h-4" style={{ color: acc.color }} />
                  </div>
                  <p className="flex-1 text-sm font-medium text-[#1A1A1A]">{acc.label}</p>
                  {acc.linked
                    ? <span className="text-xs text-[#22C55E] font-medium bg-[#22C55E15] px-2 py-0.5 rounded-full">Connected</span>
                    : <button onClick={() => showToast(`${acc.label} account linked.`)} className="text-xs text-[#6C5CE7] font-medium hover:underline">Connect</button>
                  }
                </div>
              ))}
            </div>
          </div>

          {/* Data */}
          <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E7EB]">
              <p className="text-sm font-semibold text-[#1A1A1A]">Your Data</p>
            </div>
            <button
              onClick={() => showToast('Your data export has been queued. You will receive an email shortly.')}
              className="w-full flex items-center gap-4 px-6 py-4 hover:bg-[#F8F9FB] transition-colors text-left"
            >
              <div className="w-9 h-9 bg-[#6C5CE715] rounded-xl flex items-center justify-center flex-shrink-0">
                <Download className="w-4 h-4 text-[#6C5CE7]" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-[#1A1A1A]">Download My Data</p>
                <p className="text-xs text-[#9CA3AF]">Get a copy of all your data (profile, messages, history)</p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#D1D5DB]" />
            </button>
          </div>
        </div>
      );

      /* ── PRIVACY ── */
      case 'privacy': return (
        <div className="flex flex-col gap-5">
          <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E7EB]">
              <p className="text-sm font-semibold text-[#1A1A1A]">Profile Visibility</p>
            </div>
            <div className="divide-y divide-[#F3F4F6]">
              {[
                { label: 'Show My Profile', sub: 'Your profile appears in search results and recommendations', val: profileVisible, set: (v) => { setProfileVisible(v); showToast(v ? 'Profile is now visible.' : 'Profile hidden from search.'); } },
                { label: 'Show Online Status', sub: 'Others can see the green dot when you\'re active', val: showOnline, set: (v) => { setShowOnline(v); showToast('Online status ' + (v ? 'visible.' : 'hidden.')); } },
                { label: 'Show Last Seen', sub: 'Show when you were last active on the app', val: showLastSeen, set: (v) => { setShowLastSeen(v); showToast('Last seen ' + (v ? 'enabled.' : 'hidden.')); } },
                { label: 'Read Receipts', sub: 'Let others know when you\'ve read their messages', val: readReceipts, set: (v) => { setReadReceipts(v); showToast('Read receipts ' + (v ? 'on.' : 'off.')); } },
                { label: 'Show Distance', sub: 'Display approximate distance on your profile card', val: showDistance, set: (v) => { setShowDistance(v); showToast('Distance display ' + (v ? 'enabled.' : 'disabled.')); } },
              ].map(({ label, sub, val, set }) => (
                <div key={label} className="flex items-center gap-4 px-6 py-4">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-[#1A1A1A]">{label}</p>
                    <p className="text-xs text-[#9CA3AF] mt-0.5">{sub}</p>
                  </div>
                  <Toggle enabled={val} onToggle={() => set(!val)} />
                </div>
              ))}
            </div>
          </div>
          {/* Photo privacy */}
          <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E7EB]">
              <p className="text-sm font-semibold text-[#1A1A1A]">Photo Visibility</p>
            </div>
            <div className="px-6 py-4 flex flex-col gap-2">
              <p className="text-xs text-[#9CA3AF] mb-1">Who can see your photos</p>
              {[
                { val: 'all',     label: 'Everyone',          sub: 'All users can view your photos' },
                { val: 'matches', label: 'Matches Only',      sub: 'Only people you\'ve matched with' },
                { val: 'none',    label: 'No One',            sub: 'Photos hidden from all users' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  onClick={() => { setShowPhotosTo(opt.val); showToast(`Photos visible to: ${opt.label}`); }}
                  className={`flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${
                    showPhotosTo === opt.val ? 'border-[#6C5CE7] bg-[#6C5CE715]' : 'border-[#E5E7EB] hover:bg-[#F8F9FB]'
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${showPhotosTo === opt.val ? 'border-[#6C5CE7]' : 'border-[#D1D5DB]'}`}>
                    {showPhotosTo === opt.val && <div className="w-2 h-2 rounded-full bg-[#6C5CE7]" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#1A1A1A]">{opt.label}</p>
                    <p className="text-xs text-[#9CA3AF]">{opt.sub}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
          {/* Blocked users */}
          <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E7EB]">
              <p className="text-sm font-semibold text-[#1A1A1A]">Blocked Users</p>
            </div>
            <div className="px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-[#EF444415] rounded-xl flex items-center justify-center">
                  <UserX className="w-4 h-4 text-[#EF4444]" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[#1A1A1A]">Manage Blocked List</p>
                  <p className="text-xs text-[#9CA3AF]">2 users currently blocked</p>
                </div>
              </div>
              <button onClick={() => showToast('Blocked users list (feature coming soon).')} className="text-sm text-[#6C5CE7] font-medium hover:underline">
                View
              </button>
            </div>
          </div>
        </div>
      );

      /* ── NOTIFICATIONS ── */
      case 'notifications': return (
        <div className="flex flex-col gap-5">
          <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E7EB]">
              <p className="text-sm font-semibold text-[#1A1A1A]">Push Notifications</p>
            </div>
            <div className="divide-y divide-[#F3F4F6]">
              {[
                { label: 'New Matches',       sub: 'When someone matches with you',         val: notifMatches,      set: setNotifMatches },
                { label: 'New Messages',      sub: 'When you receive a message',             val: notifMessages,     set: setNotifMessages },
                { label: 'Profile Views',     sub: 'When someone views your profile',        val: notifProfileViews, set: setNotifProfileViews },
                { label: 'Interests Received',sub: 'When someone sends you an interest',     val: notifInterests,    set: setNotifInterests },
                { label: 'In-App Sounds',     sub: 'Play sound for notifications',           val: notifSounds,       set: setNotifSounds },
              ].map(({ label, sub, val, set }) => (
                <div key={label} className="flex items-center gap-4 px-6 py-4">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-[#1A1A1A]">{label}</p>
                    <p className="text-xs text-[#9CA3AF] mt-0.5">{sub}</p>
                  </div>
                  <Toggle enabled={val} onToggle={() => { set(!val); showToast(`${label} notifications ${!val ? 'on' : 'off'}.`); }} />
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E7EB]">
              <p className="text-sm font-semibold text-[#1A1A1A]">Email Notifications</p>
            </div>
            <div className="flex items-center gap-4 px-6 py-4">
              <div className="flex-1">
                <p className="text-sm font-medium text-[#1A1A1A]">Weekly Digest & Updates</p>
                <p className="text-xs text-[#9CA3AF] mt-0.5">Summary of new matches and activity</p>
              </div>
              <Toggle enabled={notifEmail} onToggle={() => { setNotifEmail(!notifEmail); showToast('Email notifications ' + (!notifEmail ? 'enabled.' : 'disabled.')); }} />
            </div>
          </div>
          <div className="bg-[#6C5CE715] rounded-2xl p-4 flex items-start gap-3">
            <Info className="w-4 h-4 text-[#6C5CE7] flex-shrink-0 mt-0.5" />
            <p className="text-xs text-[#6C5CE7] leading-relaxed">
              You can also manage notification preferences per-type from the bell icon in the top bar of any screen.
            </p>
          </div>
        </div>
      );

      /* ── SUBSCRIPTION ── */
      case 'subscription': return (
        <div className="flex flex-col gap-5">
          {/* Current plan */}
          <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-xs font-semibold text-[#9CA3AF] uppercase tracking-wider">Current Plan</p>
                <p className="text-xl font-bold text-[#1A1A1A] mt-0.5">Free</p>
              </div>
              <div className="w-12 h-12 bg-[#6B728015] rounded-2xl flex items-center justify-center">
                <CreditCard className="w-6 h-6 text-[#6B7280]" />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {['20 profile views/month', '5 interests/month', 'Basic filters'].map((f) => (
                <span key={f} className="flex items-center gap-1.5 text-xs text-[#6B7280] bg-[#F8F9FB] px-2.5 py-1 rounded-full">
                  <Check className="w-3 h-3 text-[#22C55E]" /> {f}
                </span>
              ))}
            </div>
          </div>

          {/* Plans */}
          {[
            {
              id: 'premium', name: 'Premium', monthlyPrice: '₹799', annualPrice: '₹599',
              color: '#6C5CE7', bg: '#6C5CE715', popular: true,
              features: ['Unlimited profile views', 'Unlimited interests', 'Advanced filters', 'See who viewed you', 'Direct messaging', 'Verified badge'],
            },
            {
              id: 'elite', name: 'Elite', monthlyPrice: '₹1,299', annualPrice: '₹999',
              color: '#F59E0B', bg: '#F59E0B15', popular: false,
              features: ['Everything in Premium', 'Dedicated relationship manager', 'Personalised recommendations', 'Profile highlighting', 'Video call feature'],
            },
          ].map((plan) => (
            <div
              key={plan.id}
              className={`bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden ${plan.popular ? 'ring-2 ring-[#6C5CE7]' : ''}`}
            >
              {plan.popular && (
                <div className="bg-[#6C5CE7] text-white text-xs font-semibold text-center py-1.5 tracking-wide">
                  ★ MOST POPULAR
                </div>
              )}
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="text-lg font-bold text-[#1A1A1A]">{plan.name}</p>
                    <div className="flex items-baseline gap-1 mt-0.5">
                      <span className="text-2xl font-bold" style={{ color: plan.color }}>{plan.annualPrice}</span>
                      <span className="text-xs text-[#9CA3AF]">/mo (annual)</span>
                    </div>
                    <p className="text-xs text-[#9CA3AF]">{plan.monthlyPrice}/mo billed monthly</p>
                  </div>
                  <div className="w-11 h-11 rounded-2xl flex items-center justify-center" style={{ backgroundColor: plan.bg }}>
                    <CreditCard className="w-5 h-5" style={{ color: plan.color }} />
                  </div>
                </div>
                <div className="space-y-2 mb-5">
                  {plan.features.map((f) => (
                    <div key={f} className="flex items-center gap-2.5">
                      <div className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: plan.bg }}>
                        <Check className="w-2.5 h-2.5" style={{ color: plan.color }} />
                      </div>
                      <span className="text-sm text-[#1A1A1A]">{f}</span>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => showToast(`${plan.name} plan selected! Redirecting to payment…`)}
                  className="w-full py-2.5 rounded-xl text-sm font-semibold transition-colors text-white"
                  style={{ backgroundColor: plan.color }}
                >
                  Upgrade to {plan.name}
                </button>
              </div>
            </div>
          ))}

          {/* Billing note */}
          <div className="bg-[#F0FDF4] border border-[#86EFAC] rounded-2xl p-4 flex items-start gap-3">
            <Check className="w-4 h-4 text-[#22C55E] flex-shrink-0 mt-0.5" />
            <p className="text-xs text-[#166534] leading-relaxed">
              All plans include a <strong>7-day free trial</strong>. Cancel anytime. No hidden charges.
            </p>
          </div>
        </div>
      );

      /* ── APPEARANCE ── */
      case 'appearance': return (
        <div className="flex flex-col gap-5">
          <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E7EB]">
              <p className="text-sm font-semibold text-[#1A1A1A]">Display</p>
            </div>
            <div className="divide-y divide-[#F3F4F6]">
              <div className="flex items-center gap-4 px-6 py-4">
                <div className="w-9 h-9 bg-[#1A1A1A15] rounded-xl flex items-center justify-center flex-shrink-0">
                  <Moon className="w-4 h-4 text-[#1A1A1A]" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-[#1A1A1A]">Dark Mode</p>
                  <p className="text-xs text-[#9CA3AF]">{darkMode ? 'Dark theme active' : 'Using light theme'}</p>
                </div>
                <Toggle enabled={darkMode} onToggle={() => { setDarkMode(!darkMode); showToast('Dark mode ' + (!darkMode ? 'enabled (coming soon).' : 'disabled.')); }} />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E7EB]">
              <p className="text-sm font-semibold text-[#1A1A1A]">Language</p>
            </div>
            <div className="px-6 py-4 flex flex-col gap-2">
              {['English', 'Hindi', 'Marathi', 'Tamil', 'Telugu'].map((lang) => (
                <button
                  key={lang}
                  onClick={() => { setLanguage(lang); showToast(`Language set to ${lang}.`); }}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl border transition-all ${
                    language === lang ? 'border-[#6C5CE7] bg-[#6C5CE715]' : 'border-[#E5E7EB] hover:bg-[#F8F9FB]'
                  }`}
                >
                  <span className={`text-sm font-medium ${language === lang ? 'text-[#6C5CE7]' : 'text-[#1A1A1A]'}`}>{lang}</span>
                  {language === lang && <Check className="w-4 h-4 text-[#6C5CE7]" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      );

      /* ── SUPPORT ── */
      case 'support': return (
        <div className="flex flex-col gap-5">
          <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E7EB]">
              <p className="text-sm font-semibold text-[#1A1A1A]">Help</p>
            </div>
            <div className="divide-y divide-[#F3F4F6]">
              {[
                { icon: HelpCircle,    label: 'FAQs',                  sub: 'Find answers to common questions',         color: '#6C5CE7', action: () => showToast('FAQ page (coming soon).') },
                { icon: MessageSquare, label: 'Contact Support',        sub: 'Chat with our support team',              color: '#22C55E', action: () => showToast('Opening chat support…') },
                { icon: Flag,          label: 'Report a Problem',       sub: 'Tell us about a bug or issue',            color: '#F59E0B', action: () => showToast('Bug report submitted. Thank you!') },
                { icon: Clock,         label: 'Request Account Review', sub: 'Get your profile reviewed by our team',   color: '#A29BFE', action: () => showToast('Review request sent!') },
              ].map(({ icon: Icon, label, sub, color, action }) => (
                <button
                  key={label}
                  onClick={action}
                  className="w-full flex items-center gap-4 px-6 py-4 hover:bg-[#F8F9FB] transition-colors text-left"
                >
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${color}15` }}>
                    <Icon className="w-4 h-4" style={{ color }} />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-[#1A1A1A]">{label}</p>
                    <p className="text-xs text-[#9CA3AF]">{sub}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#D1D5DB]" />
                </button>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E7EB]">
              <p className="text-sm font-semibold text-[#1A1A1A]">Legal</p>
            </div>
            <div className="divide-y divide-[#F3F4F6]">
              {['Privacy Policy', 'Terms of Service', 'Cookie Policy'].map((item) => (
                <button key={item} onClick={() => showToast(`Opening ${item}…`)} className="w-full flex items-center justify-between px-6 py-3.5 hover:bg-[#F8F9FB] transition-colors">
                  <span className="text-sm text-[#1A1A1A]">{item}</span>
                  <ChevronRight className="w-4 h-4 text-[#D1D5DB]" />
                </button>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] p-5 text-center">
            <p className="text-sm font-medium text-[#1A1A1A]">Wani Connect</p>
            <p className="text-xs text-[#9CA3AF] mt-1">Version 1.0.0 · © 2026 All rights reserved.</p>
          </div>
        </div>
      );

      /* ── DANGER ZONE ── */
      case 'danger': return (
        <div className="flex flex-col gap-5">
          <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-2xl p-4 flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-[#EF4444] flex-shrink-0 mt-0.5" />
            <p className="text-xs text-[#EF4444] leading-relaxed">
              Actions in this section are destructive or irreversible. Please read each description carefully before proceeding.
            </p>
          </div>
          <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
            <div className="divide-y divide-[#F3F4F6]">
              <div className="flex items-center gap-4 px-6 py-4">
                <div className="w-9 h-9 bg-[#F59E0B15] rounded-xl flex items-center justify-center flex-shrink-0">
                  <EyeOff className="w-4 h-4 text-[#F59E0B]" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-[#1A1A1A]">Pause Account</p>
                  <p className="text-xs text-[#9CA3AF]">Hide your profile temporarily without losing any data</p>
                </div>
                <button
                  onClick={() => showToast('Account paused. Your profile is hidden until you resume.')}
                  className="px-3 py-1.5 border border-[#F59E0B] text-[#F59E0B] text-xs font-medium rounded-lg hover:bg-[#F59E0B15] transition-colors flex-shrink-0"
                >
                  Pause
                </button>
              </div>
              <div className="flex items-center gap-4 px-6 py-4">
                <div className="w-9 h-9 bg-[#EF444415] rounded-xl flex items-center justify-center flex-shrink-0">
                  <LogOut className="w-4 h-4 text-[#EF4444]" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-[#1A1A1A]">Log Out</p>
                  <p className="text-xs text-[#9CA3AF]">Sign out of your account on this device</p>
                </div>
                <button
                  onClick={() => setModal('logout')}
                  className="px-3 py-1.5 border border-[#EF4444] text-[#EF4444] text-xs font-medium rounded-lg hover:bg-[#FEF2F2] transition-colors flex-shrink-0"
                >
                  Log Out
                </button>
              </div>
              <div className="flex items-center gap-4 px-6 py-4">
                <div className="w-9 h-9 bg-[#EF444415] rounded-xl flex items-center justify-center flex-shrink-0">
                  <Trash2 className="w-4 h-4 text-[#EF4444]" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-[#1A1A1A]">Delete Account</p>
                  <p className="text-xs text-[#9CA3AF]">Permanently delete your account and all data. This cannot be undone.</p>
                </div>
                <button
                  onClick={() => setModal('deleteAccount')}
                  className="px-3 py-1.5 bg-[#EF4444] text-white text-xs font-medium rounded-lg hover:bg-[#DC2626] transition-colors flex-shrink-0"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      );

      default: return null;
    }
  };

  return (
    <div className="flex h-screen bg-[#F8F9FB] overflow-hidden">

      {/* Desktop sidebar */}
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>



      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* ── Top bar ── */}
        <header className="bg-white border-b border-[#E5E7EB] px-4 sm:px-6 py-3.5 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              onClick={() => navigate('/home')}
              className="hidden lg:flex items-center justify-center w-9 h-9 bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] rounded-xl flex-shrink-0"
            >
              <Heart className="w-5 h-5 text-white fill-white" />
            </button>
            <div>
              <h1 className="text-[#1A1A1A] font-semibold text-base sm:text-xl leading-tight">Settings</h1>
              <p className="text-[#6B7280] text-xs sm:text-sm">{sections.find((s) => s.id === activeSection)?.label}</p>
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
                        onClick={() => { setProfileMenuOpen(false); setModal('logout'); }}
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

        {/* ── Section layout ── */}
        <div className="flex-1 flex flex-col overflow-hidden">

          {/* Mobile: horizontal scrollable section tabs */}
          <div
            className="md:hidden bg-white border-b border-[#E5E7EB] px-4 py-2 overflow-x-auto flex gap-1.5 flex-shrink-0"
            style={{ scrollbarWidth: 'none' }}
          >
            {sections.map((s) => (
              <button
                key={s.id}
                onClick={() => setActiveSection(s.id)}
                className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  activeSection === s.id
                    ? s.id === 'danger' ? 'bg-[#FEF2F2] text-[#EF4444]' : 'bg-[#6C5CE715] text-[#6C5CE7]'
                    : s.id === 'danger' ? 'text-[#EF4444] hover:bg-[#FEF2F2]' : 'text-[#6B7280] hover:bg-[#F8F9FB]'
                }`}
              >
                <s.icon className="w-3.5 h-3.5" />
                {s.label}
              </button>
            ))}
          </div>

          <div className="flex-1 flex overflow-hidden">

            {/* Section nav panel — desktop only */}
            <div className="hidden md:block w-56 flex-shrink-0 bg-white border-r border-[#E5E7EB] overflow-y-auto py-3">
              {sections.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setActiveSection(s.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                    activeSection === s.id ? 'bg-[#6C5CE715] text-[#6C5CE7]' : 'text-[#6B7280] hover:bg-[#F8F9FB] hover:text-[#1A1A1A]'
                  } ${s.id === 'danger' ? 'mt-2 border-t border-[#E5E7EB] pt-4' : ''}`}
                >
                  <s.icon className={`w-4 h-4 flex-shrink-0 ${s.id === 'danger' ? 'text-[#EF4444]' : ''}`} />
                  <div className="min-w-0">
                    <p className={`text-sm font-medium truncate ${s.id === 'danger' ? 'text-[#EF4444]' : ''}`}>{s.label}</p>
                    <p className="text-xs text-[#9CA3AF] truncate">{s.desc}</p>
                  </div>
                </button>
              ))}
            </div>

            {/* Content area */}
            <main className="flex-1 overflow-y-auto px-4 pt-4 sm:px-6 sm:pt-6 pb-20 lg:pb-6">

            {/* Toast */}
            <AnimatePresence>
              {toast && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="mb-4 flex items-center gap-3 bg-[#F0FDF4] border border-[#86EFAC] text-[#166534] text-sm px-4 py-3 rounded-xl"
                >
                  <Check className="w-4 h-4 flex-shrink-0" />
                  {toast}
                </motion.div>
              )}
            </AnimatePresence>

            {renderSection()}

            </main>
          </div>
        </div>
      </div>

      <AppNavbar />

      {/* ── Modals ── */}
      <AnimatePresence>
        {modal === 'logout'         && <LogoutModal         onConfirm={handleLogout}     onClose={() => setModal(null)} />}
        {modal === 'deleteAccount'  && <DeleteAccountModal  onConfirm={handleDeleteAcct} onClose={() => setModal(null)} />}
        {modal === 'editProfile'    && <EditProfilePanel    onClose={() => setModal(null)} onSave={() => { setModal(null); showToast('Profile updated successfully.'); }} />}
        {modal === 'changePassword' && <ChangePasswordPanel onClose={() => setModal(null)} onSave={() => { setModal(null); showToast('Password changed successfully.'); }} />}
      </AnimatePresence>
    </div>
  );
}
