import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  IndianRupee,
  Info,
  KeyRound,
  LogOut,
  Mail,
  MessageSquare,
  PauseCircle,
  Share2,
  Shield,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { navigateBack } from '../common/navigateAppTab';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar } from '../common/navbar';
import { ContactUpdateCard } from '../editProfile/ContactUpdateCard';
import { PROFILE_PWA_TAB_NAV_HEIGHT } from '../profile/profilePwaChrome';
import { useAuthContext } from '../../context/AuthContext';
import { usePresence } from '../../context/PresenceContext';
import {
  changeSettingsPassword,
  deleteMyAccount,
  getMySettings,
  setSettingsPaused,
  updateSettingsPreferences,
} from '../../services/settingsService';
import {
  getPushDeliveryStatus,
  isPushSupported,
  pushStatusLabel,
  subscribeToPush,
  unsubscribeFromPush,
} from '../../services/pushNotificationsService';
import { createSharedProfileLink } from '../../services/shareProfileService';
import toast from 'react-hot-toast';
import { AboutUsSection } from './AboutUsSection';
import { DeleteAccountFlow, PauseAccountFlow } from './AccountLifecycleFlows';
import { FamilyAccessSection } from './FamilyAccessSection';
import { ReportProblemSection } from './ReportProblemSection';
import { WhyWaniConnectSection } from './WhyWaniConnectSection';
import { openLegalInBrowser } from './legalShared';

const BRAND_MAROON = '#6B1428';
const BRAND_MAROON_LIGHT = '#8B2540';
const PRIMARY_BTN_GRADIENT = `linear-gradient(135deg, ${BRAND_MAROON}, ${BRAND_MAROON_LIGHT})`;

const shellBorder = 'border-[#E8DDD4] dark:border-border';
const surfaceCard = `bg-card border ${shellBorder}`;
const textHeading = 'text-[#4A0D1C] dark:text-foreground';
const textBody = 'text-[#7A5C20] dark:text-muted-foreground';
const textMuted = 'text-muted-foreground';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const innerWell = 'bg-[#FDF8F3] dark:bg-muted';
const hoverRow = 'hover:bg-[#FDF8F3] dark:hover:bg-muted';
const brandTint = 'bg-[#6B142812] dark:bg-[#E8D5A325]';
const headerSurface = 'bg-[#F7F3EE] dark:bg-background';
const focusRing =
  'focus:outline-none focus:ring-2 focus:ring-[#6B1428]/25 dark:focus:ring-[#E8D5A3]/30 focus:border-[#6B1428] dark:focus:border-[#E8D5A3]';
const bone = 'animate-pulse bg-[#E8DDD4] dark:bg-elevated';
const boneSoft = 'animate-pulse bg-[#F0E7DE] dark:bg-muted';

function SettingsSectionSkeleton({ rows = 5 }) {
  return (
    <div
      className={`${surfaceCard} rounded-[24px] overflow-hidden`}
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading settings"
    >
      <div className="divide-y divide-[#E8DDD4] dark:divide-border">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="flex items-center gap-4 px-5 py-4 min-h-[72px]">
            <div className={`w-10 h-10 rounded-2xl shrink-0 ${bone}`} />
            <div className="flex-1 min-w-0 space-y-2">
              <div className={`h-4 w-[42%] max-w-[160px] rounded-md ${bone}`} />
              <div className={`h-3 w-[68%] max-w-[220px] rounded-md ${boneSoft}`} />
            </div>
            <div className={`w-4 h-4 rounded ${boneSoft} shrink-0`} />
          </div>
        ))}
      </div>
    </div>
  );
}

const defaultPreferences = {
  profileVisible: true,
  showOnlineStatus: true,
  photoVisibility: 'CANDIDATES',
  readReceipts: true,
  allowDirectFirstMessage: true,
  showWhoViewedProfile: true,
  notifMatches: true,
  notifMessages: true,
  notifProfileViews: false,
  notifInterests: true,
  notifVerification: true, // always on by default; no UI toggle
  accountPaused: false,
  accountPausedUntil: null,
};

function Toggle({ enabled, onToggle, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={onToggle}
      disabled={disabled}
      className={`relative w-12 h-7 rounded-full transition-colors flex-shrink-0 ${
        disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
      } ${enabled ? 'bg-[#6B1428] dark:bg-[#8B2540]' : 'bg-[#D1D5DB] dark:bg-elevated'}`}
    >
      <span
        className={`absolute left-1 top-1 w-5 h-5 bg-white rounded-full shadow transition-transform ${
          enabled ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

function SectionCard({ title, icon: Icon, children, danger = false }) {
  return (
    <section className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
      <div className={`px-5 py-4 border-b ${shellBorder} flex items-center gap-3`}>
        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${danger ? 'bg-[#EF444415]' : brandTint}`}>
          <Icon className={`w-4 h-4 ${danger ? 'text-[#EF4444]' : textBrand}`} />
        </div>
        <div className="min-w-0">
          <h2 className={`text-base font-semibold ${danger ? 'text-[#EF4444]' : textHeading}`}>{title}</h2>
        </div>
      </div>
      {children}
    </section>
  );
}

function SettingRow({ icon: Icon, label, sublabel, onClick, action, danger = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-4 px-5 py-4 text-left min-h-[72px] ${hoverRow} transition-colors`}
    >
      <div className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 ${danger ? 'bg-[#EF444415]' : brandTint}`}>
        <Icon className={`w-5 h-5 ${danger ? 'text-[#EF4444]' : textBrand}`} strokeWidth={2.25} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-[0.975rem] sm:text-base font-bold tracking-tight ${danger ? 'text-[#EF4444]' : textHeading}`}>
          {label}
        </p>
        {sublabel ? (
          <p className={`text-sm mt-0.5 leading-snug ${danger ? 'text-[#EF4444]/80' : textBody}`}>
            {sublabel}
          </p>
        ) : null}
      </div>
      {action || <ChevronRight className={`w-5 h-5 ${textMuted} flex-shrink-0`} strokeWidth={2.25} />}
    </button>
  );
}

function ModalShell({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 dark:bg-black/60 p-3 sm:p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: 12 }}
        transition={{ duration: 0.18 }}
        className={`${surfaceCard} w-full max-w-md rounded-t-[24px] sm:rounded-[24px] overflow-hidden shadow-[0px_24px_64px_rgba(0,0,0,0.18)]`}
      >
        <div className="flex justify-center pt-2 sm:hidden">
          <div className="h-1.5 w-12 rounded-full bg-[#E8DDD4] dark:bg-elevated" />
        </div>
        <div className={`flex items-center justify-between px-5 py-4 border-b ${shellBorder}`}>
          <h3 className={`text-base font-semibold ${textHeading}`}>{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className={`min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl ${textMuted} ${hoverRow}`}
            aria-label="Close"
          >
            <span className="text-lg leading-none">x</span>
          </button>
        </div>
        <div className="px-5 py-5">{children}</div>
      </motion.div>
    </div>
  );
}

function LogoutModal({ onConfirm, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 dark:bg-black/60 p-4">
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-logout-title"
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.18 }}
        className={`${surfaceCard} rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm`}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="w-12 h-12 bg-[#FEF2F2] dark:bg-[#3a1f1f] rounded-xl flex items-center justify-center">
            <LogOut className="w-5 h-5 text-[#EF4444]" />
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl ${textMuted} ${hoverRow} transition-colors`}
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <h3 id="settings-logout-title" className={`${textHeading} font-semibold text-lg mb-1`}>
          Log out of Wani Connect?
        </h3>
        <p className={`text-sm ${textMuted} mb-6 leading-relaxed`}>
          Are you sure you want to log out? You&apos;ll return to the login screen. Your data and matches stay saved.
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className={`flex-1 min-h-[44px] py-2.5 border ${shellBorder} rounded-xl text-sm font-medium ${textBody} ${hoverRow} transition-colors`}
          >
            Stay
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 min-h-[44px] py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors"
          >
            Log out
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function ChangePasswordModal({ onClose, onSave, saving, hasPassword = true }) {
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (hasPassword && !form.current) {
      setError('Enter your current password.');
      return;
    }
    if (form.next.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (form.next !== form.confirm) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    await onSave({
      ...(hasPassword ? { currentPassword: form.current } : {}),
      newPassword: form.next,
    });
  };

  const fields = [
    ...(hasPassword ? [{ key: 'current', label: 'Current Password' }] : []),
    { key: 'next', label: hasPassword ? 'New Password' : 'Password' },
    { key: 'confirm', label: 'Confirm Password' },
  ];

  return (
    <ModalShell title={hasPassword ? 'Change Password' : 'Set Password'} onClose={onClose}>
      <div className="space-y-4">
        {!hasPassword ? (
          <p className={`text-sm ${textMuted} leading-relaxed`}>
            You signed up with WhatsApp. Set a password to also sign in with phone + password later.
          </p>
        ) : null}
        {fields.map((field) => (
          <div key={field.key}>
            <label className={`block text-sm font-medium ${textBody} mb-1.5`}>{field.label}</label>
            <input
              type="password"
              value={form[field.key]}
              onChange={(e) => setForm((prev) => ({ ...prev, [field.key]: e.target.value }))}
              className={`w-full rounded-2xl border ${shellBorder} bg-transparent px-3 py-3 text-sm ${textHeading} ${focusRing}`}
              placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
            />
          </div>
        ))}
        {error ? <p className="text-sm text-[#EF4444]">{error}</p> : null}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={saving}
          className="w-full min-h-[48px] rounded-2xl text-sm font-semibold text-white disabled:opacity-60"
          style={{ background: PRIMARY_BTN_GRADIENT }}
        >
          {saving ? 'Updating...' : (hasPassword ? 'Update Password' : 'Set Password')}
        </button>
      </div>
    </ModalShell>
  );
}

export function SettingsScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const { token, user, profileId, login, logout } = useAuthContext();
  const { setShowOnlineStatus } = usePresence();

  const sectionKey = new URLSearchParams(location.search).get('section');
  const showMenu = !sectionKey;
  const returnToPath = location.state?.returnTo || '/profile/me/view';

  const sectionMeta = useMemo(() => ({
    account: { title: 'Account', icon: User },
    privacy: { title: 'Privacy', icon: Shield },
    family: { title: 'Family access', icon: Users },
    notifications: { title: 'Notifications', icon: Bell },
    why: { title: 'Subscription', icon: IndianRupee },
    support: { title: 'Help & Support', icon: HelpCircle },
    report: { title: 'Report a problem', icon: MessageSquare },
    manage: { title: 'Manage Account', icon: AlertTriangle },
    about: { title: 'About Us', icon: Info },
  }), []);

  const isCandidate = String(user?.role || '').toUpperCase() === 'CANDIDATE';
  const isCreator = String(user?.role || '').toUpperCase() === 'CREATOR';

  const activeMeta = sectionKey ? sectionMeta[sectionKey] : null;

  const [settingsData, setSettingsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pausing, setPausing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [inlineToast, setInlineToast] = useState('');
  const [modal, setModal] = useState(null);
  const [pushState, setPushState] = useState({
    supported: false,
    subscribed: false,
    permission: 'default',
    status: 'default',
    serverEnabled: false,
  });
  const [pushBusy, setPushBusy] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message) => {
    setInlineToast(message);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setInlineToast(''), 2500);
  }, []);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getMySettings();
      setSettingsData(data);
    } catch (err) {
      showToast(err?.response?.data?.message || 'Unable to load settings');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  useEffect(() => () => {
    window.clearTimeout(toastTimerRef.current);
  }, []);

  useEffect(() => {
    if (!isPushSupported()) {
      setPushState({
        supported: false,
        subscribed: false,
        permission: 'unsupported',
        status: 'unsupported',
        serverEnabled: false,
      });
      return;
    }

    void getPushDeliveryStatus()
      .then(setPushState)
      .catch(() => setPushState({
        supported: true,
        subscribed: false,
        permission: Notification.permission,
        status: Notification.permission === 'denied' ? 'denied' : 'default',
        serverEnabled: false,
      }));
  }, []);

  const account = settingsData?.account || {
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    phoneCountryCode: user?.phoneCountryCode || '91',
    emailVerified: Boolean(user?.emailVerified),
    phoneVerified: Boolean(user?.phoneVerified),
    memberSince: null,
  };

  const preferences = { ...defaultPreferences, ...(settingsData?.preferences || {}) };

  const avatarInitials = useMemo(() => (
    (account.fullName || 'User')
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()
  ), [account.fullName]);

  const patchPreferences = useCallback(async (changes, successText) => {
    if (!settingsData) return;
    const previous = settingsData.preferences;
    const optimistic = { ...previous, ...changes };
    setSettingsData((prev) => ({ ...prev, preferences: optimistic }));

    try {
      const res = await updateSettingsPreferences(changes);
      setSettingsData((prev) => ({
        ...prev,
        preferences: { ...optimistic, ...(res?.preferences || {}) },
      }));
      if (successText) showToast(successText);
    } catch (err) {
      setSettingsData((prev) => ({ ...prev, preferences: previous }));
      showToast(err?.response?.data?.message || 'Unable to save preference');
    }
  }, [settingsData, showToast]);

  const refreshPushState = useCallback(async () => {
    if (!isPushSupported()) {
      setPushState({
        supported: false,
        subscribed: false,
        permission: 'unsupported',
        status: 'unsupported',
        serverEnabled: false,
      });
      return;
    }
    const state = await getPushDeliveryStatus();
    setPushState(state);
  }, []);

  const handleEnablePush = async () => {
    setPushBusy(true);
    try {
      await subscribeToPush();
      await refreshPushState();
      showToast('Browser push notifications enabled.');
    } catch (err) {
      showToast(err?.message || 'Unable to enable browser push notifications.');
      await refreshPushState();
    } finally {
      setPushBusy(false);
    }
  };

  const handleDisablePush = async () => {
    setPushBusy(true);
    try {
      await unsubscribeFromPush();
      await refreshPushState();
      showToast('Browser push notifications disabled.');
    } catch (err) {
      showToast(err?.message || 'Unable to disable browser push notifications.');
      await refreshPushState();
    } finally {
      setPushBusy(false);
    }
  };

  const toggleNotificationPreference = async (key) => {
    if (key === 'notifProfileViews' && !preferences.showWhoViewedProfile) {
      showToast('Turn on “Who viewed your profile” in Privacy first.');
      return;
    }

    const nextValue = !preferences[key];
    await patchPreferences({ [key]: nextValue });

    // Soft tip only — never block the preference toggle on push setup.
    if (
      nextValue &&
      ['notifMatches', 'notifMessages', 'notifProfileViews', 'notifInterests'].includes(key) &&
      pushState.supported &&
      pushState.status !== 'server_disabled' &&
      pushState.status !== 'denied' &&
      !pushState.subscribed
    ) {
      showToast('Tip: enable browser push above to get alerts when the app is closed.');
    }
  };

  const handleShareProfile = async () => {
    if (!profileId || shareBusy) return;

    setShareBusy(true);
    try {
      const linkData = await createSharedProfileLink(profileId);
      const url = linkData?.path ? `${window.location.origin}${linkData.path}` : window.location.origin;
      if (navigator.share) {
        await navigator.share({
          title: `${account.fullName || 'My'} profile on Wani Connect`,
          text: 'Take a look at my profile on Wani Connect.',
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        showToast('Share link copied.');
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        showToast(err?.response?.data?.message || 'Unable to create share link.');
      }
    } finally {
      setShareBusy(false);
    }
  };

  const handleContactUpdated = (res) => {
    const updatedUser = res?.user;
    if (!updatedUser) return;
    setSettingsData((prev) => ({
      ...prev,
      account: {
        ...prev.account,
        email: updatedUser.email || '',
        phone: updatedUser.phone || '',
        phoneCountryCode: updatedUser.phoneCountryCode || prev.account?.phoneCountryCode || '91',
        emailVerified: Boolean(updatedUser.emailVerified),
        phoneVerified: Boolean(updatedUser.phoneVerified),
      },
    }));
    if (token) {
      login(token, updatedUser, res.profileId || profileId || null);
    }
  };

  const handleChangePassword = async (payload) => {
    setSaving(true);
    try {
      await changeSettingsPassword(payload);
      if (token && user) {
        login(token, { ...user, hasPassword: true }, profileId || null);
      }
      setModal(null);
      showToast(user?.hasPassword ? 'Password changed successfully.' : 'Password set successfully.');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Unable to change password');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    setModal(null);
    logout();
    navigate('/login');
  };

  const handleDeleteAccount = async (payload = {}) => {
    setDeleting(true);
    try {
      await deleteMyAccount(payload);
      logout();
      navigate('/login');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Unable to delete account');
      setDeleting(false);
    }
  };

  const handlePauseAccount = async (durationDays = null) => {
    setPausing(true);
    try {
      const res = await setSettingsPaused(true, durationDays);
      const accountPaused = Boolean(res?.accountPaused);
      setSettingsData((prev) => ({
        ...prev,
        preferences: {
          ...(prev?.preferences || preferences),
          accountPaused,
          accountPausedUntil: res?.accountPausedUntil || null,
        },
      }));
      setModal(null);
      showToast(
        accountPaused
          ? 'Account paused. Your profile is hidden from search.'
          : 'Account resumed.',
      );
    } catch (err) {
      setPausing(false);
      showToast(err?.response?.data?.message || 'Unable to update pause status');
    }
  };

  const handleResumeAccount = async () => {
    try {
      const res = await setSettingsPaused(false);
      setSettingsData((prev) => ({
        ...prev,
        preferences: {
          ...(prev?.preferences || preferences),
          accountPaused: Boolean(res?.accountPaused),
          accountPausedUntil: null,
        },
      }));
      showToast('Account resumed. Your profile is visible again.');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Unable to resume account');
    }
  };

  const pausedUntilLabel = preferences.accountPausedUntil
    ? new Date(preferences.accountPausedUntil).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
    : null;

  const memberSinceLabel = account.memberSince
    ? new Date(account.memberSince).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'Recently joined';

  return (
    <div className="flex min-h-[100dvh] max-h-[100dvh] overflow-hidden bg-background">
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>

      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        <header className={`sticky top-0 z-30 ${headerSurface} shrink-0 pt-[env(safe-area-inset-top)]`}>
          <div className="h-14 px-1 flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => {
                if (showMenu) {
                  navigateBack(navigate, {
                    returnTo: returnToPath,
                    fallback: '/profile/me/view',
                  });
                  return;
                }
                if (sectionKey === 'report') {
                  navigate('/settings?section=support', { replace: true, state: location.state });
                  return;
                }
                navigate('/settings', { replace: true, state: location.state });
              }}
              className="shrink-0 inline-flex items-center justify-center min-h-[44px] min-w-[44px] text-foreground active:opacity-70"
              aria-label={showMenu ? 'Back to profile' : sectionKey === 'report' ? 'Back to help' : 'Back to settings'}
            >
              <ChevronLeft className="w-7 h-7" strokeWidth={2.25} />
            </button>
            <h1 className={`${textHeading} font-bold text-[1.35rem] leading-none tracking-tight flex-1`}>
              {showMenu ? 'Settings' : activeMeta?.title || 'Settings'}
            </h1>
            <button
              type="button"
              onClick={() => setModal('logout')}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 mr-1 rounded-xl text-[#EF4444] active:opacity-70"
              aria-label="Log out"
            >
              <LogOut className="w-5 h-5" strokeWidth={2.25} />
              <span className="text-sm font-bold">Log out</span>
            </button>
          </div>
        </header>

        <main
          className="flex-1 overflow-y-auto px-4 pt-4 sm:px-6 sm:pt-6"
          style={{ paddingBottom: `calc(${PROFILE_PWA_TAB_NAV_HEIGHT} + env(safe-area-inset-bottom) + 1rem)` }}
        >
          <div className="mx-auto w-full max-w-3xl space-y-5">
            <AnimatePresence>
              {inlineToast ? (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="flex items-center gap-3 rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] px-4 py-3 text-sm text-[#166534] dark:border-[#166534] dark:bg-[#163227] dark:text-[#86EFAC]"
                >
                  <Check className="w-4 h-4 flex-shrink-0" />
                  <span>{inlineToast}</span>
                </motion.div>
              ) : null}
            </AnimatePresence>

            {loading ? (
              <SettingsSectionSkeleton rows={6} />
            ) : (
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={showMenu ? 'menu' : sectionKey}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-5"
                >
                {showMenu ? (
                  <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
                    <div className="divide-y divide-[#E8DDD4] dark:divide-border">
                      {[
                        {
                          key: 'account',
                          label: 'Account',
                          sublabel: 'Profile, verification, password, and contact',
                          icon: User,
                        },
                        {
                          key: 'privacy',
                          label: 'Privacy',
                          sublabel: 'Visibility and photo access',
                          icon: Shield,
                        },
                        ...(isCandidate
                          ? [{
                            key: 'family',
                            label: 'Family access',
                            sublabel: 'Invite a parent or relative to help with your profile',
                            icon: Users,
                          }]
                          : []),
                        {
                          key: 'notifications',
                          label: 'Notifications',
                          sublabel: 'Push delivery and in-app preferences',
                          icon: Bell,
                        },
                        {
                          key: 'why',
                          label: 'Subscription',
                          sublabel: "See what's included in your plan",
                          icon: IndianRupee,
                        },
                        {
                          key: 'support',
                          label: 'Help & Support',
                          sublabel: 'Contact support, privacy policy, and legal',
                          icon: HelpCircle,
                        },
                        {
                          key: 'manage',
                          label: 'Manage Account',
                          sublabel: 'Pause or delete your account',
                          icon: AlertTriangle,
                          danger: true,
                        },
                        {
                          key: 'about',
                          label: 'About Us',
                          sublabel: 'Our story, vision, and community promise',
                          icon: Info,
                        },
                      ].map((item) => (
                        <SettingRow
                          key={item.key}
                          icon={item.icon}
                          label={item.label}
                          sublabel={item.sublabel}
                          danger={Boolean(item.danger)}
                          onClick={() => navigate(
                            `/settings?section=${encodeURIComponent(item.key)}`,
                            { replace: true, state: location.state },
                          )}
                        />
                      ))}
                    </div>
                  </div>
                ) : null}

                {!showMenu && sectionKey === 'account' ? (
                  <div className="space-y-5">
                    {/* Identity card */}
                    <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
                      <div className="px-5 py-6 flex items-center gap-4">
                        <div
                          className="w-16 h-16 rounded-full flex-shrink-0 inline-flex items-center justify-center text-white text-xl font-bold ring-4 ring-[#6B142820] dark:ring-[#E8D5A320]"
                          style={{ background: PRIMARY_BTN_GRADIENT }}
                        >
                          {avatarInitials}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className={`text-lg font-semibold ${textHeading} truncate`}>{account.fullName || 'Your profile'}</p>
                          <p className={`text-sm ${textMuted} mt-0.5 truncate`}>{account.email || 'No email'}</p>
                          {account.phone ? (
                            <p className={`text-sm ${textMuted} truncate`}>{account.phone}</p>
                          ) : null}
                          <p className={`text-xs ${textBody} mt-1.5`}>Member since {memberSinceLabel}</p>
                        </div>
                      </div>
                      <div className={`px-5 pb-5 grid grid-cols-2 gap-3 border-t ${shellBorder} pt-4`}>
                        <button
                          type="button"
                          onClick={() => navigate('/profile/me/view')}
                          className={`min-h-[44px] rounded-2xl border ${shellBorder} text-sm font-semibold ${textBrand} ${hoverRow}`}
                        >
                          View Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('/profile/me/edit')}
                          className="min-h-[44px] rounded-2xl text-sm font-semibold text-white"
                          style={{ background: PRIMARY_BTN_GRADIENT }}
                        >
                          Edit Profile
                        </button>
                      </div>
                    </div>

                    {/* Contact details group */}
                    <div>
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>Contact</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
                        <ContactUpdateCard
                          email={account.email || ''}
                          phone={account.phone || ''}
                          phoneCountryCode={account.phoneCountryCode || '91'}
                          emailVerified={Boolean(account.emailVerified)}
                          phoneVerified={Boolean(account.phoneVerified)}
                          onUpdated={handleContactUpdated}
                        />
                      </div>
                    </div>

                    {/* Security & profile group */}
                    <div>
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>Security & Profile</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden divide-y divide-[#E8DDD4] dark:divide-border`}>
                        {!isCandidate ? null : (
                        <SettingRow
                          icon={Shield}
                          label="Become a Trusted Member"
                          sublabel="Verify your identity with masked Aadhaar — encrypted and never shown publicly"
                          onClick={() => navigate('/profile/verification')}
                        />
                        )}
                        <SettingRow
                          icon={KeyRound}
                          label={user?.hasPassword ? 'Change password' : 'Set password'}
                          sublabel={user?.hasPassword
                            ? 'Update your login password securely'
                            : 'Add a password for phone + password login'}
                          onClick={() => setModal('password')}
                        />
                      </div>
                    </div>

                    {/* Share */}
                    <div>
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>Share</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
                        <SettingRow
                          icon={Share2}
                          label="Share profile"
                          sublabel="Generate a link to share your profile"
                          onClick={handleShareProfile}
                          action={
                            shareBusy
                              ? <span className={`text-xs ${textMuted}`}>Preparingâ€¦</span>
                              : <ChevronRight className={`w-4 h-4 ${textMuted} flex-shrink-0`} />
                          }
                        />
                      </div>
                    </div>
                  </div>
                ) : null}

                {!showMenu && sectionKey === 'privacy' ? (
                  <div className="space-y-5">
                    {/* Visibility toggles */}
                    <div>
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>Visibility</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden divide-y divide-[#E8DDD4] dark:divide-border`}>
                        {[
                          {
                            key: 'showOnlineStatus',
                            label: 'Show activity status',
                            sublabel: "Others can see when you're online and your last seen",
                            onToggle: async () => {
                              const nextValue = !preferences.showOnlineStatus;
                              await patchPreferences({ showOnlineStatus: nextValue });
                              setShowOnlineStatus(nextValue);
                            },
                          },
                          ...(isCandidate
                            ? [{
                              key: 'showWhoViewedProfile',
                              label: 'Who viewed your profile',
                              sublabel:
                                'On: see who viewed you, and your visits are visible to them. Off: browse privately — others won’t see that you viewed them, and you won’t get view alerts.',
                              onToggle: async () => {
                                const nextValue = !preferences.showWhoViewedProfile;
                                const changes = { showWhoViewedProfile: nextValue };
                                if (!nextValue) {
                                  changes.notifProfileViews = false;
                                }
                                await patchPreferences(
                                  changes,
                                  nextValue
                                    ? 'Who viewed your profile is on.'
                                    : 'Who viewed your profile is off. Your visits stay private.',
                                );
                              },
                            }]
                            : []),
                          {
                            key: 'readReceipts',
                            label: 'Read receipts',
                            sublabel:
                              'Blue ticks when messages are read. Off for you also hides others’ ticks. If they turn receipts off, you won’t see blue ticks from them either.',
                          },
                          ...(isCandidate
                            ? [{
                              key: 'allowDirectFirstMessage',
                              label: 'Allow first message',
                              sublabel:
                                'Others can send you one short message with interest before you accept. Off = chat stays locked until mutual interest.',
                            }]
                            : []),
                        ].map((item) => (
                          <div key={item.key} className="flex items-center gap-4 px-5 py-4 min-h-[72px]">
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm font-medium ${textHeading}`}>{item.label}</p>
                              <p className={`text-xs sm:text-sm ${textMuted} mt-0.5 leading-snug`}>{item.sublabel}</p>
                            </div>
                            <Toggle
                              enabled={Boolean(preferences[item.key])}
                              onToggle={item.onToggle || (() => patchPreferences({ [item.key]: !preferences[item.key] }))}
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Photo visibility */}
                    <div>
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>Photos</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
                        <div className="px-5 pt-4 pb-1">
                          <p className={`text-sm font-medium ${textHeading}`}>Extra photos</p>
                          <p className={`text-xs sm:text-sm ${textMuted} mt-0.5 mb-4 leading-snug`}>
                            Your primary photo is always visible. Choose who can see your other photos.
                          </p>
                          <div className="space-y-2 pb-4">
                            {[
                              {
                                value: 'ALL',
                                label: 'Everyone',
                                sublabel: 'Candidates and creators can see all photos',
                              },
                              {
                                value: 'CANDIDATES',
                                label: 'Candidates only',
                                sublabel: 'Creators see your primary photo only',
                              },
                            ].map((option) => {
                              const active = preferences.photoVisibility === option.value;
                              return (
                                <button
                                  key={option.value}
                                  type="button"
                                  onClick={() => patchPreferences({ photoVisibility: option.value }, `Photos visible to ${option.label.toLowerCase()}.`)}
                                  className={`w-full flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors ${
                                    active
                                      ? 'border-[#6B1428] dark:border-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325]'
                                      : `${shellBorder} ${hoverRow}`
                                  }`}
                                >
                                  <span className={`w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-colors ${
                                    active ? 'border-[#6B1428] dark:border-[#E8D5A3]' : 'border-[#D1D5DB] dark:border-border'
                                  }`}>
                                    {active ? <span className="w-2 h-2 rounded-full bg-[#6B1428] dark:bg-[#E8D5A3]" /> : null}
                                  </span>
                                  <div className="min-w-0">
                                    <p className={`text-sm font-medium ${active ? textBrand : textHeading}`}>{option.label}</p>
                                    <p className={`text-xs ${textMuted} mt-0.5`}>{option.sublabel}</p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}

                {!showMenu && sectionKey === 'family' && isCandidate ? (
                  <FamilyAccessSection showToast={showToast} />
                ) : null}

                {!showMenu && sectionKey === 'notifications' ? (
                  <div className="space-y-5">
                    {/* Push delivery */}
                    <div>
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>Push Delivery</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
                        <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="min-w-0 flex-1">
                            <p className={`text-sm font-medium ${textHeading}`}>Browser push notifications</p>
                            <p className={`text-xs sm:text-sm ${textMuted} mt-0.5 leading-snug`}>
                              {pushStatusLabel(pushState.status || (pushState.subscribed ? 'subscribed' : 'default'))}
                            </p>
                          </div>
                          {pushState.supported && pushState.status !== 'server_disabled' ? (
                            <button
                              type="button"
                              onClick={pushState.subscribed ? handleDisablePush : handleEnablePush}
                              disabled={pushBusy || pushState.status === 'denied'}
                              className={`min-h-[44px] rounded-2xl px-5 text-sm font-semibold flex-shrink-0 disabled:opacity-50 ${
                                pushState.subscribed
                                  ? 'border border-[#EF4444] text-[#EF4444] hover:bg-[#FEF2F2] dark:hover:bg-[#3a1f1f]'
                                  : 'text-white'
                              }`}
                              style={pushState.subscribed ? undefined : { background: PRIMARY_BTN_GRADIENT }}
                            >
                              {pushBusy ? 'Please wait…' : pushState.subscribed ? 'Disable' : 'Enable'}
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {/* Notification types */}
                    <div>
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>What to notify me about</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden divide-y divide-[#E8DDD4] dark:divide-border`}>
                        {[
                          {
                            key: 'notifInterests',
                            label: 'Interests & declines',
                            sublabel: isCreator
                              ? 'When someone shows interest or declines on the managed profile'
                              : 'When someone sends or declines an interest',
                          },
                          {
                            key: 'notifMatches',
                            label: 'Mutual matches',
                            sublabel: isCreator
                              ? 'When interest becomes mutual on the managed profile'
                              : 'When you and someone both show interest',
                          },
                          ...(isCandidate
                            ? [
                              {
                                key: 'notifMessages',
                                label: 'Messages',
                                sublabel: 'When you receive a chat message',
                              },
                              {
                                key: 'notifProfileViews',
                                label: 'Profile views',
                                sublabel: preferences.showWhoViewedProfile
                                  ? 'Push when someone views your profile'
                                  : 'Turn on “Who viewed your profile” in Privacy to enable',
                                disabled: !preferences.showWhoViewedProfile,
                              },
                            ]
                            : []),
                        ].map((item) => (
                          <div key={item.key} className="flex items-center gap-4 px-5 py-4 min-h-[72px]">
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm font-medium ${textHeading}`}>{item.label}</p>
                              <p className={`text-xs sm:text-sm ${textMuted} mt-0.5 leading-snug`}>{item.sublabel}</p>
                            </div>
                            <Toggle
                              enabled={Boolean(preferences[item.key])}
                              disabled={Boolean(item.disabled)}
                              onToggle={() => void toggleNotificationPreference(item.key)}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : null}

                {!showMenu && sectionKey === 'why' ? (
                  <WhyWaniConnectSection />
                ) : null}

                {!showMenu && sectionKey === 'support' ? (
                  <div className="space-y-5">
                    <div>
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>Contact</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden divide-y divide-[#E8DDD4] dark:divide-border`}>
                        <SettingRow
                          icon={Mail}
                          label="Contact support"
                          sublabel="Reach our support team by email"
                          onClick={() => window.open('mailto:support@waniconnect.com', '_self')}
                        />
                        <SettingRow
                          icon={MessageSquare}
                          label="Report a problem"
                          sublabel="Tell us about a bug or issue with the app"
                          onClick={() => navigate('/settings?section=report', { replace: true, state: location.state })}
                        />
                      </div>
                    </div>

                    <div>
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>Legal</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden divide-y divide-[#E8DDD4] dark:divide-border`}>
                        <SettingRow
                          icon={Shield}
                          label="Privacy policy"
                          sublabel="Opens in browser · how your data is handled"
                          onClick={() => openLegalInBrowser('privacy')}
                        />
                        <SettingRow
                          icon={User}
                          label="Consumer Terms"
                          sublabel="Opens in browser · terms of service"
                          onClick={() => openLegalInBrowser('terms')}
                        />
                        <SettingRow
                          icon={HelpCircle}
                          label="Usage Policy"
                          sublabel="Opens in browser · community rules"
                          onClick={() => openLegalInBrowser('usage')}
                        />
                      </div>
                    </div>
                  </div>
                ) : null}

                {!showMenu && sectionKey === 'report' ? (
                  <ReportProblemSection />
                ) : null}

                {!showMenu && sectionKey === 'manage' ? (
                  <div className="space-y-5">
                    <div>
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>Availability</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
                        {preferences.accountPaused ? (
                          <div className="flex items-center gap-4 px-5 py-4 min-h-[72px]">
                            <div className="w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 bg-[#F59E0B15]">
                              <PauseCircle className="w-4 h-4 text-[#B45309] dark:text-[#FCD34D]" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm font-medium ${textHeading}`}>Profile hidden</p>
                              <p className={`text-xs sm:text-sm ${textMuted} mt-0.5 leading-snug`}>
                                {pausedUntilLabel
                                  ? `Hidden until ${pausedUntilLabel}`
                                  : 'Hidden until you resume'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleResumeAccount()}
                              className={`text-sm font-semibold ${textBrand} min-h-[44px] px-2`}
                            >
                              Unhide
                            </button>
                          </div>
                        ) : (
                          <SettingRow
                            icon={PauseCircle}
                            label="Pause account"
                            sublabel="Temporarily hide your profile for a set duration"
                            onClick={() => { setPausing(false); setModal('pause'); }}
                          />
                        )}
                      </div>
                    </div>

                    <div>
                      <p className={`text-xs font-semibold uppercase tracking-wider text-[#EF4444]/70 px-1 mb-2`}>Danger zone</p>
                      <div className="rounded-[24px] border border-[#EF444430] dark:border-[#EF444425] overflow-hidden bg-card shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none">
                        <div className="px-5 py-4">
                          <p className={`text-xs sm:text-sm ${textMuted} leading-relaxed`}>
                            Deleting your account is permanent. Your profile will be deactivated and hidden. This action cannot be undone from the app.
                          </p>
                        </div>
                        <div className={`border-t border-[#EF444430] dark:border-[#EF444425]`}>
                          <SettingRow
                            icon={Trash2}
                            label="Delete account"
                            sublabel="Tell us why, then confirm with a safety timer"
                            onClick={() => { setDeleting(false); setModal('delete'); }}
                            danger
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}

                {!showMenu && sectionKey === 'about' ? (
                  <AboutUsSection />
                ) : null}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </main>
      </div>

      <AppNavbar />

      <AnimatePresence>
        {modal === 'logout' ? (
          <LogoutModal
            onConfirm={handleLogout}
            onClose={() => setModal(null)}
          />
        ) : null}
        {modal === 'password' ? (
          <ChangePasswordModal
            onClose={() => setModal(null)}
            onSave={handleChangePassword}
            saving={saving}
            hasPassword={Boolean(user?.hasPassword)}
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {modal === 'pause' ? (
          <PauseAccountFlow
            key="pause-flow"
            onClose={() => { if (!pausing) setModal(null); }}
            submitting={pausing}
            onConfirm={(days) => void handlePauseAccount(days)}
          />
        ) : null}
        {modal === 'delete' ? (
          <DeleteAccountFlow
            key="delete-flow"
            onClose={() => { if (!deleting) setModal(null); }}
            submitting={deleting}
            userName={(account.fullName || user?.fullName || 'there').split(' ')[0]}
            onConfirm={(payload) => void handleDeleteAccount(payload)}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
