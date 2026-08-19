import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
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
  AtSign,
  KeyRound,
  LogOut,
  Mail,
  MessageCircleHeart,
  MessageSquare,
  PauseCircle,
  Share2,
  Shield,
  Trash2,
  User,
  Users,
  X,
  Download,
} from 'lucide-react';
import { navigateBack } from '../common/navigateAppTab';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar } from '../common/navbar';
import { ContactUpdateCard } from '../editProfile/ContactUpdateCard';
import { useAuthContext } from '../../context/AuthContext';
import { usePresence } from '../../context/PresenceContext';
import { isSelfieVerificationEnabled } from '../../config/aadhaarFeature';
import {
  changeSettingsPassword,
  deleteMyAccount,
  exportMyData,
  getMySettings,
  setSettingsPaused,
  updateSettingsPreferences,
  withdrawConsent,
} from '../../services/settingsService';
import {
  getPushDeliveryStatus,
  isPushSupported,
  pushStatusLabel,
  subscribeToPush,
  unsubscribeFromPush,
} from '../../services/pushNotificationsService';
import { createSharedProfileLink } from '../../services/shareProfileService';
import {
  getMyUsername,
  getUsernameFormatError,
  normalizeUsernameInput,
  setMyUsername,
  setUsernameSearchable,
} from '../../services/usernameService';
import toast from 'react-hot-toast';
import { AboutUsSection } from './AboutUsSection';
import { FeedbackSection } from './FeedbackSection';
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
  const { t } = useTranslation();
  return (
    <div
      className={`${surfaceCard} rounded-[24px] overflow-hidden`}
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={t('settings.loading')}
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
  const { t } = useTranslation();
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
            aria-label={t('settings.close')}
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
  const { t } = useTranslation();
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
            aria-label={t('settings.close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <h3 id="settings-logout-title" className={`${textHeading} font-semibold text-lg mb-1`}>
          {t('home.logout.title')}
        </h3>
        <p className={`text-sm ${textMuted} mb-6 leading-relaxed`}>
          {t('home.logout.message')}
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className={`flex-1 min-h-[44px] py-2.5 border ${shellBorder} rounded-xl text-sm font-medium ${textBody} ${hoverRow} transition-colors`}
          >
            {t('home.logout.stay')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 min-h-[44px] py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors"
          >
            {t('home.logout.confirm')}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function ChangePasswordModal({ onClose, onSave, saving, hasPassword = true }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (hasPassword && !form.current) {
      setError(t('settings.password.errCurrent'));
      return;
    }
    if (form.next.length < 8) {
      setError(t('settings.password.errLength'));
      return;
    }
    if (form.next !== form.confirm) {
      setError(t('settings.password.errMatch'));
      return;
    }
    setError('');
    await onSave({
      ...(hasPassword ? { currentPassword: form.current } : {}),
      newPassword: form.next,
    });
  };

  const fields = [
    ...(hasPassword ? [{ key: 'current', label: t('settings.password.current') }] : []),
    { key: 'next', label: hasPassword ? t('settings.password.new') : t('settings.password.password') },
    { key: 'confirm', label: t('settings.password.confirm') },
  ];

  return (
    <ModalShell title={hasPassword ? t('settings.password.changeTitle') : t('settings.password.setTitle')} onClose={onClose}>
      <div className="space-y-4">
        {!hasPassword ? (
          <p className={`text-sm ${textMuted} leading-relaxed`}>
            {t('settings.password.whatsappHint')}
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
              placeholder={t('settings.password.placeholder')}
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
          {saving ? t('settings.password.updating') : (hasPassword ? t('settings.password.update') : t('settings.password.set'))}
        </button>
      </div>
    </ModalShell>
  );
}

function SetUsernameModal({ currentUsername, onClose, onSave, saving, isCreator }) {
  const { t } = useTranslation();
  const [value, setValue] = useState(currentUsername || '');
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    const normalized = normalizeUsernameInput(value);
    if (getUsernameFormatError(normalized)) {
      setError(t('settings.username.errFormat'));
      return;
    }
    setError('');
    try {
      await onSave(normalized);
    } catch (err) {
      const status = err?.response?.status;
      const message = err?.response?.data?.message;
      if (status === 409 || message === 'This username is not available') {
        setError(t('settings.username.errTaken'));
        return;
      }
      setError(typeof message === 'string' && message ? message : t('settings.username.errSave'));
    }
  };

  return (
    <ModalShell
      title={currentUsername ? t('settings.username.editTitle') : t('settings.username.setTitle')}
      onClose={onClose}
    >
      <div className="space-y-4">
        <p className={`text-sm ${textMuted} leading-relaxed`}>
          {isCreator ? t('settings.username.hintCreator') : t('settings.username.hintCandidate')}
        </p>
        <div>
          <label className={`block text-sm font-medium ${textBody} mb-1.5`} htmlFor="settings-username-input">
            {t('settings.username.fieldLabel')}
          </label>
          <div className={`flex items-center rounded-2xl border ${shellBorder} overflow-hidden ${focusRing}`}>
            <span className={`pl-3 text-sm font-semibold ${textMuted}`}>@</span>
            <input
              id="settings-username-input"
              type="text"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (error) setError('');
              }}
              className={`w-full bg-transparent px-2 py-3 text-sm ${textHeading} outline-none`}
              placeholder={t('settings.username.placeholder')}
            />
          </div>
        </div>
        {error ? <p className="text-sm text-[#EF4444]">{error}</p> : null}
        <button
          type="button"
          onClick={() => void handleSubmit()}
          disabled={saving}
          className="w-full min-h-[48px] rounded-2xl text-sm font-semibold text-white disabled:opacity-60"
          style={{ background: PRIMARY_BTN_GRADIENT }}
        >
          {saving ? t('settings.username.saving') : t('settings.username.save')}
        </button>
      </div>
    </ModalShell>
  );
}

export function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { token, user, profileId, login, logout } = useAuthContext();
  const { setShowOnlineStatus } = usePresence();

  const sectionKey = new URLSearchParams(location.search).get('section');
  const showMenu = !sectionKey;
  const returnToPath = location.state?.returnTo || '/profile/me/view';

  const sectionMeta = useMemo(() => ({
    account: { title: t('settings.menu.account'), icon: User },
    privacy: { title: t('settings.menu.privacy'), icon: Shield },
    family: { title: t('settings.menu.family'), icon: Users },
    notifications: { title: t('settings.menu.notifications'), icon: Bell },
    why: { title: t('settings.menu.subscription'), icon: IndianRupee },
    support: { title: t('settings.menu.support'), icon: HelpCircle },
    report: { title: t('settings.menu.report'), icon: MessageSquare },
    manage: { title: t('settings.menu.manage'), icon: AlertTriangle },
    feedback: { title: t('settings.menu.feedback'), icon: MessageCircleHeart },
    about: { title: t('settings.menu.about'), icon: Info },
  }), [t]);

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
  const [usernameState, setUsernameState] = useState({
    username: null,
    usernameSearchable: true,
    profileId: null,
    loaded: false,
    unavailable: false,
  });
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
      try {
        const usernameData = await getMyUsername();
        setUsernameState({
          username: usernameData?.username || null,
          usernameSearchable: usernameData?.usernameSearchable !== false,
          profileId: usernameData?.profileId || null,
          loaded: true,
          unavailable: false,
        });
      } catch {
        setUsernameState({
          username: null,
          usernameSearchable: true,
          profileId: null,
          loaded: true,
          unavailable: true,
        });
      }
    } catch (err) {
      showToast(err?.response?.data?.message || t('settings.toast.loadFailed'));
    } finally {
      setLoading(false);
    }
  }, [showToast, t]);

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
    (account.fullName || t('settings.userFallback'))
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()
  ), [account.fullName, t]);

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
      showToast(err?.response?.data?.message || t('settings.toast.saveFailed'));
    }
  }, [settingsData, showToast, t]);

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
      showToast(t('settings.toast.pushEnabled'));
    } catch (err) {
      showToast(err?.message || t('settings.toast.pushEnableFailed'));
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
      showToast(t('settings.toast.pushDisabled'));
    } catch (err) {
      showToast(err?.message || t('settings.toast.pushDisableFailed'));
      await refreshPushState();
    } finally {
      setPushBusy(false);
    }
  };

  const toggleNotificationPreference = async (key) => {
    if (key === 'notifProfileViews' && !preferences.showWhoViewedProfile) {
      showToast(t('settings.toast.whoViewedFirst'));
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
      showToast(t('settings.toast.pushTip'));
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
          title: t('settings.shareNative.title', { name: account.fullName || t('settings.shareNative.titleFallback') }),
          text: t('settings.shareNative.text'),
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        showToast(t('settings.toast.shareCopied'));
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        showToast(err?.response?.data?.message || t('settings.toast.shareFailed'));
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
      showToast(user?.hasPassword ? t('settings.toast.passwordChanged') : t('settings.toast.passwordSet'));
    } catch (err) {
      showToast(err?.response?.data?.message || t('settings.toast.passwordFailed'));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveUsername = async (username) => {
    setSaving(true);
    try {
      const res = await setMyUsername(username);
      setUsernameState((prev) => ({
        ...prev,
        username: res?.username || username,
        usernameSearchable: res?.usernameSearchable !== false,
        profileId: res?.profileId || prev.profileId,
        loaded: true,
        unavailable: false,
      }));
      setModal(null);
      showToast(t('settings.toast.usernameSaved'));
    } catch (err) {
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const handleToggleUsernameSearchable = async () => {
    if (!usernameState.username) {
      showToast(t('settings.toast.usernameSetFirst'));
      return;
    }
    const nextValue = !usernameState.usernameSearchable;
    const previous = usernameState;
    setUsernameState((prev) => ({ ...prev, usernameSearchable: nextValue }));
    try {
      const res = await setUsernameSearchable(nextValue);
      setUsernameState((prev) => ({
        ...prev,
        usernameSearchable: res?.usernameSearchable ?? nextValue,
      }));
      showToast(
        nextValue
          ? t('settings.privacy.usernameSearchOn')
          : t('settings.privacy.usernameSearchOff'),
      );
    } catch (err) {
      setUsernameState(previous);
      showToast(err?.response?.data?.message || t('settings.toast.saveFailed'));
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
      showToast(t('settings.toast.accountDeleted') || 'Account deleted');
      logout();
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || t('settings.errors.deleteFailed');
      showToast(typeof msg === 'string' ? msg : t('settings.errors.deleteFailed'));
    } finally {
      setDeleting(false);
      setModal(null);
    }
  };

  const handleExportMyData = async () => {
    try {
      const data = await exportMyData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `wani-connect-my-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Your data export downloaded');
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || 'Could not export data';
      showToast(typeof msg === 'string' ? msg : 'Could not export data');
    }
  };

  const handleWithdrawConsent = async () => {
    const ok = window.confirm(
      'Withdraw consent? Your profile will be hidden from matching. You can delete your account afterward to erase data.',
    );
    if (!ok) return;
    try {
      const res = await withdrawConsent('user-requested');
      showToast(res?.message || 'Consent withdrawn. Profile hidden from matching.');
      await loadSettings();
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || 'Could not withdraw consent';
      showToast(typeof msg === 'string' ? msg : 'Could not withdraw consent');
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
          ? t('settings.toast.paused')
          : t('settings.toast.resumed'),
      );
    } catch (err) {
      setPausing(false);
      showToast(err?.response?.data?.message || t('settings.toast.pauseFailed'));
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
      showToast(t('settings.toast.resumedVisible'));
    } catch (err) {
      showToast(err?.response?.data?.message || t('settings.toast.resumeFailed'));
    }
  };

  const pausedUntilLabel = preferences.accountPausedUntil
    ? new Date(preferences.accountPausedUntil).toLocaleDateString(i18n.language === 'mr' ? 'mr-IN' : 'en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
    : null;

  const memberSinceLabel = account.memberSince
    ? new Date(account.memberSince).toLocaleDateString(i18n.language === 'mr' ? 'mr-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : t('settings.recentlyJoined');

  return (
    <div className="wani-app-shell flex overflow-hidden bg-background">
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
              aria-label={showMenu ? t('settings.backToProfile') : sectionKey === 'report' ? t('settings.backToHelp') : t('settings.backToSettings')}
            >
              <ChevronLeft className="w-7 h-7" strokeWidth={2.25} />
            </button>
            <h1 className={`${textHeading} font-bold text-[1.35rem] leading-none tracking-tight flex-1`}>
              {showMenu ? t('settings.title') : activeMeta?.title || t('settings.title')}
            </h1>
            <button
              type="button"
              onClick={() => setModal('logout')}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 mr-1 rounded-xl text-[#EF4444] active:opacity-70"
              aria-label={t('settings.logOutAria')}
            >
              <LogOut className="w-5 h-5" strokeWidth={2.25} />
              <span className="text-sm font-bold">{t('settings.logOut')}</span>
            </button>
          </div>
        </header>

        <main
          className="flex-1 overflow-y-auto overscroll-y-none px-4 pt-4 sm:px-6 sm:pt-6"
          style={{ paddingBottom: '1rem' }}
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
                          label: t('settings.menu.account'),
                          sublabel: t('settings.menu.accountSub'),
                          icon: User,
                        },
                        {
                          key: 'privacy',
                          label: t('settings.menu.privacy'),
                          sublabel: t('settings.menu.privacySub'),
                          icon: Shield,
                        },
                        ...(isCandidate
                          ? [{
                            key: 'family',
                            label: t('settings.menu.family'),
                            sublabel: t('settings.menu.familySub'),
                            icon: Users,
                          }]
                          : []),
                        {
                          key: 'notifications',
                          label: t('settings.menu.notifications'),
                          sublabel: t('settings.menu.notificationsSub'),
                          icon: Bell,
                        },
                        {
                          key: 'why',
                          label: t('settings.menu.subscription'),
                          sublabel: t('settings.menu.subscriptionSub'),
                          icon: IndianRupee,
                        },
                        {
                          key: 'support',
                          label: t('settings.menu.support'),
                          sublabel: t('settings.menu.supportSub'),
                          icon: HelpCircle,
                        },
                        {
                          key: 'manage',
                          label: t('settings.menu.manage'),
                          sublabel: t('settings.menu.manageSub'),
                          icon: AlertTriangle,
                          danger: true,
                        },
                        {
                          key: 'feedback',
                          label: t('settings.menu.feedback'),
                          sublabel: t('settings.menu.feedbackSub'),
                          icon: MessageCircleHeart,
                        },
                        {
                          key: 'about',
                          label: t('settings.menu.about'),
                          sublabel: t('settings.menu.aboutSub'),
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
                          <p className={`text-lg font-semibold ${textHeading} truncate`}>{account.fullName || t('settings.yourProfile')}</p>
                          <p className={`text-sm ${textMuted} mt-0.5 truncate`}>{account.email || t('settings.noEmail')}</p>
                          {account.phone ? (
                            <p className={`text-sm ${textMuted} truncate`}>{account.phone}</p>
                          ) : null}
                          <p className={`text-xs ${textBody} mt-1.5`}>{t('settings.memberSince', { date: memberSinceLabel })}</p>
                        </div>
                      </div>
                      <div className={`px-5 pb-5 grid grid-cols-2 gap-3 border-t ${shellBorder} pt-4`}>
                        <button
                          type="button"
                          onClick={() => navigate('/profile/me/view')}
                          className={`min-h-[44px] rounded-2xl border ${shellBorder} text-sm font-semibold ${textBrand} ${hoverRow}`}
                        >
                          {t('settings.viewProfile')}
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('/profile/me/edit')}
                          className="min-h-[44px] rounded-2xl text-sm font-semibold text-white"
                          style={{ background: PRIMARY_BTN_GRADIENT }}
                        >
                          {t('settings.editProfile')}
                        </button>
                      </div>
                    </div>

                    {/* Contact details group */}
                    <div>
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>{t('settings.contact')}</p>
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
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>{t('settings.securityProfile')}</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden divide-y divide-[#E8DDD4] dark:divide-border`}>
                        {/* Trusted Member / selfie verification */}
                        {isCandidate && isSelfieVerificationEnabled() ? (
                        <SettingRow
                          icon={Shield}
                          label={t('settings.account.trustedMember')}
                          sublabel={t('settings.account.trustedMemberSub')}
                          onClick={() => navigate('/profile/verification')}
                        />
                        ) : null}
                        <SettingRow
                          icon={KeyRound}
                          label={user?.hasPassword ? t('settings.account.changePassword') : t('settings.account.setPassword')}
                          sublabel={user?.hasPassword
                            ? t('settings.account.changePasswordSub')
                            : t('settings.account.setPasswordSub')}
                          onClick={() => setModal('password')}
                        />
                        {!usernameState.unavailable ? (
                          <SettingRow
                            icon={AtSign}
                            label={usernameState.username
                              ? t('settings.account.username')
                              : t('settings.account.setUsername')}
                            sublabel={usernameState.username
                              ? `@${usernameState.username}`
                              : t('settings.account.setUsernameSub')}
                            onClick={() => setModal('username')}
                          />
                        ) : null}
                      </div>
                    </div>

                    {/* Share */}
                    <div>
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>{t('settings.share')}</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
                        <SettingRow
                          icon={Share2}
                          label={t('settings.account.shareProfile')}
                          sublabel={t('settings.account.shareProfileSub')}
                          onClick={handleShareProfile}
                          action={
                            shareBusy
                              ? <span className={`text-xs ${textMuted}`}>{t('settings.preparing')}</span>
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
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>{t('settings.visibility')}</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden divide-y divide-[#E8DDD4] dark:divide-border`}>
                        {[
                          {
                            key: 'showOnlineStatus',
                            label: t('settings.privacy.showActivity'),
                            sublabel: t('settings.privacy.showActivitySub'),
                            onToggle: async () => {
                              const nextValue = !preferences.showOnlineStatus;
                              await patchPreferences({ showOnlineStatus: nextValue });
                              setShowOnlineStatus(nextValue);
                            },
                          },
                          ...(isCandidate
                            ? [{
                              key: 'showWhoViewedProfile',
                              label: t('settings.privacy.whoViewed'),
                              sublabel: t('settings.privacy.whoViewedSub'),
                              onToggle: async () => {
                                const nextValue = !preferences.showWhoViewedProfile;
                                const changes = { showWhoViewedProfile: nextValue };
                                if (!nextValue) {
                                  changes.notifProfileViews = false;
                                }
                                await patchPreferences(
                                  changes,
                                  nextValue
                                    ? t('settings.privacy.whoViewedOn')
                                    : t('settings.privacy.whoViewedOff'),
                                );
                              },
                            }]
                            : []),
                          {
                            key: 'readReceipts',
                            label: t('settings.privacy.readReceipts'),
                            sublabel: t('settings.privacy.readReceiptsSub'),
                          },
                          ...(isCandidate
                            ? [{
                              key: 'allowDirectFirstMessage',
                              label: t('settings.privacy.allowFirstMessage'),
                              sublabel: t('settings.privacy.allowFirstMessageSub'),
                            }]
                            : []),
                          ...(!usernameState.unavailable
                            ? [{
                              key: 'usernameSearchable',
                              label: t('settings.privacy.usernameSearch'),
                              sublabel: usernameState.username
                                ? t('settings.privacy.usernameSearchSub')
                                : t('settings.privacy.usernameSearchSubUnset'),
                              disabled: !usernameState.username,
                              onToggle: handleToggleUsernameSearchable,
                            }]
                            : []),
                        ].map((item) => (
                          <div key={item.key} className="flex items-center gap-4 px-5 py-4 min-h-[72px]">
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm font-medium ${textHeading}`}>{item.label}</p>
                              <p className={`text-xs sm:text-sm ${textMuted} mt-0.5 leading-snug`}>{item.sublabel}</p>
                            </div>
                            <Toggle
                              enabled={item.key === 'usernameSearchable'
                                ? Boolean(usernameState.usernameSearchable)
                                : Boolean(preferences[item.key])}
                              disabled={Boolean(item.disabled)}
                              onToggle={item.onToggle || (() => patchPreferences({ [item.key]: !preferences[item.key] }))}
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Photo visibility */}
                    <div>
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>{t('settings.photos')}</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
                        <div className="px-5 pt-4 pb-1">
                          <p className={`text-sm font-medium ${textHeading}`}>{t('settings.privacy.extraPhotos')}</p>
                          <p className={`text-xs sm:text-sm ${textMuted} mt-0.5 mb-4 leading-snug`}>
                            {t('settings.privacy.extraPhotosSub')}
                          </p>
                          <div className="space-y-2 pb-4">
                            {[
                              {
                                value: 'ALL',
                                label: t('settings.privacy.everyone'),
                                sublabel: t('settings.privacy.everyoneSub'),
                              },
                              {
                                value: 'CANDIDATES',
                                label: t('settings.privacy.candidatesOnly'),
                                sublabel: t('settings.privacy.candidatesOnlySub'),
                              },
                            ].map((option) => {
                              const active = preferences.photoVisibility === option.value;
                              return (
                                <button
                                  key={option.value}
                                  type="button"
                                  onClick={() => patchPreferences({ photoVisibility: option.value }, t('settings.privacy.photosVisibleTo', { who: option.label }))}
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
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>{t('settings.pushDelivery')}</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
                        <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="min-w-0 flex-1">
                            <p className={`text-sm font-medium ${textHeading}`}>{t('settings.notifications.browserPush')}</p>
                            <p className={`text-xs sm:text-sm ${textMuted} mt-0.5 leading-snug`}>
                              {pushStatusLabel(pushState.status || (pushState.subscribed ? 'subscribed' : 'default'), t)}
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
                              {pushBusy ? t('settings.pleaseWait') : pushState.subscribed ? t('settings.disable') : t('settings.enable')}
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {/* Notification types */}
                    <div>
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>{t('settings.whatToNotify')}</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden divide-y divide-[#E8DDD4] dark:divide-border`}>
                        {[
                          {
                            key: 'notifInterests',
                            label: t('settings.notifications.interests'),
                            sublabel: isCreator
                              ? t('settings.notifications.interestsSubCreator')
                              : t('settings.notifications.interestsSub'),
                          },
                          {
                            key: 'notifMatches',
                            label: t('settings.notifications.matches'),
                            sublabel: isCreator
                              ? t('settings.notifications.matchesSubCreator')
                              : t('settings.notifications.matchesSub'),
                          },
                          ...(isCandidate
                            ? [
                              {
                                key: 'notifMessages',
                                label: t('settings.notifications.messages'),
                                sublabel: t('settings.notifications.messagesSub'),
                              },
                              {
                                key: 'notifProfileViews',
                                label: t('settings.notifications.profileViews'),
                                sublabel: preferences.showWhoViewedProfile
                                  ? t('settings.notifications.profileViewsSub')
                                  : t('settings.notifications.profileViewsLocked'),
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
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>{t('settings.contact')}</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden divide-y divide-[#E8DDD4] dark:divide-border`}>
                        <SettingRow
                          icon={Mail}
                          label={t('settings.support.contactSupport')}
                          sublabel={t('settings.support.contactSupportSub')}
                          onClick={() => window.open('mailto:support@waniconnect.com', '_self')}
                        />
                        <SettingRow
                          icon={MessageSquare}
                          label={t('settings.support.reportProblem')}
                          sublabel={t('settings.support.reportProblemSub')}
                          onClick={() => navigate('/settings?section=report', { replace: true, state: location.state })}
                        />
                      </div>
                    </div>

                    <div>
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>{t('settings.legal')}</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden divide-y divide-[#E8DDD4] dark:divide-border`}>
                        <SettingRow
                          icon={Shield}
                          label={t('settings.support.privacyPolicy')}
                          sublabel={t('settings.support.privacyPolicySub')}
                          onClick={() => openLegalInBrowser('privacy')}
                        />
                        <SettingRow
                          icon={User}
                          label={t('settings.support.consumerTerms')}
                          sublabel={t('settings.support.consumerTermsSub')}
                          onClick={() => openLegalInBrowser('terms')}
                        />
                        <SettingRow
                          icon={HelpCircle}
                          label={t('settings.support.usagePolicy')}
                          sublabel={t('settings.support.usagePolicySub')}
                          onClick={() => openLegalInBrowser('usage')}
                        />
                        <SettingRow
                          icon={Shield}
                          label="Withdraw privacy consent"
                          sublabel={
                            settingsData?.consent?.active
                              ? 'Hide your profile from matching (DPDP withdraw). Delete account to erase data.'
                              : 'No active consent on file — profile may already be hidden.'
                          }
                          onClick={() => void handleWithdrawConsent()}
                          danger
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
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>{t('settings.availability')}</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
                        {preferences.accountPaused ? (
                          <div className="flex items-center gap-4 px-5 py-4 min-h-[72px]">
                            <div className="w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 bg-[#F59E0B15]">
                              <PauseCircle className="w-4 h-4 text-[#B45309] dark:text-[#FCD34D]" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm font-medium ${textHeading}`}>{t('settings.manage.profileHidden')}</p>
                              <p className={`text-xs sm:text-sm ${textMuted} mt-0.5 leading-snug`}>
                                {pausedUntilLabel
                                  ? t('settings.manage.hiddenUntil', { date: pausedUntilLabel })
                                  : t('settings.manage.hiddenUntilResume')}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleResumeAccount()}
                              className={`text-sm font-semibold ${textBrand} min-h-[44px] px-2`}
                            >
                              {t('settings.unhide')}
                            </button>
                          </div>
                        ) : (
                          <SettingRow
                            icon={PauseCircle}
                            label={t('settings.manage.pauseAccount')}
                            sublabel={t('settings.manage.pauseAccountSub')}
                            onClick={() => { setPausing(false); setModal('pause'); }}
                          />
                        )}
                      </div>
                    </div>

                    <div>
                      <p className={`text-xs font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>Your data</p>
                      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
                        <SettingRow
                          icon={Download}
                          label="Download my data"
                          sublabel="Account, profile, activity & consents (no internal IDs)"
                          onClick={() => void handleExportMyData()}
                        />
                      </div>
                    </div>

                    <div>
                      <p className={`text-xs font-semibold uppercase tracking-wider text-[#EF4444]/70 px-1 mb-2`}>{t('settings.dangerZone')}</p>
                      <div className="rounded-[24px] border border-[#EF444430] dark:border-[#EF444425] overflow-hidden bg-card shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none">
                        <div className="px-5 py-4">
                          <p className={`text-xs sm:text-sm ${textMuted} leading-relaxed`}>
                            {t('settings.manage.deleteWarning')}
                          </p>
                        </div>
                        <div className={`border-t border-[#EF444430] dark:border-[#EF444425]`}>
                          <SettingRow
                            icon={Trash2}
                            label={t('settings.manage.deleteAccount')}
                            sublabel={t('settings.manage.deleteAccountSub')}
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

                {!showMenu && sectionKey === 'feedback' ? (
                  <FeedbackSection />
                ) : null}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </main>

        <AppNavbar />
      </div>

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
        {modal === 'username' ? (
          <SetUsernameModal
            currentUsername={usernameState.username || ''}
            onClose={() => setModal(null)}
            onSave={handleSaveUsername}
            saving={saving}
            isCreator={isCreator}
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
            hasPassword={Boolean(user?.hasPassword ?? settings?.metadata?.hasPassword)}
            userName={(account.fullName || user?.fullName || t('home.greeting.fallbackName')).split(' ')[0]}
            onConfirm={(payload) => void handleDeleteAccount(payload)}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
