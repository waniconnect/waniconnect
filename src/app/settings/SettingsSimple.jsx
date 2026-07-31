import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Check,
  ChevronRight,
  HelpCircle,
  KeyRound,
  LogOut,
  Mail,
  MessageSquare,
  PauseCircle,
  Share2,
  Shield,
  Trash2,
  User,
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
  getPushSubscriptionState,
  isPushSupported,
  subscribeToPush,
  unsubscribeFromPush,
} from '../../services/pushNotificationsService';
import { createSharedProfileLink } from '../../services/shareProfileService';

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
const focusRing =
  'focus:outline-none focus:ring-2 focus:ring-[#6B1428]/25 dark:focus:ring-[#E8D5A3]/30 focus:border-[#6B1428] dark:focus:border-[#E8D5A3]';

const defaultPreferences = {
  profileVisible: true,
  showOnlineStatus: true,
  photoVisibility: 'MATCHES',
  readReceipts: true,
  notifMatches: true,
  notifMessages: true,
  notifProfileViews: false,
  notifInterests: true,
  notifSounds: true,
  accountPaused: false,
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
        <Icon className={`w-4 h-4 ${danger ? 'text-[#EF4444]' : textBrand}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium ${danger ? 'text-[#EF4444]' : textHeading}`}>{label}</p>
        {sublabel ? <p className={`text-xs sm:text-sm ${textMuted} mt-0.5`}>{sublabel}</p> : null}
      </div>
      {action || <ChevronRight className={`w-4 h-4 ${textMuted} flex-shrink-0`} />}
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

function ChangePasswordModal({ onClose, onSave, saving }) {
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!form.current) {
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
    await onSave({ currentPassword: form.current, newPassword: form.next });
  };

  return (
    <ModalShell title="Change Password" onClose={onClose}>
      <div className="space-y-4">
        {[
          { key: 'current', label: 'Current Password' },
          { key: 'next', label: 'New Password' },
          { key: 'confirm', label: 'Confirm New Password' },
        ].map((field) => (
          <div key={field.key}>
            <label className={`block text-sm font-medium ${textBody} mb-1.5`}>{field.label}</label>
            <input
              type="password"
              value={form[field.key]}
              onChange={(e) => setForm((prev) => ({ ...prev, [field.key]: e.target.value }))}
              className={`w-full rounded-2xl border ${shellBorder} bg-transparent px-3 py-3 text-sm ${textHeading} ${focusRing}`}
              placeholder="••••••••"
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
          {saving ? 'Updating...' : 'Update Password'}
        </button>
      </div>
    </ModalShell>
  );
}

function DeleteAccountModal({ onClose, onConfirm, deleting }) {
  const [typed, setTyped] = useState('');

  return (
    <ModalShell title="Delete Account" onClose={onClose}>
      <div className="space-y-4">
        <p className={`text-sm ${textMuted} leading-relaxed`}>
          Your account will be deactivated and hidden. You can no longer use this profile unless support restores it.
        </p>
        <div>
          <label className={`block text-xs font-medium ${textMuted} mb-1.5`}>
            Type <strong className={textHeading}>DELETE</strong> to confirm
          </label>
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            className={`w-full rounded-2xl border ${shellBorder} bg-transparent px-3 py-3 text-sm ${textHeading} ${focusRing}`}
            placeholder="Type DELETE"
            disabled={deleting}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className={`min-h-[48px] rounded-2xl border ${shellBorder} text-sm font-medium ${textBody} ${hoverRow}`}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={typed !== 'DELETE' || deleting}
            className={`min-h-[48px] rounded-2xl text-sm font-semibold text-white ${
              typed === 'DELETE' && !deleting ? 'bg-[#EF4444]' : 'bg-[#FCA5A5] cursor-not-allowed'
            }`}
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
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
    account: {
      title: 'Account',
      subtitle: 'Profile, verification, password, and contact',
      icon: User,
    },
    privacy: {
      title: 'Privacy',
      subtitle: 'Who can see your profile and photos',
      icon: Shield,
    },
    notifications: {
      title: 'Notifications',
      subtitle: 'Push delivery and in-app notification preferences',
      icon: Bell,
    },
    support: {
      title: 'Help & Support',
      subtitle: 'Contact support, privacy policy, and legal',
      icon: HelpCircle,
    },
    manage: {
      title: 'Manage Account',
      subtitle: 'Pause, log out, or delete your account',
      icon: AlertTriangle,
    },
  }), []);

  const activeMeta = sectionKey ? sectionMeta[sectionKey] : null;

  const [settingsData, setSettingsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [inlineToast, setInlineToast] = useState('');
  const [modal, setModal] = useState(null);
  const [pushState, setPushState] = useState({
    supported: false,
    subscribed: false,
    permission: 'default',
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
      setPushState({ supported: false, subscribed: false, permission: 'unsupported' });
      return;
    }

    void getPushSubscriptionState()
      .then(setPushState)
      .catch(() => setPushState({ supported: true, subscribed: false, permission: Notification.permission }));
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

  const preferences = settingsData?.preferences || defaultPreferences;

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
      setPushState({ supported: false, subscribed: false, permission: 'unsupported' });
      return;
    }
    const state = await getPushSubscriptionState();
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
    const nextValue = !preferences[key];

    if (
      nextValue &&
      ['notifMatches', 'notifMessages', 'notifProfileViews', 'notifInterests'].includes(key) &&
      !pushState.subscribed
    ) {
      await handleEnablePush();
      const state = await getPushSubscriptionState();
      if (!state.subscribed) {
        showToast('Enable browser push to receive alerts when the app is closed.');
        return;
      }
    }

    await patchPreferences({ [key]: nextValue });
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
      setModal(null);
      showToast('Password changed successfully.');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Unable to change password');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await deleteMyAccount();
      logout();
      navigate('/login');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Unable to delete account');
      setDeleting(false);
    }
  };

  const handlePauseAccount = async () => {
    const nextValue = !preferences.accountPaused;
    try {
      const res = await setSettingsPaused(nextValue);
      await patchPreferences(
        { accountPaused: res.accountPaused },
        nextValue ? 'Account paused. Full hiding will be completed in the next backend phase.' : 'Account resumed.',
      );
    } catch (err) {
      showToast(err?.response?.data?.message || 'Unable to update pause status');
    }
  };

  const memberSinceLabel = account.memberSince
    ? new Date(account.memberSince).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'Recently joined';

  return (
    <div className="flex min-h-[100dvh] max-h-[100dvh] overflow-hidden bg-background">
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>

      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        <header className="shrink-0 border-b border-[#E8DDD4] dark:border-border bg-background px-4 pt-[max(0.35rem,env(safe-area-inset-top))] pb-3 sm:px-6">
          <div className="flex items-center gap-3">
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
                navigate('/settings', { replace: true, state: location.state });
              }}
              className="w-10 h-10 rounded-full inline-flex items-center justify-center text-foreground hover:bg-black/[0.06] dark:hover:bg-white/10 transition-colors"
              aria-label={showMenu ? 'Back to profile' : 'Back to settings'}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className={`font-semibold text-[2rem] leading-none tracking-tight ${textHeading}`}>
                {showMenu ? 'Settings' : activeMeta?.title || 'Settings'}
              </h1>
              <p className={`text-xs mt-1.5 ${textBody}`}>
                {showMenu ? 'Profile, privacy, notifications, and account controls' : activeMeta?.subtitle || ''}
              </p>
            </div>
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
              <div className={`${surfaceCard} rounded-[24px] px-5 py-6 text-sm ${textBody}`}>Loading settings...</div>
            ) : (
              <>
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
                        {
                          key: 'notifications',
                          label: 'Notifications',
                          sublabel: 'Push delivery and in-app preferences',
                          icon: Bell,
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
                          sublabel: 'Pause, log out, or delete your account',
                          icon: AlertTriangle,
                          danger: true,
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
                        <SettingRow
                          icon={Shield}
                          label="Profile verification"
                          sublabel="Review your verification status and submitted details"
                          onClick={() => navigate('/profile/verification')}
                        />
                        <SettingRow
                          icon={KeyRound}
                          label="Change password"
                          sublabel="Update your login password securely"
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
                              ? <span className={`text-xs ${textMuted}`}>Preparing…</span>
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
                            key: 'profileVisible',
                            label: 'Show my profile',
                            sublabel: 'Your profile appears in search results and recommendations',
                          },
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
                          {
                            key: 'readReceipts',
                            label: 'Read receipts',
                            sublabel: "Let others know when you've read their messages",
                          },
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
                          <p className={`text-sm font-medium ${textHeading}`}>Photo visibility</p>
                          <p className={`text-xs sm:text-sm ${textMuted} mt-0.5 mb-4 leading-snug`}>Choose who can see your profile photos</p>
                          <div className="space-y-2 pb-4">
                            {[
                              { value: 'ALL', label: 'Everyone', sublabel: 'All users can view your photos' },
                              { value: 'MATCHES', label: 'Matches only', sublabel: 'People you have interacted with' },
                              { value: 'NONE', label: 'No one', sublabel: 'Photos hidden from all users' },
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
                              {pushState.supported
                                ? pushState.subscribed
                                  ? 'Enabled for this browser'
                                  : pushState.permission === 'denied'
                                    ? 'Blocked by browser — check site settings'
                                    : 'Not enabled yet for this browser'
                                : 'Not supported on this browser'}
                            </p>
                          </div>
                          {pushState.supported ? (
                            <button
                              type="button"
                              onClick={pushState.subscribed ? handleDisablePush : handleEnablePush}
                              disabled={pushBusy}
                              className={`min-h-[44px] rounded-2xl px-5 text-sm font-semibold flex-shrink-0 ${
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
                          { key: 'notifMatches', label: 'New matches', sublabel: 'When someone matches with you' },
                          { key: 'notifMessages', label: 'New messages', sublabel: 'When you receive a chat message' },
                          { key: 'notifInterests', label: 'Interests received', sublabel: 'When someone sends you an interest' },
                          { key: 'notifProfileViews', label: 'Profile views', sublabel: 'When someone views your profile' },
                          { key: 'notifSounds', label: 'In-app sounds', sublabel: 'Play a sound for in-app notifications' },
                        ].map((item) => (
                          <div key={item.key} className="flex items-center gap-4 px-5 py-4 min-h-[72px]">
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm font-medium ${textHeading}`}>{item.label}</p>
                              <p className={`text-xs sm:text-sm ${textMuted} mt-0.5 leading-snug`}>{item.sublabel}</p>
                            </div>
                            <Toggle
                              enabled={Boolean(preferences[item.key])}
                              onToggle={() => void toggleNotificationPreference(item.key)}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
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
                          onClick={() => window.open('mailto:support@waniconnect.com?subject=Bug%20Report', '_self')}
                        />
                      </div>
                    </div>

                    <div>
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>Legal</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden divide-y divide-[#E8DDD4] dark:divide-border`}>
                        <SettingRow
                          icon={Shield}
                          label="Privacy policy"
                          sublabel="Read how your data is handled and protected"
                          onClick={() => navigate('/privacy')}
                        />
                        <SettingRow
                          icon={User}
                          label="Consumer Terms"
                          sublabel="Terms of service for using Wani Connect"
                          onClick={() => navigate('/terms')}
                        />
                        <SettingRow
                          icon={HelpCircle}
                          label="Usage Policy"
                          sublabel="Acceptable use and community rules"
                          onClick={() => navigate('/usage')}
                        />
                      </div>
                    </div>
                  </div>
                ) : null}

                {!showMenu && sectionKey === 'manage' ? (
                  <div className="space-y-5">
                    <div>
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>Availability</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
                        <div className="flex items-center gap-4 px-5 py-4 min-h-[72px]">
                          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 bg-[#F59E0B15]`}>
                            <PauseCircle className="w-4 h-4 text-[#B45309] dark:text-[#FCD34D]" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm font-medium ${textHeading}`}>
                              {preferences.accountPaused ? 'Account paused' : 'Pause account'}
                            </p>
                            <p className={`text-xs sm:text-sm ${textMuted} mt-0.5 leading-snug`}>
                              {preferences.accountPaused
                                ? 'Your profile is hidden from search and suggestions'
                                : 'Temporarily hide your profile — you can resume at any time'}
                            </p>
                          </div>
                          <Toggle
                            enabled={Boolean(preferences.accountPaused)}
                            onToggle={() => void handlePauseAccount()}
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>Session</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
                        <SettingRow
                          icon={LogOut}
                          label="Log out"
                          sublabel="Sign out of your account on this device"
                          onClick={() => { logout(); navigate('/login'); }}
                          danger
                        />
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
                            sublabel="Deactivate and permanently hide this account"
                            onClick={() => setModal('delete')}
                            danger
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </main>
      </div>

      <AppNavbar />

      <AnimatePresence>
        {modal === 'password' ? (
          <ChangePasswordModal
            onClose={() => setModal(null)}
            onSave={handleChangePassword}
            saving={saving}
          />
        ) : null}
        {modal === 'delete' ? (
          <DeleteAccountModal
            onClose={() => setModal(null)}
            onConfirm={handleDeleteAccount}
            deleting={deleting}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
