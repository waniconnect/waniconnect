import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  Bell,
  Check,
  ChevronLeft,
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
  Eye,
  FileText,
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
  setMyUsername,
  setUsernameSearchable,
} from '../../services/usernameService';
import toast from 'react-hot-toast';
import { SetUsernameModal } from '../components/SetUsernameModal';
import { AboutUsSection } from './AboutUsSection';
import { FeedbackSection } from './FeedbackSection';
import { DeleteAccountFlow, PauseAccountFlow } from './AccountLifecycleFlows';
import { FamilyAccessSection } from './FamilyAccessSection';
import { ReportProblemSection } from './ReportProblemSection';
import { WhyWaniConnectSection } from './WhyWaniConnectSection';
import { openLegalInBrowser } from './legalShared';
import {
  SettingsFootnote,
  SettingsGroup,
  SettingsLargeTitle,
  SettingsProfileCard,
  SettingsRow,
  SettingsSearchBar,
  SettingsSectionLabel,
  SettingsToggle,
} from './settingsUi';
import {
  filterSettingsSearch,
  getSpeechRecognitionCtor,
  settingsSearchHref,
} from './settingsSearch';

const BRAND_MAROON = '#6B1428';
const BRAND_MAROON_LIGHT = '#8B2540';
const PRIMARY_BTN_GRADIENT = `linear-gradient(135deg, ${BRAND_MAROON}, ${BRAND_MAROON_LIGHT})`;

const shellBorder = 'border-[#E8DDD4] dark:border-border';
const surfaceCard = `bg-card border ${shellBorder}`;
const textHeading = 'text-[#4A0D1C] dark:text-foreground';
const textBody = 'text-[#7A5C20] dark:text-muted-foreground';
const textMuted = 'text-muted-foreground';
const hoverRow = 'hover:bg-[#FDF8F3] dark:hover:bg-muted';
const headerSurface = 'bg-[#F3EEE8] dark:bg-black';
const focusRing =
  'focus:outline-none focus:ring-2 focus:ring-[#6B1428]/25 dark:focus:ring-[#E8D5A3]/30 focus:border-[#6B1428] dark:focus:border-[#E8D5A3]';
const bone = 'animate-pulse bg-[#E8DDD4] dark:bg-elevated';

function SettingsSectionSkeleton({ rows = 5 }) {
  const { t } = useTranslation();
  return (
    <div className="wani-settings-group" role="status" aria-live="polite" aria-busy="true" aria-label={t('settings.loading')}>
      <div className="wani-settings-group-body">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="wani-settings-row">
            <div className={`w-[29px] h-[29px] rounded-[7px] shrink-0 ${bone}`} />
            <div className={`h-4 w-[46%] max-w-[160px] rounded-md ${bone}`} />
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
  notifVerification: true,
  accountPaused: false,
  accountPausedUntil: null,
};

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
  const [searchQuery, setSearchQuery] = useState('');
  const [listening, setListening] = useState(false);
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
  const speechRef = useRef(null);
  const micSupported = Boolean(getSpeechRecognitionCtor());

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
    try {
      speechRef.current?.stop?.();
    } catch {
      // Speech recognition may already be stopped.
    }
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

  useEffect(() => {
    const focus = new URLSearchParams(location.search).get('focus');
    if (!focus || loading) return undefined;
    let tries = 0;
    let highlightTimer = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      const safe = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(focus) : focus.replace(/"/g, '');
      const el = document.querySelector(`[data-settings-focus="${safe}"]`);
      if (!el && tries < 20) return;
      window.clearInterval(timer);
      if (!el) return;
      el.classList.add('is-focused');
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      highlightTimer = window.setTimeout(() => el.classList.remove('is-focused'), 1800);
    }, 80);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(highlightTimer);
    };
  }, [location.search, loading, sectionKey]);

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
    if (shareBusy) return;

    const shareProfileId = usernameState.profileId || profileId || null;
    if (!shareProfileId) {
      showToast(t('settings.toast.shareNoProfile'));
      return;
    }

    setShareBusy(true);
    try {
      const linkData = await createSharedProfileLink(shareProfileId);
      const url = linkData?.path ? `${window.location.origin}${linkData.path}` : window.location.origin;
      const sharePayload = {
        title: t('settings.shareNative.title', { name: account.fullName || t('settings.shareNative.titleFallback') }),
        text: t('settings.shareNative.text'),
        url,
      };

      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          await navigator.share(sharePayload);
          return;
        } catch (shareErr) {
          if (shareErr?.name === 'AbortError') return;
        }
      }

      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        showToast(t('settings.toast.shareCopied'));
      } else {
        showToast(url);
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      const apiMessage = err?.response?.data?.message;
      const message = Array.isArray(apiMessage)
        ? apiMessage.filter(Boolean).join(' ')
        : (apiMessage || err?.message || t('settings.toast.shareFailed'));
      showToast(message);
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
      showToast(t('settings.toast.exportDone'));
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || t('settings.toast.exportFailed');
      showToast(typeof msg === 'string' ? msg : t('settings.toast.exportFailed'));
    }
  };

  const handleWithdrawConsent = async () => {
    const ok = window.confirm(t('settings.support.withdrawConfirm'));
    if (!ok) return;
    try {
      const res = await withdrawConsent('user-requested');
      showToast(res?.message || t('settings.support.withdrawDone'));
      await loadSettings();
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || t('settings.support.withdrawFailed');
      showToast(typeof msg === 'string' ? msg : t('settings.support.withdrawFailed'));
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

  const handleMicSearch = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;
    try {
      speechRef.current?.stop?.();
    } catch {
      // Ignore a previous session that already ended.
    }
    const recognition = new Ctor();
    recognition.lang = i18n.language === 'mr' ? 'mr-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event?.results?.[0]?.[0]?.transcript;
      if (transcript) setSearchQuery(transcript);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    speechRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const openSection = (key, focus) => {
    const params = new URLSearchParams();
    params.set('section', key);
    if (focus) params.set('focus', focus);
    navigate(`/settings?${params.toString()}`, { replace: true, state: location.state });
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

  const profileSubtitle = account.email || account.phone || t('settings.memberSince', { date: memberSinceLabel });
  const searching = showMenu && searchQuery.trim().length > 0;

  const searchCatalog = useMemo(() => {
    const items = [
      { id: 'account', section: 'account', label: t('settings.menu.account'), sublabel: t('settings.menu.accountSub'), keywords: ['profile', 'password', 'email', 'phone'] },
      { id: 'privacy', section: 'privacy', label: t('settings.menu.privacy'), sublabel: t('settings.menu.privacySub'), keywords: ['visibility', 'photos'] },
      ...(isCandidate ? [{ id: 'family', section: 'family', label: t('settings.menu.family'), sublabel: t('settings.menu.familySub'), keywords: ['invite', 'parent'] }] : []),
      { id: 'notifications', section: 'notifications', label: t('settings.menu.notifications'), sublabel: t('settings.menu.notificationsSub'), keywords: ['push', 'alerts'] },
      { id: 'why', section: 'why', label: t('settings.menu.subscription'), sublabel: t('settings.menu.subscriptionSub'), keywords: ['plan', 'membership'] },
      { id: 'support', section: 'support', label: t('settings.menu.support'), sublabel: t('settings.menu.supportSub'), keywords: ['help', 'legal'] },
      { id: 'manage', section: 'manage', label: t('settings.menu.manage'), sublabel: t('settings.menu.manageSub'), keywords: ['pause', 'delete'] },
      { id: 'feedback', section: 'feedback', label: t('settings.menu.feedback'), sublabel: t('settings.menu.feedbackSub') },
      { id: 'about', section: 'about', label: t('settings.menu.about'), sublabel: t('settings.menu.aboutSub') },
      { id: 'view-profile', section: 'account', focus: 'view-profile', label: t('settings.viewProfile'), sectionLabel: t('settings.menu.account') },
      { id: 'edit-profile', section: 'account', focus: 'edit-profile', label: t('settings.editProfile'), sectionLabel: t('settings.menu.account') },
      { id: 'email', section: 'account', focus: 'email', label: t('settings.contactUpdate.emailLabel'), sublabel: account.email || t('settings.contactUpdate.notSet'), sectionLabel: t('settings.menu.account') },
      { id: 'phone', section: 'account', focus: 'phone', label: t('settings.contactUpdate.phoneLabel'), sublabel: account.phone || t('settings.contactUpdate.notSet'), sectionLabel: t('settings.menu.account') },
      ...(isCandidate && isSelfieVerificationEnabled()
        ? [{ id: 'trusted', section: 'account', focus: 'trusted', label: t('settings.account.trustedMember'), sublabel: t('settings.account.trustedMemberSub'), sectionLabel: t('settings.menu.account') }]
        : []),
      {
        id: 'password',
        section: 'account',
        focus: 'password',
        label: user?.hasPassword ? t('settings.account.changePassword') : t('settings.account.setPassword'),
        sublabel: user?.hasPassword ? t('settings.account.changePasswordSub') : t('settings.account.setPasswordSub'),
        sectionLabel: t('settings.menu.account'),
      },
      ...(!usernameState.unavailable
        ? [{
          id: 'username',
          section: 'account',
          focus: 'username',
          label: usernameState.username ? t('settings.account.username') : t('settings.account.setUsername'),
          sublabel: usernameState.username ? `@${usernameState.username}` : t('settings.account.setUsernameSub'),
          sectionLabel: t('settings.menu.account'),
        }]
        : []),
      { id: 'share', section: 'account', focus: 'share', label: t('settings.account.shareProfile'), sublabel: t('settings.account.shareProfileSub'), sectionLabel: t('settings.menu.account') },
      { id: 'activity', section: 'privacy', focus: 'showOnlineStatus', label: t('settings.privacy.showActivity'), sublabel: t('settings.privacy.showActivitySub'), sectionLabel: t('settings.menu.privacy') },
      ...(isCandidate
        ? [{ id: 'who-viewed', section: 'privacy', focus: 'showWhoViewedProfile', label: t('settings.privacy.whoViewed'), sublabel: t('settings.privacy.whoViewedSub'), sectionLabel: t('settings.menu.privacy') }]
        : []),
      { id: 'receipts', section: 'privacy', focus: 'readReceipts', label: t('settings.privacy.readReceipts'), sublabel: t('settings.privacy.readReceiptsSub'), sectionLabel: t('settings.menu.privacy') },
      ...(isCandidate
        ? [{ id: 'first-message', section: 'privacy', focus: 'allowDirectFirstMessage', label: t('settings.privacy.allowFirstMessage'), sublabel: t('settings.privacy.allowFirstMessageSub'), sectionLabel: t('settings.menu.privacy') }]
        : []),
      ...(!usernameState.unavailable
        ? [{ id: 'username-search', section: 'privacy', focus: 'usernameSearchable', label: t('settings.privacy.usernameSearch'), sublabel: t('settings.privacy.usernameSearchSub'), sectionLabel: t('settings.menu.privacy') }]
        : []),
      { id: 'photos', section: 'privacy', focus: 'photos', label: t('settings.privacy.extraPhotos'), sublabel: t('settings.privacy.extraPhotosSub'), sectionLabel: t('settings.menu.privacy') },
      { id: 'push', section: 'notifications', focus: 'push', label: t('settings.notifications.browserPush'), sectionLabel: t('settings.menu.notifications') },
      { id: 'notif-interests', section: 'notifications', focus: 'notifInterests', label: t('settings.notifications.interests'), sublabel: t('settings.notifications.interestsSub'), sectionLabel: t('settings.menu.notifications') },
      { id: 'notif-matches', section: 'notifications', focus: 'notifMatches', label: t('settings.notifications.matches'), sublabel: t('settings.notifications.matchesSub'), sectionLabel: t('settings.menu.notifications') },
      ...(isCandidate
        ? [
          { id: 'notif-messages', section: 'notifications', focus: 'notifMessages', label: t('settings.notifications.messages'), sublabel: t('settings.notifications.messagesSub'), sectionLabel: t('settings.menu.notifications') },
          { id: 'notif-views', section: 'notifications', focus: 'notifProfileViews', label: t('settings.notifications.profileViews'), sublabel: t('settings.notifications.profileViewsSub'), sectionLabel: t('settings.menu.notifications') },
        ]
        : []),
      { id: 'contact-support', section: 'support', focus: 'contact-support', label: t('settings.support.contactSupport'), sublabel: t('settings.support.contactSupportSub'), sectionLabel: t('settings.menu.support') },
      { id: 'report', section: 'report', label: t('settings.support.reportProblem'), sublabel: t('settings.support.reportProblemSub'), sectionLabel: t('settings.menu.support') },
      { id: 'privacy-policy', section: 'support', focus: 'privacy-policy', label: t('settings.support.privacyPolicy'), sublabel: t('settings.support.privacyPolicySub'), sectionLabel: t('settings.menu.support') },
      { id: 'terms', section: 'support', focus: 'terms', label: t('settings.support.consumerTerms'), sublabel: t('settings.support.consumerTermsSub'), sectionLabel: t('settings.menu.support') },
      { id: 'usage', section: 'support', focus: 'usage', label: t('settings.support.usagePolicy'), sublabel: t('settings.support.usagePolicySub'), sectionLabel: t('settings.menu.support') },
      { id: 'withdraw', section: 'support', focus: 'withdraw', label: t('settings.support.withdrawConsent'), sectionLabel: t('settings.menu.support') },
      { id: 'pause', section: 'manage', focus: 'pause', label: t('settings.manage.pauseAccount'), sublabel: t('settings.manage.pauseAccountSub'), sectionLabel: t('settings.menu.manage') },
      { id: 'export', section: 'manage', focus: 'export', label: t('settings.manage.downloadData'), sublabel: t('settings.manage.downloadDataSub'), sectionLabel: t('settings.menu.manage') },
      { id: 'delete', section: 'manage', focus: 'delete', label: t('settings.manage.deleteAccount'), sublabel: t('settings.manage.deleteAccountSub'), sectionLabel: t('settings.menu.manage') },
    ];
    return items;
  }, [account.email, account.phone, isCandidate, t, user?.hasPassword, usernameState.unavailable, usernameState.username]);

  const searchHits = useMemo(
    () => filterSettingsSearch(searchCatalog, searchQuery),
    [searchCatalog, searchQuery],
  );

  return (
    <div className="wani-app-shell wani-settings-screen flex overflow-hidden">
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>

      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        <header className={`sticky top-0 z-30 ${headerSurface} shrink-0 pt-[env(safe-area-inset-top)]`}>
          <div className="h-12 px-1 flex items-center gap-0.5">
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
            {!showMenu ? (
              <h1 className={`${textHeading} font-semibold text-[1.05rem] leading-none tracking-tight flex-1 truncate`}>
                {activeMeta?.title || t('settings.title')}
              </h1>
            ) : (
              <span className="flex-1" />
            )}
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

        <main className="flex-1 overflow-y-auto overscroll-y-none px-4 pt-2 sm:px-6">
          <div className="mx-auto w-full max-w-3xl space-y-5 pb-4">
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
                  key={showMenu ? (searching ? 'search' : 'menu') : sectionKey}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-5"
                >
                {showMenu && !searching ? (
                  <>
                    <SettingsLargeTitle>{t('settings.title')}</SettingsLargeTitle>
                    <SettingsGroup>
                      <SettingsProfileCard
                        initials={avatarInitials}
                        name={account.fullName || t('settings.yourProfile')}
                        subtitle={profileSubtitle}
                        onClick={() => openSection('account')}
                      />
                    </SettingsGroup>

                    <SettingsGroup>
                      <SettingsRow icon={User} tone="maroon" label={t('settings.menu.account')} onClick={() => openSection('account')} />
                      <SettingsRow icon={Shield} tone="blue" label={t('settings.menu.privacy')} onClick={() => openSection('privacy')} />
                      {isCandidate ? (
                        <SettingsRow icon={Users} tone="teal" label={t('settings.menu.family')} onClick={() => openSection('family')} />
                      ) : null}
                    </SettingsGroup>

                    <SettingsGroup>
                      <SettingsRow icon={Bell} tone="rose" label={t('settings.menu.notifications')} onClick={() => openSection('notifications')} />
                    </SettingsGroup>

                    <SettingsGroup>
                      <SettingsRow icon={IndianRupee} tone="gold" label={t('settings.menu.subscription')} onClick={() => openSection('why')} />
                    </SettingsGroup>

                    <SettingsGroup>
                      <SettingsRow icon={HelpCircle} tone="green" label={t('settings.menu.support')} onClick={() => openSection('support')} />
                      <SettingsRow icon={MessageCircleHeart} tone="rose" label={t('settings.menu.feedback')} onClick={() => openSection('feedback')} />
                      <SettingsRow icon={Info} tone="slate" label={t('settings.menu.about')} onClick={() => openSection('about')} />
                    </SettingsGroup>

                    <SettingsGroup>
                      <SettingsRow icon={AlertTriangle} tone="danger" danger label={t('settings.menu.manage')} onClick={() => openSection('manage')} />
                    </SettingsGroup>

                    <SettingsGroup>
                      <SettingsRow
                        icon={LogOut}
                        tone="danger"
                        danger
                        label={t('settings.logOut')}
                        onClick={() => setModal('logout')}
                      />
                    </SettingsGroup>
                  </>
                ) : null}

                {searching ? (
                  <>
                    <SettingsLargeTitle>{t('settings.title')}</SettingsLargeTitle>
                    {searchHits.length ? (
                      <SettingsGroup>
                        {searchHits.map((item) => (
                          <SettingsRow
                            key={item.id}
                            icon={sectionMeta[item.section]?.icon || User}
                            tone={item.section === 'manage' ? 'danger' : 'maroon'}
                            danger={item.section === 'manage' && item.id === 'delete'}
                            label={item.label}
                            sublabel={item.sectionLabel || item.sublabel}
                            onClick={() => {
                              setSearchQuery('');
                              navigate(settingsSearchHref(item), { replace: true, state: location.state });
                            }}
                          />
                        ))}
                      </SettingsGroup>
                    ) : (
                      <SettingsFootnote>{t('settings.search.empty')}</SettingsFootnote>
                    )}
                  </>
                ) : null}

                {!showMenu && sectionKey === 'account' ? (
                  <div className="space-y-5">
                    <SettingsGroup>
                      <div className="px-4 py-5 flex items-center gap-4">
                        <div
                          className="w-16 h-16 rounded-full flex-shrink-0 inline-flex items-center justify-center text-white text-xl font-bold"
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
                      <SettingsRow icon={User} tone="maroon" label={t('settings.viewProfile')} focusId="view-profile" onClick={() => navigate('/profile/me/view')} />
                      <SettingsRow icon={User} tone="gold" label={t('settings.editProfile')} focusId="edit-profile" onClick={() => navigate('/profile/me/edit')} />
                    </SettingsGroup>

                    <div>
                      <SettingsSectionLabel>{t('settings.contact')}</SettingsSectionLabel>
                      <SettingsGroup>
                        <ContactUpdateCard
                          variant="settings"
                          email={account.email || ''}
                          phone={account.phone || ''}
                          phoneCountryCode={account.phoneCountryCode || '91'}
                          emailVerified={Boolean(account.emailVerified)}
                          phoneVerified={Boolean(account.phoneVerified)}
                          onUpdated={handleContactUpdated}
                        />
                      </SettingsGroup>
                    </div>

                    <div>
                      <SettingsSectionLabel>{t('settings.securityProfile')}</SettingsSectionLabel>
                      <SettingsGroup>
                        {isCandidate && isSelfieVerificationEnabled() ? (
                          <SettingsRow
                            icon={Shield}
                            tone="green"
                            label={t('settings.account.trustedMember')}
                            sublabel={t('settings.account.trustedMemberSub')}
                            focusId="trusted"
                            onClick={() => navigate('/profile/verification')}
                          />
                        ) : null}
                        <SettingsRow
                          icon={KeyRound}
                          tone="amber"
                          label={user?.hasPassword ? t('settings.account.changePassword') : t('settings.account.setPassword')}
                          sublabel={user?.hasPassword
                            ? t('settings.account.changePasswordSub')
                            : t('settings.account.setPasswordSub')}
                          focusId="password"
                          onClick={() => setModal('password')}
                        />
                        {!usernameState.unavailable ? (
                          <SettingsRow
                            icon={AtSign}
                            tone="blue"
                            label={usernameState.username
                              ? t('settings.account.username')
                              : t('settings.account.setUsername')}
                            value={usernameState.username ? `@${usernameState.username}` : undefined}
                            sublabel={usernameState.username ? undefined : t('settings.account.setUsernameSub')}
                            focusId="username"
                            onClick={() => setModal('username')}
                          />
                        ) : null}
                      </SettingsGroup>
                    </div>

                    <div>
                      <SettingsSectionLabel>{t('settings.share')}</SettingsSectionLabel>
                      <SettingsGroup>
                        <SettingsRow
                          icon={Share2}
                          tone="teal"
                          label={t('settings.account.shareProfile')}
                          sublabel={t('settings.account.shareProfileSub')}
                          focusId="share"
                          onClick={handleShareProfile}
                          trailing={shareBusy ? <span className={`text-xs ${textMuted}`}>{t('settings.preparing')}</span> : null}
                          chevron={!shareBusy}
                        />
                      </SettingsGroup>
                    </div>
                  </div>
                ) : null}

                {!showMenu && sectionKey === 'privacy' ? (
                  <div className="space-y-5">
                    <div>
                      <SettingsSectionLabel>{t('settings.visibility')}</SettingsSectionLabel>
                      <SettingsGroup>
                        {[
                          {
                            key: 'showOnlineStatus',
                            icon: Eye,
                            tone: 'blue',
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
                              icon: Eye,
                              tone: 'teal',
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
                            icon: Check,
                            tone: 'green',
                            label: t('settings.privacy.readReceipts'),
                            sublabel: t('settings.privacy.readReceiptsSub'),
                          },
                          ...(isCandidate
                            ? [{
                              key: 'allowDirectFirstMessage',
                              icon: MessageSquare,
                              tone: 'maroon',
                              label: t('settings.privacy.allowFirstMessage'),
                              sublabel: t('settings.privacy.allowFirstMessageSub'),
                            }]
                            : []),
                          ...(!usernameState.unavailable
                            ? [{
                              key: 'usernameSearchable',
                              icon: AtSign,
                              tone: 'gold',
                              label: t('settings.privacy.usernameSearch'),
                              sublabel: usernameState.username
                                ? t('settings.privacy.usernameSearchSub')
                                : t('settings.privacy.usernameSearchSubUnset'),
                              disabled: !usernameState.username,
                              onToggle: handleToggleUsernameSearchable,
                            }]
                            : []),
                        ].map((item) => (
                          <SettingsRow
                            key={item.key}
                            icon={item.icon}
                            tone={item.tone}
                            label={item.label}
                            sublabel={item.sublabel}
                            focusId={item.key}
                            disabled={Boolean(item.disabled)}
                            toggle={(
                              <SettingsToggle
                                enabled={item.key === 'usernameSearchable'
                                  ? Boolean(usernameState.usernameSearchable)
                                  : Boolean(preferences[item.key])}
                                disabled={Boolean(item.disabled)}
                                label={item.label}
                                onToggle={item.onToggle || (() => patchPreferences({ [item.key]: !preferences[item.key] }))}
                              />
                            )}
                          />
                        ))}
                      </SettingsGroup>
                    </div>

                    <div>
                      <SettingsSectionLabel>{t('settings.photos')}</SettingsSectionLabel>
                      <SettingsGroup>
                        <div className="px-4 pt-3 pb-1" data-settings-focus="photos">
                          <p className={`text-sm font-medium ${textHeading}`}>{t('settings.privacy.extraPhotos')}</p>
                          <p className={`text-xs ${textMuted} mt-0.5 mb-2 leading-snug`}>
                            {t('settings.privacy.extraPhotosSub')}
                          </p>
                        </div>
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
                              className={`wani-settings-choice ${active ? 'is-active' : ''}`}
                            >
                              <span className={`wani-settings-radio ${active ? 'is-active' : ''}`} />
                              <span className="min-w-0 flex-1">
                                <span className={`block text-sm font-medium ${textHeading}`}>{option.label}</span>
                                <span className={`block text-xs ${textMuted} mt-0.5`}>{option.sublabel}</span>
                              </span>
                            </button>
                          );
                        })}
                      </SettingsGroup>
                    </div>
                  </div>
                ) : null}

                {!showMenu && sectionKey === 'family' && isCandidate ? (
                  <FamilyAccessSection showToast={showToast} />
                ) : null}

                {!showMenu && sectionKey === 'notifications' ? (
                  <div className="space-y-5">
                    <div>
                      <SettingsSectionLabel>{t('settings.pushDelivery')}</SettingsSectionLabel>
                      <SettingsGroup>
                        <SettingsRow
                          icon={Bell}
                          tone="rose"
                          label={t('settings.notifications.browserPush')}
                          sublabel={pushStatusLabel(pushState.status || (pushState.subscribed ? 'subscribed' : 'default'), t)}
                          focusId="push"
                          trailing={
                            pushState.supported && pushState.status !== 'server_disabled' ? (
                              <button
                                type="button"
                                onClick={pushState.subscribed ? handleDisablePush : handleEnablePush}
                                disabled={pushBusy || pushState.status === 'denied'}
                                className={`min-h-[36px] rounded-full px-3 text-sm font-semibold flex-shrink-0 disabled:opacity-50 ${
                                  pushState.subscribed
                                    ? 'text-[#EF4444]'
                                    : 'text-[#6B1428] dark:text-[#E8D5A3]'
                                }`}
                              >
                                {pushBusy ? t('settings.pleaseWait') : pushState.subscribed ? t('settings.disable') : t('settings.enable')}
                              </button>
                            ) : null
                          }
                        />
                      </SettingsGroup>
                    </div>

                    <div>
                      <SettingsSectionLabel>{t('settings.whatToNotify')}</SettingsSectionLabel>
                      <SettingsGroup>
                        {[
                          {
                            key: 'notifInterests',
                            icon: MessageCircleHeart,
                            tone: 'rose',
                            label: t('settings.notifications.interests'),
                            sublabel: isCreator
                              ? t('settings.notifications.interestsSubCreator')
                              : t('settings.notifications.interestsSub'),
                          },
                          {
                            key: 'notifMatches',
                            icon: Check,
                            tone: 'green',
                            label: t('settings.notifications.matches'),
                            sublabel: isCreator
                              ? t('settings.notifications.matchesSubCreator')
                              : t('settings.notifications.matchesSub'),
                          },
                          ...(isCandidate
                            ? [
                              {
                                key: 'notifMessages',
                                icon: MessageSquare,
                                tone: 'blue',
                                label: t('settings.notifications.messages'),
                                sublabel: t('settings.notifications.messagesSub'),
                              },
                              {
                                key: 'notifProfileViews',
                                icon: Eye,
                                tone: 'teal',
                                label: t('settings.notifications.profileViews'),
                                sublabel: preferences.showWhoViewedProfile
                                  ? t('settings.notifications.profileViewsSub')
                                  : t('settings.notifications.profileViewsLocked'),
                                disabled: !preferences.showWhoViewedProfile,
                              },
                            ]
                            : []),
                        ].map((item) => (
                          <SettingsRow
                            key={item.key}
                            icon={item.icon}
                            tone={item.tone}
                            label={item.label}
                            sublabel={item.sublabel}
                            focusId={item.key}
                            disabled={Boolean(item.disabled)}
                            toggle={(
                              <SettingsToggle
                                enabled={Boolean(preferences[item.key])}
                                disabled={Boolean(item.disabled)}
                                label={item.label}
                                onToggle={() => void toggleNotificationPreference(item.key)}
                              />
                            )}
                          />
                        ))}
                      </SettingsGroup>
                    </div>
                  </div>
                ) : null}

                {!showMenu && sectionKey === 'why' ? (
                  <WhyWaniConnectSection />
                ) : null}

                {!showMenu && sectionKey === 'support' ? (
                  <div className="space-y-5">
                    <div>
                      <SettingsSectionLabel>{t('settings.contact')}</SettingsSectionLabel>
                      <SettingsGroup>
                        <SettingsRow
                          icon={Mail}
                          tone="blue"
                          label={t('settings.support.contactSupport')}
                          sublabel={t('settings.support.contactSupportSub')}
                          focusId="contact-support"
                          onClick={() => window.open('mailto:support@waniconnect.com', '_self')}
                        />
                        <SettingsRow
                          icon={MessageSquare}
                          tone="amber"
                          label={t('settings.support.reportProblem')}
                          sublabel={t('settings.support.reportProblemSub')}
                          onClick={() => navigate('/settings?section=report', { replace: true, state: location.state })}
                        />
                      </SettingsGroup>
                    </div>

                    <div>
                      <SettingsSectionLabel>{t('settings.legal')}</SettingsSectionLabel>
                      <SettingsGroup>
                        <SettingsRow
                          icon={Shield}
                          tone="maroon"
                          label={t('settings.support.privacyPolicy')}
                          sublabel={t('settings.support.privacyPolicySub')}
                          focusId="privacy-policy"
                          onClick={() => openLegalInBrowser('privacy')}
                        />
                        <SettingsRow
                          icon={FileText}
                          tone="slate"
                          label={t('settings.support.consumerTerms')}
                          sublabel={t('settings.support.consumerTermsSub')}
                          focusId="terms"
                          onClick={() => openLegalInBrowser('terms')}
                        />
                        <SettingsRow
                          icon={HelpCircle}
                          tone="green"
                          label={t('settings.support.usagePolicy')}
                          sublabel={t('settings.support.usagePolicySub')}
                          focusId="usage"
                          onClick={() => openLegalInBrowser('usage')}
                        />
                        <SettingsRow
                          icon={Shield}
                          tone="danger"
                          danger
                          label={t('settings.support.withdrawConsent')}
                          sublabel={
                            settingsData?.consent?.active
                              ? t('settings.support.withdrawActive')
                              : t('settings.support.withdrawInactive')
                          }
                          focusId="withdraw"
                          onClick={() => void handleWithdrawConsent()}
                        />
                      </SettingsGroup>
                    </div>
                  </div>
                ) : null}

                {!showMenu && sectionKey === 'report' ? (
                  <ReportProblemSection />
                ) : null}

                {!showMenu && sectionKey === 'manage' ? (
                  <div className="space-y-5">
                    <div>
                      <SettingsSectionLabel>{t('settings.availability')}</SettingsSectionLabel>
                      <SettingsGroup>
                        {preferences.accountPaused ? (
                          <SettingsRow
                            icon={PauseCircle}
                            tone="amber"
                            label={t('settings.manage.profileHidden')}
                            sublabel={
                              pausedUntilLabel
                                ? t('settings.manage.hiddenUntil', { date: pausedUntilLabel })
                                : t('settings.manage.hiddenUntilResume')
                            }
                            focusId="pause"
                            trailing={(
                              <button
                                type="button"
                                onClick={() => void handleResumeAccount()}
                                className="text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] min-h-[44px] px-2"
                              >
                                {t('settings.unhide')}
                              </button>
                            )}
                          />
                        ) : (
                          <SettingsRow
                            icon={PauseCircle}
                            tone="amber"
                            label={t('settings.manage.pauseAccount')}
                            sublabel={t('settings.manage.pauseAccountSub')}
                            focusId="pause"
                            onClick={() => { setPausing(false); setModal('pause'); }}
                          />
                        )}
                      </SettingsGroup>
                    </div>

                    <div>
                      <SettingsSectionLabel>{t('settings.manage.yourData')}</SettingsSectionLabel>
                      <SettingsGroup>
                        <SettingsRow
                          icon={Download}
                          tone="blue"
                          label={t('settings.manage.downloadData')}
                          sublabel={t('settings.manage.downloadDataSub')}
                          focusId="export"
                          onClick={() => void handleExportMyData()}
                        />
                      </SettingsGroup>
                    </div>

                    <div>
                      <SettingsSectionLabel>{t('settings.dangerZone')}</SettingsSectionLabel>
                      <SettingsGroup>
                        <div className="px-4 py-3">
                          <p className={`text-xs ${textMuted} leading-relaxed`}>
                            {t('settings.manage.deleteWarning')}
                          </p>
                        </div>
                        <SettingsRow
                          icon={Trash2}
                          tone="danger"
                          danger
                          label={t('settings.manage.deleteAccount')}
                          sublabel={t('settings.manage.deleteAccountSub')}
                          focusId="delete"
                          onClick={() => { setDeleting(false); setModal('delete'); }}
                        />
                      </SettingsGroup>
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

        {showMenu ? (
          <SettingsSearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder={t('settings.search.placeholder')}
            clearLabel={t('settings.search.clear')}
            micLabel={t('settings.search.mic')}
            onMic={handleMicSearch}
            micSupported={micSupported}
            listening={listening}
          />
        ) : null}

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
            hasPassword={Boolean(user?.hasPassword ?? settingsData?.metadata?.hasPassword)}
            userName={(account.fullName || user?.fullName || t('home.greeting.fallbackName')).split(' ')[0]}
            onConfirm={(payload) => void handleDeleteAccount(payload)}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
