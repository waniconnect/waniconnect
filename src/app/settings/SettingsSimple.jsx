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
import {
  cancelCreatorInvite,
  getFamilyAccess,
  inviteCreator,
  removeCreator,
} from '../../services/inviteService';
import { PhoneInput, isValidNationalPhone } from '../components/PhoneInput';
import toast from 'react-hot-toast';
import { DeleteAccountFlow, PauseAccountFlow } from './AccountLifecycleFlows';

const FAMILY_CREATOR_RELATION_OPTIONS = ['Father', 'Mother', 'Brother', 'Sister', 'Other'];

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
          {saving ? 'Updating...' : (hasPassword ? 'Update Password' : 'Set Password')}
        </button>
      </div>
    </ModalShell>
  );
}

function maskInviteEmail(email) {
  const value = String(email || '').trim();
  if (!value.includes('@')) return value || '—';
  const [local, domain] = value.split('@');
  if (!domain) return value;
  if (local.length <= 2) return `${local.slice(0, 1)}•••@${domain}`;
  return `${local.slice(0, 1)}••••${local.slice(-1)}@${domain}`;
}

function maskInvitePhone(phone, countryCode = '91') {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '—';
  const cc = String(countryCode || '91').replace(/\D/g, '') || '91';
  if (digits.length <= 4) return `+${cc} ${digits}`;
  return `+${cc} ${digits[0]}${'*'.repeat(Math.max(1, digits.length - 5))}${digits.slice(-4)}`;
}

function FamilyAccessSection({ showToast }) {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState(null);
  const [relation, setRelation] = useState('');
  const [relationOther, setRelationOther] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitePhone, setInvitePhone] = useState('');
  const [phoneCountryCode, setPhoneCountryCode] = useState('91');
  const [confirmRemove, setConfirmRemove] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getFamilyAccess();
      setData(result);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not load family access.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleInvite = async () => {
    if (!relation) {
      toast.error('Choose how they are related to you.');
      return;
    }
    if (relation === 'Other' && !String(relationOther || '').trim()) {
      toast.error('Please specify the relation.');
      return;
    }
    if (!inviteEmail.trim() || !inviteEmail.includes('@')) {
      toast.error('Enter a valid email.');
      return;
    }
    if (!isValidNationalPhone(invitePhone, phoneCountryCode)) {
      toast.error('Enter a valid WhatsApp number.');
      return;
    }
    setBusy(true);
    try {
      await inviteCreator({
        relation,
        relationOther: relation === 'Other' ? relationOther.trim() : undefined,
        inviteEmail: inviteEmail.trim(),
        invitePhone: invitePhone.replace(/\D/g, ''),
        phoneCountryCode,
      });
      showToast?.('Invite sent');
      toast.success('Family invite sent.');
      setRelation('');
      setRelationOther('');
      setInviteEmail('');
      setInvitePhone('');
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not send invite.');
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    setBusy(true);
    try {
      await cancelCreatorInvite();
      showToast?.('Invite cancelled');
      toast.success('Invite cancelled.');
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not cancel invite.');
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    if (!data?.pendingInvite) return;
    setBusy(true);
    try {
      const rel = data.pendingInvite.creatorRelation || 'Other';
      const isKnown = FAMILY_CREATOR_RELATION_OPTIONS.includes(rel);
      await inviteCreator({
        relation: isKnown ? rel : 'Other',
        relationOther: isKnown ? undefined : rel,
        inviteEmail: data.pendingInvite.inviteEmail,
        invitePhone: data.pendingInvite.invitePhone,
        phoneCountryCode: data.pendingInvite.invitePhoneCountryCode || '91',
      });
      showToast?.('Invite resent');
      toast.success('Invite resent.');
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not resend invite.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    setBusy(true);
    try {
      await removeCreator();
      setConfirmRemove(false);
      showToast?.('Family manager removed');
      toast.success('Family manager removed.');
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not remove family manager.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className={`${surfaceCard} rounded-[24px] px-5 py-6 text-sm ${textBody}`}>
        Loading family access…
      </div>
    );
  }

  if (data?.creator) {
    return (
      <div className="space-y-5">
        <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
          <div className="px-5 py-5 space-y-3">
            <p className={`text-sm font-semibold ${textHeading}`}>Linked family manager</p>
            <p className={`text-sm ${textBody}`}>
              {data.creator.fullName || 'Family manager'}
              {data.creator.relation ? ` · ${data.creator.relation}` : ''}
            </p>
            {data.creator.email ? (
              <p className={`text-xs ${textMuted}`}>{data.creator.email}</p>
            ) : null}
            <p className={`text-xs ${textMuted} leading-relaxed`}>
              They can help manage your profile. You keep primary access and can remove their login anytime.
            </p>
          </div>
          <div className={`px-5 py-4 border-t ${shellBorder}`}>
            {!confirmRemove ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmRemove(true)}
                className="w-full min-h-12 rounded-2xl text-sm font-semibold text-[#B91C1C] border border-[#FECACA] bg-[#FEF2F2] disabled:opacity-50"
              >
                Remove family manager
              </button>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-[#991B1B] leading-relaxed">
                  This permanently deletes their account. They will not be able to log in. You can invite someone new afterward.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmRemove(false)}
                    className={`min-h-11 rounded-2xl border ${shellBorder} text-sm font-medium ${textBody}`}
                  >
                    Keep
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleRemove}
                    className="min-h-11 rounded-2xl text-sm font-semibold text-white bg-[#EF4444] disabled:opacity-50"
                  >
                    {busy ? 'Removing…' : 'Delete login'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (data?.pendingInvite) {
    return (
      <div className="space-y-5">
        <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
          <div className="px-5 py-5 space-y-2">
            <p className={`text-sm font-semibold ${textHeading}`}>Invite pending</p>
            <p className={`text-sm ${textBody}`}>
              {data.pendingInvite.creatorRelation || 'Family'}
            </p>
            <p className={`text-xs ${textMuted}`}>
              Email · {maskInviteEmail(data.pendingInvite.inviteEmail)}
            </p>
            <p className={`text-xs ${textMuted}`}>
              WhatsApp · {maskInvitePhone(
                data.pendingInvite.invitePhone,
                data.pendingInvite.invitePhoneCountryCode,
              )}
            </p>
          </div>
          <div className={`px-5 py-4 border-t ${shellBorder} grid grid-cols-2 gap-3`}>
            <button
              type="button"
              disabled={busy}
              onClick={handleResend}
              className={`min-h-11 rounded-2xl border ${shellBorder} text-sm font-semibold ${textBrand} disabled:opacity-50`}
            >
              {busy ? 'Sending…' : 'Resend'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleCancel}
              className="min-h-11 rounded-2xl text-sm font-semibold text-[#B91C1C] border border-[#FECACA] bg-[#FEF2F2] disabled:opacity-50"
            >
              Cancel invite
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!data?.canInvite) {
    return (
      <div className={`${surfaceCard} rounded-[24px] px-5 py-6 text-sm ${textBody}`}>
        Family invite is available when you are the sole owner of this profile.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
        <div className="px-5 py-5 space-y-4">
          <div>
            <p className={`text-sm font-semibold ${textHeading}`}>Invite family manager</p>
            <p className={`text-xs ${textMuted} mt-1 leading-relaxed`}>
              Invite one person (mother, father, sibling, or someone you know) to help manage your profile.
            </p>
          </div>

          <div>
            <p className={`text-xs font-medium ${textMuted} mb-2`}>They are my</p>
            <div className="flex flex-wrap gap-2">
              {FAMILY_CREATOR_RELATION_OPTIONS.map((option) => {
                const selected = relation === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setRelation(option)}
                    className={`min-h-9 px-3 rounded-full text-xs font-semibold border transition-colors ${
                      selected
                        ? 'border-[#6B1428] bg-[#6B1428] text-white dark:border-[#E8D5A3] dark:bg-[#E8D5A3] dark:text-[#1A1A1A]'
                        : `${shellBorder} ${textBody} ${hoverRow}`
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
            {relation === 'Other' ? (
              <input
                value={relationOther}
                onChange={(e) => setRelationOther(e.target.value)}
                placeholder="Specify relation"
                className={`mt-3 w-full rounded-2xl border ${shellBorder} bg-transparent px-3 py-3 text-sm ${textHeading} ${focusRing}`}
              />
            ) : null}
          </div>

          <div>
            <label className={`block text-xs font-medium ${textMuted} mb-1.5`}>Email</label>
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="family@email.com"
              className={`w-full rounded-2xl border ${shellBorder} bg-transparent px-3 py-3 text-sm ${textHeading} ${focusRing}`}
            />
          </div>

          <div>
            <label className={`block text-xs font-medium ${textMuted} mb-1.5`}>WhatsApp</label>
            <PhoneInput
              nationalNumber={invitePhone}
              onNationalNumberChange={setInvitePhone}
              countryCode={phoneCountryCode}
              onCountryCodeChange={setPhoneCountryCode}
            />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleInvite}
            className="w-full min-h-12 rounded-2xl text-sm font-semibold text-white disabled:opacity-50"
            style={{ background: PRIMARY_BTN_GRADIENT }}
          >
            {busy ? 'Sending…' : 'Send invite'}
          </button>
        </div>
      </div>
    </div>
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
    support: { title: 'Help & Support', icon: HelpCircle },
    manage: { title: 'Manage Account', icon: AlertTriangle },
  }), []);

  const isCandidate = String(user?.role || '').toUpperCase() === 'CANDIDATE';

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
        <header className={`sticky top-0 z-30 ${headerSurface} border-b ${shellBorder} shrink-0 pt-[env(safe-area-inset-top)]`}>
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
                navigate('/settings', { replace: true, state: location.state });
              }}
              className="shrink-0 inline-flex items-center justify-center min-h-[44px] min-w-[44px] text-foreground active:opacity-70"
              aria-label={showMenu ? 'Back to profile' : 'Back to settings'}
            >
              <ChevronLeft className="w-7 h-7" strokeWidth={2.25} />
            </button>
            <h1 className={`${textHeading} font-bold text-[1.35rem] leading-none tracking-tight`}>
              {showMenu ? 'Settings' : activeMeta?.title || 'Settings'}
            </h1>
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
                        ...(isCandidate
                          ? [{
                            key: 'family',
                            label: 'Family access',
                            sublabel: 'Invite a parent or relative to help manage',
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
                            onClick={() => setModal('pause')}
                          />
                        )}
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
                            sublabel="Tell us why, then confirm with a safety timer"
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
            hasPassword={Boolean(user?.hasPassword)}
          />
        ) : null}
      </AnimatePresence>

      {modal === 'pause' ? (
        <PauseAccountFlow
          onClose={() => setModal(null)}
          submitting={false}
          onConfirm={(days) => void handlePauseAccount(days)}
        />
      ) : null}

      {modal === 'delete' ? (
        <DeleteAccountFlow
          onClose={() => setModal(null)}
          submitting={deleting}
          userName={(account.fullName || user?.fullName || 'there').split(' ')[0]}
          onConfirm={(payload) => void handleDeleteAccount(payload)}
        />
      ) : null}
    </div>
  );
}
