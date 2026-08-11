import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import {
  Heart,
  Settings,
  CreditCard,
  LogOut,
  User,
  Bell,
  Shield,
  HelpCircle,
  ChevronRight,
  X,
  AlertTriangle, 
  Check,
  Eye,
  EyeOff,
  UserX,
  Flag,
  MessageSquare,
  Key,
  Sparkles,
  Crown,
  PauseCircle,
  Smartphone,
} from 'lucide-react';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils, HeaderUserAvatar, formatUserRoleLabel } from '../common/navbar';
import { useAuthContext } from '../../context/AuthContext';
import { usePresence } from '../../context/PresenceContext';
import {
  changeSettingsPassword,
  deleteMyAccount,
  getHiddenUsers,
  getMySettings,
  getReportedUsers,
  setSettingsPaused,
  updateSettingsAccount,
  updateSettingsPreferences,
} from '../../services/settingsService';
import {
  listAuthSessions,
  revokeAuthSession,
  revokeOtherAuthSessions,
} from '../../services/authService';
import { setProfileInteraction } from '../../services/interactionsService';
import {
  getPendingAdoptRequests,
  respondToAdopt,
  getPendingIntros,
  respondToIntro,
} from '../../services/communityService';
import {
  getPushSubscriptionState,
  isPushSupported,
  subscribeToPush,
  unsubscribeFromPush,
} from '../../services/pushNotificationsService';
import { getBlockedProfiles, toggleBlock } from '../../services/blocksService';
import { ContactUpdateCard } from '../editProfile/ContactUpdateCard';
import { ReportProblemSection } from './ReportProblemSection';
import { openLegalInBrowser } from './legalShared';

const BRAND_MAROON = '#6B1428';
const BRAND_MAROON_LIGHT = '#8B2540';
const BRAND_GOLD = '#C4A052';
const PRIMARY_BTN_GRADIENT = `linear-gradient(135deg, ${BRAND_MAROON}, ${BRAND_MAROON_LIGHT})`;
const PREMIUM_GRADIENT = `linear-gradient(135deg, #3D0F1A 0%, ${BRAND_MAROON} 45%, #B8860B 100%)`;

const shellBorder = 'border-[#E5E7EB] dark:border-border';
const surfaceCard = `bg-card border ${shellBorder}`;
const textHeading = 'text-[#4A0D1C] dark:text-foreground';
const textBody = 'text-[#7A5C20] dark:text-muted-foreground';
const textMuted = 'text-muted-foreground';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const innerWell = 'bg-[#F8F9FB] dark:bg-muted';
const softWell = 'bg-[#FDF8F3] dark:bg-muted';
const hoverRow = 'hover:bg-[#FDF8F3] dark:hover:bg-muted';
const divideSubtle = 'divide-[#E5E7EB] dark:divide-border';
const brandTint = 'bg-[#6B142812] dark:bg-[#E8D5A325]';
const focusRing =
  'focus:outline-none focus:ring-2 focus:ring-[#6B1428]/25 dark:focus:ring-[#E8D5A3]/30 focus:border-[#6B1428] dark:focus:border-[#E8D5A3]';

function Toggle({ enabled, onToggle, disabled }) {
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

function SettingsCard({ title, icon: Icon, children, danger }) {
  return (
    <div className={`${surfaceCard} rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
      {title && (
        <div className={`px-5 sm:px-6 py-4 border-b ${shellBorder} flex items-center gap-3`}>
          {Icon && (
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                danger ? 'bg-[#EF444415]' : brandTint
              }`}
            >
              <Icon className={`w-4 h-4 ${danger ? 'text-[#EF4444]' : textBrand}`} />
            </div>
          )}
          <p className={`text-sm sm:text-[15px] font-semibold ${danger ? 'text-[#EF4444]' : textHeading}`}>
            {title}
          </p>
        </div>
      )}
      {children}
    </div>
  );
}

function Panel({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 dark:bg-black/60 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.18 }}
        className={`${surfaceCard} rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] w-full max-w-md overflow-hidden`}
      >
        <div className={`flex items-center justify-between px-5 sm:px-6 py-4 border-b ${shellBorder}`}>
          <h3 className={`text-base font-semibold ${textHeading}`}>{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className={`min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl ${textMuted} hover:text-[#4A0D1C] dark:hover:text-foreground ${hoverRow} transition-colors`}
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-5 sm:px-6 py-5">{children}</div>
      </motion.div>
    </div>
  );
}

function LogoutModal({ onConfirm, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 dark:bg-black/60 p-4">
      <motion.div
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
        <h3 className={`${textHeading} font-semibold text-lg mb-1`}>Log out of Wani Connect?</h3>
        <p className={`text-sm ${textMuted} mb-6 leading-relaxed`}>
          You&apos;ll be returned to the login screen. Your data and matches will be saved.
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
            Log Out
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function DeleteAccountModal({ onConfirm, onClose, deleting, hasPassword = true }) {
  const [typed, setTyped] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');

  const reauthReady = hasPassword
    ? currentPassword.trim().length >= 8
    : typed === 'DELETE';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 dark:bg-black/60 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.18 }}
        className={`${surfaceCard} rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm`}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="w-12 h-12 bg-[#FEF2F2] dark:bg-[#3a1f1f] rounded-xl flex items-center justify-center">
            <AlertTriangle className="w-5 h-5 text-[#EF4444]" />
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl ${textMuted} ${hoverRow} transition-colors`}
            disabled={deleting}
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <h3 className={`${textHeading} font-semibold text-lg mb-1`}>Delete Account?</h3>
        <p className={`text-sm ${textMuted} mb-4 leading-relaxed`}>
          Your profile will be hidden and personal data scrubbed. Limited security records may be kept up to 60 days.
        </p>
        {hasPassword ? (
          <>
            <p className={`text-xs ${textMuted} mb-2`}>Enter your current password to confirm</p>
            <input
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className={`w-full border ${shellBorder} rounded-xl px-3 py-3 text-sm mb-4 ${textHeading} bg-transparent ${focusRing}`}
              disabled={deleting}
            />
          </>
        ) : (
          <>
            <p className={`text-xs ${textMuted} mb-2`}>
              Type <strong className={textHeading}>DELETE</strong> to confirm
            </p>
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder="Type DELETE"
              className={`w-full border ${shellBorder} rounded-xl px-3 py-3 text-sm mb-4 ${textHeading} bg-transparent ${focusRing}`}
              disabled={deleting}
            />
          </>
        )}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className={`flex-1 min-h-[44px] py-2.5 border ${shellBorder} rounded-xl text-sm font-medium ${textBody} ${hoverRow} transition-colors`}
            disabled={deleting}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(hasPassword
              ? { currentPassword }
              : { confirmText: 'DELETE' })}
            disabled={!reauthReady || deleting}
            className={`flex-1 min-h-[44px] py-2.5 rounded-xl text-sm font-medium transition-colors ${
              reauthReady && !deleting
                ? 'bg-[#EF4444] text-white hover:bg-[#DC2626]'
                : `${innerWell} ${textMuted} cursor-not-allowed`
            }`}
          >
            {deleting ? 'Deleting...' : 'Delete Account'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function MarriedAchievementPanel({ onClose, onSubmit, saving }) {
  const [form, setForm] = useState({
    partnerName: '',
    weddingDate: '',
    city: '',
    contactedOnWani: true,
    shareStoryConsent: false,
  });
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!form.partnerName.trim()) {
      setError('Please enter your partner name.');
      return;
    }
    if (!form.weddingDate) {
      setError('Please add your wedding date.');
      return;
    }
    if (!form.city.trim()) {
      setError('Please enter your wedding city.');
      return;
    }
    if (!form.shareStoryConsent) {
      setError('Please provide consent so we can use this achievement story.');
      return;
    }

    setError('');
    await onSubmit({
      partnerName: form.partnerName.trim(),
      weddingDate: form.weddingDate,
      city: form.city.trim(),
      contactedOnWani: form.contactedOnWani,
      shareStoryConsent: form.shareStoryConsent,
    });
  };

  const fieldClass = `w-full border ${shellBorder} rounded-xl px-3 py-3 text-sm ${textHeading} bg-transparent ${focusRing}`;

  return (
    <Panel title="Share Marriage Update" onClose={onClose}>
      <div className="space-y-4">
        <p className={`text-sm ${textMuted} leading-relaxed`}>
          Congratulations. Share your details so we can showcase this as a Wani Connect achievement later.
        </p>

        <div>
          <label className={`block text-sm font-medium ${textBody} mb-1.5`}>Partner Name</label>
          <input
            value={form.partnerName}
            onChange={(e) => setForm((prev) => ({ ...prev, partnerName: e.target.value }))}
            placeholder="Enter full name"
            className={fieldClass}
          />
        </div>

        <div>
          <label className={`block text-sm font-medium ${textBody} mb-1.5`}>Wedding Date</label>
          <input
            type="date"
            value={form.weddingDate}
            onChange={(e) => setForm((prev) => ({ ...prev, weddingDate: e.target.value }))}
            className={fieldClass}
          />
        </div>

        <div>
          <label className={`block text-sm font-medium ${textBody} mb-1.5`}>Wedding City</label>
          <input
            value={form.city}
            onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
            placeholder="City, State"
            className={fieldClass}
          />
        </div>

        <label className={`flex items-start gap-3 text-sm ${textHeading} cursor-pointer`}>
          <input
            type="checkbox"
            checked={form.contactedOnWani}
            onChange={(e) => setForm((prev) => ({ ...prev, contactedOnWani: e.target.checked }))}
            className="mt-1 w-4 h-4 accent-[#6B1428]"
          />
          We connected through Wani Connect.
        </label>

        <label className={`flex items-start gap-3 text-sm ${textHeading} cursor-pointer`}>
          <input
            type="checkbox"
            checked={form.shareStoryConsent}
            onChange={(e) => setForm((prev) => ({ ...prev, shareStoryConsent: e.target.checked }))}
            className="mt-1 w-4 h-4 accent-[#6B1428]"
          />
          I consent to sharing this success story (without sensitive details).
        </label>

        {error && <p className="text-sm text-[#EF4444]">{error}</p>}

        <button
          type="button"
          onClick={handleSubmit}
          disabled={saving}
          className="w-full min-h-[44px] py-2.5 text-white text-sm font-semibold rounded-xl hover:opacity-95 transition-opacity disabled:opacity-60"
          style={{ background: PRIMARY_BTN_GRADIENT }}
        >
          {saving ? 'Submitting...' : 'Submit Update'}
        </button>
      </div>
    </Panel>
  );
}

function ChangePasswordPanel({ onClose, onSave, saving, hasPassword = true }) {
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [show, setShow] = useState({ current: false, next: false, confirm: false });
  const [error, setError] = useState('');

  const handleSave = async () => {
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
    ...(hasPassword ? ['current'] : []),
    'next',
    'confirm',
  ];

  return (
    <Panel title={hasPassword ? 'Change Password' : 'Set Password'} onClose={onClose}>
      <div className="space-y-4">
        {!hasPassword ? (
          <p className={`text-sm ${textMuted} leading-relaxed`}>
            You signed up with WhatsApp. Set a password to also sign in with phone + password later.
          </p>
        ) : null}
        {fields.map((field) => (
          <div key={field}>
            <label className={`block text-sm font-medium ${textBody} mb-1.5`}>
              {field === 'next'
                ? (hasPassword ? 'New Password' : 'Password')
                : field === 'confirm'
                  ? 'Confirm Password'
                  : 'Current Password'}
            </label>
            <div className="relative">
              <input
                type={show[field] ? 'text' : 'password'}
                value={form[field]}
                onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                className={`w-full border ${shellBorder} rounded-xl px-3 py-3 text-sm pr-11 ${textHeading} bg-transparent ${focusRing}`}
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShow({ ...show, [field]: !show[field] })}
                className={`absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg ${textMuted} hover:text-[#7A5C20] dark:hover:text-muted-foreground`}
                aria-label={show[field] ? 'Hide password' : 'Show password'}
              >
                {show[field] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        ))}
        {error && <p className="text-sm text-[#EF4444]">{error}</p>}
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="w-full min-h-[44px] py-2.5 text-white text-sm font-semibold rounded-xl hover:opacity-95 transition-opacity disabled:opacity-60"
          style={{ background: PRIMARY_BTN_GRADIENT }}
        >
          {saving ? 'Updating...' : (hasPassword ? 'Update Password' : 'Set Password')}
        </button>
      </div>
    </Panel>
  );
}

function EditProfilePanel({ initialValues, onClose, onSave, saving, onContactUpdated }) {
  const [form, setForm] = useState({
    fullName: initialValues.fullName || '',
    about: initialValues.about || '',
  });

  useEffect(() => {
    setForm({
      fullName: initialValues.fullName || '',
      about: initialValues.about || '',
    });
  }, [initialValues]);

  return (
    <Panel title="Edit Profile" onClose={onClose}>
      <div className="space-y-4">
        <div>
          <label className={`block text-sm font-medium ${textBody} mb-1.5`}>Full Name</label>
          <div className="relative">
            <User className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${textMuted}`} />
            <input
              type="text"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className={`w-full border ${shellBorder} rounded-xl pl-9 pr-3 py-3 text-sm ${textHeading} bg-transparent ${focusRing}`}
            />
          </div>
        </div>
        <div>
          <label className={`block text-sm font-medium ${textBody} mb-1.5`}>About Me</label>
          <textarea
            value={form.about}
            onChange={(e) => setForm({ ...form, about: e.target.value })}
            maxLength={600}
            rows={3}
            className={`w-full border ${shellBorder} rounded-xl px-3 py-3 text-sm resize-none ${textHeading} bg-transparent ${focusRing}`}
          />
        </div>
        <ContactUpdateCard
          compact
          email={initialValues.email || ''}
          phone={initialValues.phone || ''}
          phoneCountryCode={initialValues.phoneCountryCode || '91'}
          emailVerified={Boolean(initialValues.emailVerified)}
          phoneVerified={Boolean(initialValues.phoneVerified)}
          onUpdated={onContactUpdated}
        />
        <button
          type="button"
          onClick={() => onSave(form)}
          disabled={saving}
          className="w-full min-h-[44px] py-2.5 text-white text-sm font-semibold rounded-xl hover:opacity-95 transition-opacity disabled:opacity-60"
          style={{ background: PRIMARY_BTN_GRADIENT }}
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </Panel>
  );
}

function UserListRow({ item, accent, action }) {
  const initials = (item.fullName || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className={`flex items-center gap-3 border ${shellBorder} rounded-xl px-3 py-3`}>
      {item.photoUrl ? (
        <img src={item.photoUrl} alt={item.fullName} className="w-11 h-11 rounded-full object-cover" />
      ) : (
        <div
          className="w-11 h-11 rounded-full flex items-center justify-center text-white text-xs font-semibold"
          style={{ background: accent }}
        >
          {initials}
        </div>
      )}

      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium ${textHeading} truncate`}>{item.fullName}</p>
        <p className={`text-xs ${textMuted} truncate`}>{item.location || 'Location not available'}</p>
        {item.reason ? <p className={`text-xs ${textBody} truncate mt-0.5`}>{item.reason}</p> : null}
      </div>

      {action}
    </div>
  );
}

function BlockedUsersPanel({ items, loading, onClose, onUnblock }) {
  return (
    <Panel title="Manage Blocked List" onClose={onClose}>
      {loading ? (
        <p className={`text-sm ${textMuted}`}>Loading blocked users...</p>
      ) : items.length === 0 ? (
        <p className={`text-sm ${textMuted}`}>No blocked users yet.</p>
      ) : (
        <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
          {items.map((item) => (
            <UserListRow
              key={item.profileId}
              item={item}
              accent={PRIMARY_BTN_GRADIENT}
              action={
                <button
                  type="button"
                  onClick={() => onUnblock(item.profileId, item.fullName)}
                  className="min-h-[36px] px-3 py-1.5 border border-[#EF4444] text-[#EF4444] text-xs font-medium rounded-lg hover:bg-[#FEF2F2] dark:hover:bg-[#3a1f1f] transition-colors"
                >
                  Unblock
                </button>
              }
            />
          ))}
        </div>
      )}
    </Panel>
  );
}

function ReportedUsersPanel({ items, loading, onClose }) {
  return (
    <Panel title="Reported Users" onClose={onClose}>
      {loading ? (
        <p className={`text-sm ${textMuted}`}>Loading reported users...</p>
      ) : items.length === 0 ? (
        <p className={`text-sm ${textMuted}`}>No reported users yet.</p>
      ) : (
        <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
          {items.map((item) => (
            <UserListRow
              key={`${item.profileId}-${item.reportedAt}`}
              item={item}
              accent="linear-gradient(135deg, #B8860B, #C4A052)"
              action={
                <span
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium ${
                    item.isResolved
                      ? 'bg-[#ECFDF3] dark:bg-[#163227] text-[#166534] dark:text-[#86EFAC]'
                      : 'bg-[#FEF3C7] dark:bg-[#3f2e15] text-[#92400E] dark:text-[#FCD34D]'
                  }`}
                >
                  {item.isResolved ? 'Resolved' : 'Open'}
                </span>
              }
            />
          ))}
        </div>
      )}
    </Panel>
  );
}

function HiddenUsersPanel({ items, loading, onClose, onUnhide }) {
  return (
    <Panel title="Hidden Users" onClose={onClose}>
      {loading ? (
        <p className={`text-sm ${textMuted}`}>Loading hidden users...</p>
      ) : items.length === 0 ? (
        <p className={`text-sm ${textMuted}`}>No hidden users yet.</p>
      ) : (
        <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
          {items.map((item) => (
            <UserListRow
              key={item.profileId}
              item={item}
              accent="linear-gradient(135deg, #6B7280, #9CA3AF)"
              action={
                <button
                  type="button"
                  onClick={() => onUnhide(item.profileId)}
                  className={`min-h-[36px] px-3 py-1.5 border border-[#6B1428] dark:border-[#E8D5A3] ${textBrand} text-xs font-medium rounded-lg hover:bg-[#6B142812] dark:hover:bg-[#E8D5A325] transition-colors`}
                >
                  Unhide
                </button>
              }
            />
          ))}
        </div>
      )}
    </Panel>
  );
}

const defaultPreferences = {
  profileVisible: true,
  showOnlineStatus: true,
  photoVisibility: 'CANDIDATES',
  readReceipts: true,
  showDistance: true,
  allowDirectFirstMessage: true,
  notifMatches: true,
  notifMessages: true,
  notifProfileViews: false,
  notifInterests: true,
  notifEmailDigest: true,
  notifSounds: true,
  accountPaused: false,
};

export function SettingsScreen() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { token, user, profileId, login, logout } = useAuthContext();
  const { setShowOnlineStatus } = usePresence();

  const [activeSection, setActiveSection] = useState('account');
  const [authSessions, setAuthSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [sessionsBusy, setSessionsBusy] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);

  const [modal, setModal] = useState(null);
  const [inlineToast, setInlineToast] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [marriedSubmitting, setMarriedSubmitting] = useState(false);
  const [settingsData, setSettingsData] = useState(null);
  const [blockedProfiles, setBlockedProfiles] = useState([]);
  const [blockedLoading, setBlockedLoading] = useState(false);
  const [reportedProfiles, setReportedProfiles] = useState([]);
  const [reportedLoading, setReportedLoading] = useState(false);
  const [hiddenProfiles, setHiddenProfiles] = useState([]);
  const [hiddenLoading, setHiddenLoading] = useState(false);
  const [pendingUnblock, setPendingUnblock] = useState(null);
  const [pushState, setPushState] = useState({
    supported: false,
    subscribed: false,
    permission: 'default',
  });
  const [pushBusy, setPushBusy] = useState(false);

  const showToast = (msg) => {
    setInlineToast(msg);
    setTimeout(() => setInlineToast(''), 2500);
  };

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getMySettings();
      setSettingsData(data);
    } catch (err) {
      const message = err?.response?.data?.message || 'Unable to load settings';
      showToast(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const [adoptRequests, setAdoptRequests] = useState([]);
  const [introRequests, setIntroRequests] = useState([]);
  useEffect(() => {
    getPendingAdoptRequests()
      .then((data) => setAdoptRequests(data?.items || []))
      .catch(() => setAdoptRequests([]));
    getPendingIntros()
      .then((data) => setIntroRequests(data?.items || []))
      .catch(() => setIntroRequests([]));
  }, []);

  const loadBlockedProfiles = useCallback(async () => {
    setBlockedLoading(true);
    try {
      const data = await getBlockedProfiles();
      setBlockedProfiles(data?.items || []);
    } catch {
      setBlockedProfiles([]);
    } finally {
      setBlockedLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBlockedProfiles();
  }, [loadBlockedProfiles]);

  const loadReportedProfiles = useCallback(async () => {
    setReportedLoading(true);
    try {
      const data = await getReportedUsers();
      setReportedProfiles(data?.items || []);
    } catch {
      setReportedProfiles([]);
    } finally {
      setReportedLoading(false);
    }
  }, []);

  const loadHiddenProfiles = useCallback(async () => {
    setHiddenLoading(true);
    try {
      const data = await getHiddenUsers();
      setHiddenProfiles(data?.items || []);
    } catch {
      setHiddenProfiles([]);
    } finally {
      setHiddenLoading(false);
    }
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (!isPushSupported()) {
      setPushState({ supported: false, subscribed: false, permission: 'unsupported' });
      return;
    }

    void getPushSubscriptionState().then(setPushState).catch(() => {
      setPushState({ supported: true, subscribed: false, permission: Notification.permission });
    });
  }, []);

  const account = settingsData?.account || {
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    about: '',
    plan: 'Free',
    memberSince: null,
  };

  const preferences = { ...defaultPreferences, ...(settingsData?.preferences || {}) };
  const blockedUsersCount = settingsData?.metadata?.blockedUsersCount ?? blockedProfiles.length;
  const reportedUsersCount = settingsData?.metadata?.reportedUsersCount ?? 0;
  const hiddenUsersCount = settingsData?.metadata?.hiddenUsersCount ?? 0;
  const role = user?.role || settingsData?.metadata?.role || 'CANDIDATE';
  const roleLabel = formatUserRoleLabel(role) || t(`home.role.${String(role).toLowerCase()}`, { defaultValue: role });

  const avatarInitials = (account.fullName || user?.fullName || 'User')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const patchPreferences = useCallback(async (changes, successText) => {
    if (!settingsData) {
      return;
    }

    const previous = settingsData.preferences;
    const optimistic = { ...previous, ...changes };
    setSettingsData((prev) => ({ ...prev, preferences: optimistic }));

    try {
      const res = await updateSettingsPreferences(changes);
      setSettingsData((prev) => ({
        ...prev,
        preferences: { ...optimistic, ...res.preferences },
      }));
      if (successText) {
        showToast(successText);
      }
    } catch (err) {
      setSettingsData((prev) => ({ ...prev, preferences: previous }));
      showToast(err?.response?.data?.message || 'Unable to save preference');
    }
  }, [settingsData]);

  const setPhotoVisibility = async (value, label) => {
    await patchPreferences({ photoVisibility: value }, `Photos visible to: ${label}`);
  };

  const refreshPushState = async () => {
    if (!isPushSupported()) {
      setPushState({ supported: false, subscribed: false, permission: 'unsupported' });
      return;
    }

    const state = await getPushSubscriptionState();
    setPushState(state);
  };

  const handleEnablePush = async () => {
    setPushBusy(true);
    try {
      await subscribeToPush();
      await refreshPushState();
      showToast('Browser push notifications enabled.');
    } catch (err) {
      const browserHelp = `${window.location.origin} -> Site settings -> Notifications -> Allow`;
      if (err?.code === 'PUSH_PERMISSION_DENIED') {
        showToast(`Notifications are blocked in your browser. Allow them in: ${browserHelp}`);
      } else if (err?.code === 'PUSH_PERMISSION_DEFAULT') {
        showToast('Notification permission was dismissed. Click Enable again and choose Allow.');
      } else {
        showToast(err?.message || 'Unable to enable browser push notifications.');
      }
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
      }
    }

    await patchPreferences({ [key]: nextValue });
  };

  const handleLogout = () => {
    setModal(null);
    logout();
    navigate('/login');
  };

  const refreshAuthSessions = useCallback(async () => {
    setSessionsLoading(true);
    try {
      const rows = await listAuthSessions();
      setAuthSessions(Array.isArray(rows) ? rows : []);
    } catch {
      setAuthSessions([]);
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeSection === 'danger') {
      void refreshAuthSessions();
    }
  }, [activeSection, refreshAuthSessions]);

  const handleRevokeSession = async (sessionId) => {
    setSessionsBusy(true);
    try {
      await revokeAuthSession(sessionId);
      showToast('Device signed out');
      await refreshAuthSessions();
    } catch (e) {
      showToast(e?.response?.data?.message || 'Unable to sign out device');
    } finally {
      setSessionsBusy(false);
    }
  };

  const handleRevokeOtherSessions = async () => {
    setSessionsBusy(true);
    try {
      await revokeOtherAuthSessions();
      showToast('Signed out other devices');
      await refreshAuthSessions();
    } catch (e) {
      showToast(e?.response?.data?.message || 'Unable to sign out other devices');
    } finally {
      setSessionsBusy(false);
    }
  };

  const handleDeleteAccount = async (payload = {}) => {
    setDeleting(true);
    try {
      await deleteMyAccount(payload);
      showToast('Account deleted');
      logout();
      navigate('/login');
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || 'Unable to delete account';
      showToast(typeof msg === 'string' ? msg : 'Unable to delete account');
      setDeleting(false);
    } finally {
      setModal(null);
    }
  };

  const handlePauseAccount = async () => {
    const nextValue = !preferences.accountPaused;
    try {
      const res = await setSettingsPaused(nextValue);
      const accountPaused = Boolean(res?.accountPaused);
      setSettingsData((prev) => ({
        ...prev,
        preferences: {
          ...(prev?.preferences || preferences),
          accountPaused,
        },
      }));
      showToast(accountPaused ? 'Account paused. Your profile is hidden from search.' : 'Account resumed.');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Unable to update pause status');
    }
  };

  const handleMarriedUpdate = async () => {
    setMarriedSubmitting(true);
    try {
      showToast('Thanks for sharing. We will review and celebrate your success story soon.');
      setModal(null);
    } finally {
      setMarriedSubmitting(false);
    }
  };

  const handleSaveProfile = async (payload) => {
    setSaving(true);
    try {
      const res = await updateSettingsAccount({
        fullName: payload.fullName,
        about: payload.about,
      });
      setModal(null);
      setSettingsData((prev) => ({
        ...prev,
        account: {
          ...prev.account,
          fullName: res.user.fullName || '',
          about: payload.about,
        },
      }));
      if (token) {
        login(token, res.user, res.profileId || profileId || null);
      }
      showToast('Profile updated successfully.');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Unable to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleContactUpdated = (res) => {
    const u = res?.user;
    if (!u) return;
    setSettingsData((prev) => ({
      ...prev,
      account: {
        ...prev.account,
        email: u.email || '',
        phone: u.phone || '',
        phoneCountryCode: u.phoneCountryCode || prev.account?.phoneCountryCode || '91',
        emailVerified: Boolean(u.emailVerified),
        phoneVerified: Boolean(u.phoneVerified),
      },
    }));
    if (token) {
      login(token, u, res.profileId || profileId || null);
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

  const openBlockedList = async () => {
    setModal('blockedList');
    await loadBlockedProfiles();
  };

  const openReportedList = async () => {
    setModal('reportedList');
    await loadReportedProfiles();
  };

  const openHiddenList = async () => {
    setModal('hiddenList');
    await loadHiddenProfiles();
  };

  const requestUnblockProfile = (blockedProfileId, fullName) => {
    setPendingUnblock({ profileId: blockedProfileId, fullName: fullName || 'this profile' });
    setModal('unblockConfirm');
  };

  const handleUnblockProfile = async () => {
    if (!pendingUnblock?.profileId) {
      setModal('blockedList');
      return;
    }
    try {
      await toggleBlock(pendingUnblock.profileId);
      await Promise.all([loadBlockedProfiles(), loadSettings()]);
      toast.success('Profile unblocked successfully.', { position: 'top-center' });
      setPendingUnblock(null);
      setModal('blockedList');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to unblock profile', { position: 'top-center' });
    }
  };

  const handleUnhideProfile = async (targetProfileId) => {
    if (!targetProfileId) return;
    try {
      await setProfileInteraction(targetProfileId, 'SKIP', false);
      await Promise.all([loadHiddenProfiles(), loadSettings()]);
      toast.success('Profile unhidden successfully.', { position: 'top-center' });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to unhide profile', { position: 'top-center' });
    }
  };

  const sections = useMemo(
    () => [
      { id: 'account', icon: User, label: 'Account', desc: 'Profile, password & security' },
      { id: 'privacy', icon: Shield, label: 'Privacy', desc: 'Visibility & people lists' },
      { id: 'notifications', icon: Bell, label: 'Notifications', desc: 'Alerts & email updates' },
      { id: 'subscription', icon: CreditCard, label: 'Subscription', desc: 'Plans & upgrades' },
      { id: 'support', icon: HelpCircle, label: 'Help & Support', desc: 'FAQs, contact & legal' },
      { id: 'danger', icon: AlertTriangle, label: 'Manage Account', desc: 'Pause, logout or delete' },
    ],
    [],
  );

  const activeMeta =
    activeSection === 'report'
      ? { id: 'report', icon: Flag, label: 'Report a Problem', desc: 'Tell us about a bug or issue' }
      : sections.find((s) => s.id === activeSection);

  const renderSection = () => {
    switch (activeSection) {
      case 'account':
        return (
          <div className="flex flex-col gap-5">
            {adoptRequests.length > 0 && (
              <div className={`${surfaceCard} rounded-2xl border border-amber-200 dark:border-amber-800 p-5`}>
                <p className={`font-semibold ${textHeading} mb-1`}>Community adopt requests</p>
                <p className={`text-xs ${textMuted} mb-3`}>
                  Attribution to your original community never changes. Approving only unlocks contact collaboration for that manager.
                </p>
                <div className="space-y-2">
                  {adoptRequests.map((req) => (
                    <div key={req.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E8DFD4] dark:border-elevated p-3">
                      <p className="text-sm font-medium">{req.requestingManager?.groupName || 'Community manager'}</p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className="h-8 px-3 rounded-lg text-xs font-semibold bg-emerald-600 text-white"
                          onClick={async () => {
                            await respondToAdopt(req.id, true);
                            setAdoptRequests((prev) => prev.filter((r) => r.id !== req.id));
                            toast.success('Adopt approved');
                          }}
                        >
                          Allow
                        </button>
                        <button
                          type="button"
                          className="h-8 px-3 rounded-lg text-xs font-semibold border border-red-200 text-red-700"
                          onClick={async () => {
                            await respondToAdopt(req.id, false);
                            setAdoptRequests((prev) => prev.filter((r) => r.id !== req.id));
                            toast.success('Adopt declined');
                          }}
                        >
                          Deny
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {introRequests.length > 0 && (
              <div className={`${surfaceCard} rounded-2xl border border-[#6B142840] dark:border-[#E8D5A340] p-5`}>
                <p className={`font-semibold ${textHeading} mb-1`}>Introduction proposals</p>
                <p className={`text-xs ${textMuted} mb-3`}>
                  Your community manager proposed a match. Both sides must approve to connect.
                </p>
                <div className="space-y-2">
                  {introRequests.map((intro) => (
                    <div key={intro.id} className="rounded-xl border border-[#E8DFD4] dark:border-elevated p-3 space-y-2">
                      <p className="text-sm font-medium">
                        Intro with {intro.otherProfile?.candidateFullName || 'another profile'}
                      </p>
                      <p className="text-xs text-[#94A3B8]">
                        Via {intro.requestingManager?.groupName || 'community'}
                        {intro.otherProfile?.currentCity ? ` · ${intro.otherProfile.currentCity}` : ''}
                        {intro.expiresAt ? ` · expires ${new Date(intro.expiresAt).toLocaleDateString('en-IN')}` : ''}
                      </p>
                      {intro.note && <p className="text-xs italic text-[#64748B]">{intro.note}</p>}
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className="h-8 px-3 rounded-lg text-xs font-semibold bg-emerald-600 text-white"
                          onClick={async () => {
                            await respondToIntro(intro.id, true);
                            setIntroRequests((prev) => prev.filter((r) => r.id !== intro.id));
                            toast.success('Introduction approved');
                          }}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="h-8 px-3 rounded-lg text-xs font-semibold border border-red-200 text-red-700"
                          onClick={async () => {
                            await respondToIntro(intro.id, false);
                            setIntroRequests((prev) => prev.filter((r) => r.id !== intro.id));
                            toast.success('Introduction declined');
                          }}
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className={`${surfaceCard} rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none p-5 sm:p-6`}>
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center text-white text-2xl font-bold flex-shrink-0"
                  style={{ background: PRIMARY_BTN_GRADIENT }}
                >
                  {avatarInitials}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`font-semibold ${textHeading} text-lg`}>{account.fullName || 'Unknown User'}</p>
                  <p className={`text-sm ${textMuted} mt-0.5`}>
                    {account.email || 'No email'}
                    {account.phone ? ` · ${account.phone}` : ''}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium ${brandTint} ${textBrand}`}>
                      {roleLabel}
                    </span>
                    <span className={`text-xs ${textMuted}`}>
                      {account.memberSince
                        ? `Member since ${new Date(account.memberSince).toLocaleDateString()}`
                        : 'Member'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/profile/me/edit')}
                  className={`min-h-[44px] px-4 py-2.5 ${brandTint} ${textBrand} text-sm font-semibold rounded-xl hover:opacity-90 transition-opacity flex-shrink-0 self-start sm:self-center`}
                >
                  Edit Profile
                </button>
              </div>
            </div>

            <SettingsCard title="Security" icon={Key}>
              <div className={`divide-y ${divideSubtle}`}>
                <button
                  type="button"
                  onClick={() => setModal('changePassword')}
                  className={`w-full flex items-center gap-4 px-5 sm:px-6 py-4 ${hoverRow} transition-colors text-left min-h-[64px]`}
                >
                  <div className={`w-10 h-10 ${brandTint} rounded-xl flex items-center justify-center flex-shrink-0`}>
                    <Key className={`w-4 h-4 ${textBrand}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${textHeading}`}>
                      {user?.hasPassword ? 'Change Password' : 'Set Password'}
                    </p>
                    <p className={`text-xs sm:text-sm ${textMuted} mt-0.5`}>
                      {user?.hasPassword
                        ? 'Update your password securely'
                        : 'Add a password for phone + password login'}
                    </p>
                  </div>
                  <ChevronRight className={`w-4 h-4 ${textMuted} flex-shrink-0`} />
                </button>
              </div>
            </SettingsCard>
          </div>
        );

      case 'privacy':
        return (
          <div className="flex flex-col gap-5">
            <SettingsCard title="Profile Visibility" icon={Shield}>
              <div className={`divide-y ${divideSubtle}`}>
                {[
                  {
                    label: 'Show Activity Status',
                    sub: "Others can see when you're online and your last seen",
                    key: 'showOnlineStatus',
                    onToggle: async () => {
                      const newValue = !preferences.showOnlineStatus;
                      await patchPreferences({ showOnlineStatus: newValue });
                      setShowOnlineStatus(newValue);
                    },
                  },
                  {
                    label: 'Read Receipts',
                    sub: 'Blue ticks when messages are read. If you turn this off, you also won’t see read receipts from others.',
                    key: 'readReceipts',
                  },
                  {
                    label: 'Show Distance',
                    sub: 'Display approximate distance on your profile card',
                    key: 'showDistance',
                  },
                  {
                    label: 'Allow first message',
                    sub: 'Others can send you one short message with interest before you accept. Off = chat stays locked until mutual interest.',
                    key: 'allowDirectFirstMessage',
                  },
                ].map((item) => (
                  <div key={item.key} className="flex items-center gap-4 px-5 sm:px-6 py-4 min-h-[72px]">
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${textHeading}`}>{item.label}</p>
                      <p className={`text-xs sm:text-sm ${textMuted} mt-0.5 leading-relaxed`}>{item.sub}</p>
                    </div>
                    <Toggle
                      enabled={Boolean(preferences[item.key])}
                      onToggle={item.onToggle ? item.onToggle : () => patchPreferences({ [item.key]: !preferences[item.key] })}
                    />
                  </div>
                ))}
              </div>
            </SettingsCard>

            <SettingsCard title="Photo Visibility" icon={Eye}>
              <div className="px-5 sm:px-6 py-4 flex flex-col gap-2.5">
                <p className={`text-sm ${textMuted} mb-1`}>
                  Primary photo is always visible. Who can see your extra photos?
                </p>
                {[
                  { val: 'ALL', label: 'Everyone', sub: 'Candidates and creators can see all photos' },
                  { val: 'CANDIDATES', label: 'Candidates only', sub: 'Creators see your primary photo only' },
                ].map((opt) => {
                  const active = preferences.photoVisibility === opt.val;
                  return (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setPhotoVisibility(opt.val, opt.label)}
                      className={`flex items-center gap-3 p-3.5 rounded-xl border transition-all text-left min-h-[60px] ${
                        active
                          ? 'border-[#6B1428] dark:border-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325]'
                          : `${shellBorder} ${hoverRow}`
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                          active ? 'border-[#6B1428] dark:border-[#E8D5A3]' : 'border-[#D1D5DB] dark:border-border'
                        }`}
                      >
                        {active && <div className="w-2.5 h-2.5 rounded-full bg-[#6B1428] dark:bg-[#E8D5A3]" />}
                      </div>
                      <div>
                        <p className={`text-sm font-medium ${textHeading}`}>{opt.label}</p>
                        <p className={`text-xs sm:text-sm ${textMuted}`}>{opt.sub}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </SettingsCard>

            {[
              {
                title: 'Blocked Users',
                icon: UserX,
                iconBg: 'bg-[#EF444415]',
                iconColor: 'text-[#EF4444]',
                label: 'Manage Blocked List',
                sub: `${blockedUsersCount} users currently blocked`,
                onView: () => void openBlockedList(),
              },
              {
                title: 'Reported Users',
                icon: Flag,
                iconBg: 'bg-[#C4A05220]',
                iconColor: 'text-[#B8860B]',
                label: 'Reported Profiles',
                sub: `${reportedUsersCount} reports submitted`,
                onView: () => void openReportedList(),
              },
              {
                title: 'Hidden Users',
                icon: EyeOff,
                iconBg: 'bg-[#6B728015]',
                iconColor: 'text-[#6B7280]',
                label: 'Hidden Profiles',
                sub: `${hiddenUsersCount} users hidden by you`,
                onView: () => void openHiddenList(),
              },
            ].map((block) => (
              <SettingsCard key={block.title} title={block.title} icon={block.icon}>
                <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-10 h-10 ${block.iconBg} rounded-xl flex items-center justify-center flex-shrink-0`}>
                      <block.icon className={`w-4 h-4 ${block.iconColor}`} />
                    </div>
                    <div className="min-w-0">
                      <p className={`text-sm font-medium ${textHeading}`}>{block.label}</p>
                      <p className={`text-xs sm:text-sm ${textMuted}`}>{block.sub}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={block.onView}
                    className={`min-h-[40px] px-3 text-sm font-semibold ${textBrand} hover:underline flex-shrink-0`}
                  >
                    View
                  </button>
                </div>
              </SettingsCard>
            ))}
          </div>
        );

      case 'notifications':
        return (
          <div className="flex flex-col gap-5">
            <SettingsCard title="Browser Push Delivery" icon={Bell}>
              <div className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${textHeading}`}>Push when app/browser is closed</p>
                  <p className={`text-xs sm:text-sm ${textMuted} mt-0.5 leading-relaxed`}>
                    {pushState.supported
                      ? pushState.subscribed
                        ? 'Enabled for this browser'
                        : pushState.permission === 'denied'
                          ? 'Blocked by browser permission'
                          : 'Not enabled yet'
                      : 'Not supported on this browser'}
                  </p>
                </div>
                {pushState.supported ? (
                  <button
                    type="button"
                    onClick={pushState.subscribed ? handleDisablePush : handleEnablePush}
                    disabled={pushBusy}
                    className={`min-h-[40px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors flex-shrink-0 ${
                      pushState.subscribed
                        ? 'border border-[#EF4444] text-[#EF4444] hover:bg-[#FEF2F2] dark:hover:bg-[#3a1f1f]'
                        : 'text-white hover:opacity-95'
                    } ${pushBusy ? 'opacity-60 cursor-not-allowed' : ''}`}
                    style={pushState.subscribed ? undefined : { background: PRIMARY_BTN_GRADIENT }}
                  >
                    {pushBusy ? 'Please wait...' : pushState.subscribed ? 'Disable' : 'Enable'}
                  </button>
                ) : null}
              </div>
            </SettingsCard>

            <SettingsCard title="Push Notifications" icon={Sparkles}>
              <div className={`divide-y ${divideSubtle}`}>
                {[
                  { key: 'notifMatches', label: 'New Matches', sub: 'When someone matches with you' },
                  { key: 'notifMessages', label: 'New Messages', sub: 'When you receive a message' },
                  { key: 'notifProfileViews', label: 'Profile Views', sub: 'When someone views your profile' },
                  { key: 'notifInterests', label: 'Interests Received', sub: 'When someone sends you an interest' },
                  { key: 'notifSounds', label: 'In-App Sounds', sub: 'Play sound for notifications' },
                ].map((item) => (
                  <div key={item.key} className="flex items-center gap-4 px-5 sm:px-6 py-4 min-h-[72px]">
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${textHeading}`}>{item.label}</p>
                      <p className={`text-xs sm:text-sm ${textMuted} mt-0.5`}>{item.sub}</p>
                    </div>
                    <Toggle
                      enabled={Boolean(preferences[item.key])}
                      onToggle={() => void toggleNotificationPreference(item.key)}
                    />
                  </div>
                ))}
              </div>
            </SettingsCard>

            <SettingsCard title="Email Notifications" icon={MessageSquare}>
              <div className="flex items-center gap-4 px-5 sm:px-6 py-4 min-h-[72px]">
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${textHeading}`}>Weekly Digest & Updates</p>
                  <p className={`text-xs sm:text-sm ${textMuted} mt-0.5`}>Summary of new matches and activity</p>
                </div>
                <Toggle
                  enabled={preferences.notifEmailDigest}
                  onToggle={() => patchPreferences({ notifEmailDigest: !preferences.notifEmailDigest })}
                />
              </div>
            </SettingsCard>
          </div>
        );

      case 'subscription':
        return (
          <div className="flex flex-col gap-5">
            <div className={`${surfaceCard} rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none p-5 sm:p-6`}>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className={`text-xs font-semibold ${textMuted} uppercase tracking-wider`}>Current Plan</p>
                  <p className={`text-2xl font-bold ${textHeading} mt-1`}>Free</p>
                </div>
                <div className={`w-12 h-12 ${innerWell} rounded-2xl flex items-center justify-center`}>
                  <CreditCard className={`w-6 h-6 ${textBody}`} />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {['20 profile views/month', '5 interests/month', 'Basic filters'].map((f) => (
                  <span
                    key={f}
                    className={`flex items-center gap-1.5 text-xs sm:text-sm ${textBody} ${softWell} px-2.5 py-1.5 rounded-lg border ${shellBorder}`}
                  >
                    <Check className="w-3.5 h-3.5 text-[#22C55E]" /> {f}
                  </span>
                ))}
              </div>
            </div>

            {[
              {
                id: 'premium',
                name: 'Premium',
                monthlyPrice: '₹799',
                annualPrice: '₹599',
                popular: true,
                features: [
                  'Unlimited profile views',
                  'Unlimited interests',
                  'Advanced filters',
                  'See who viewed you',
                  'Direct messaging',
                  'Verified badge',
                ],
              },
              {
                id: 'elite',
                name: 'Elite',
                monthlyPrice: '₹1,299',
                annualPrice: '₹999',
                popular: false,
                features: [
                  'Everything in Premium',
                  'Dedicated relationship manager',
                  'Personalised recommendations',
                  'Profile highlighting',
                  'Video call feature',
                ],
              },
            ].map((plan) => (
              <div
                key={plan.id}
                className={`${surfaceCard} rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden ${
                  plan.popular ? 'ring-2 ring-[#6B1428] dark:ring-[#E8D5A3]' : ''
                }`}
              >
                {plan.popular && (
                  <div
                    className="text-white text-xs font-semibold text-center py-2 tracking-wide"
                    style={{ background: PRIMARY_BTN_GRADIENT }}
                  >
                    ★ MOST POPULAR
                  </div>
                )}
                <div className="p-5 sm:p-6">
                  <div className="flex items-start justify-between mb-4 gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        {plan.popular ? (
                          <Crown className={`w-4 h-4 ${textBrand}`} />
                        ) : (
                          <Sparkles className="w-4 h-4" style={{ color: BRAND_GOLD }} />
                        )}
                        <p className={`text-lg font-bold ${textHeading}`}>{plan.name}</p>
                      </div>
                      <div className="flex items-baseline gap-1 mt-1">
                        <span
                          className="text-2xl font-bold"
                          style={{ color: plan.popular ? BRAND_MAROON : BRAND_GOLD }}
                        >
                          {plan.annualPrice}
                        </span>
                        <span className={`text-xs ${textMuted}`}>/mo (annual)</span>
                      </div>
                      <p className={`text-xs sm:text-sm ${textMuted}`}>{plan.monthlyPrice}/mo billed monthly</p>
                    </div>
                    <div
                      className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0"
                      style={{
                        background: plan.popular ? '#6B142815' : '#C4A05218',
                      }}
                    >
                      <CreditCard
                        className="w-5 h-5"
                        style={{ color: plan.popular ? BRAND_MAROON : BRAND_GOLD }}
                      />
                    </div>
                  </div>
                  <div className="space-y-2.5 mb-5">
                    {plan.features.map((f) => (
                      <div key={f} className="flex items-center gap-2.5">
                        <div
                          className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                          style={{ background: plan.popular ? '#6B142815' : '#C4A05218' }}
                        >
                          <Check
                            className="w-3 h-3"
                            style={{ color: plan.popular ? BRAND_MAROON : BRAND_GOLD }}
                          />
                        </div>
                        <span className={`text-sm ${textHeading}`}>{f}</span>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => showToast(`${plan.name} plan selected! Redirecting to payment…`)}
                    className="w-full min-h-[44px] py-2.5 rounded-xl text-sm font-semibold transition-opacity hover:opacity-95 text-white"
                    style={{ background: plan.popular ? PRIMARY_BTN_GRADIENT : PREMIUM_GRADIENT }}
                  >
                    Upgrade to {plan.name}
                  </button>
                </div>
              </div>
            ))}

            <div className="bg-[#F0FDF4] dark:bg-[#163227] border border-[#86EFAC] dark:border-[#166534] rounded-2xl p-4 flex items-start gap-3">
              <Check className="w-4 h-4 text-[#22C55E] flex-shrink-0 mt-0.5" />
              <p className="text-sm text-[#166534] dark:text-[#86EFAC] leading-relaxed">
                All plans include a <strong>7-day free trial</strong>. Cancel anytime. No hidden charges.
              </p>
            </div>
          </div>
        );

      case 'support':
        return (
          <div className="flex flex-col gap-5">
            <SettingsCard title="Help" icon={HelpCircle}>
              <div className={`divide-y ${divideSubtle}`}>
                {[
                  {
                    icon: HelpCircle,
                    label: 'FAQs',
                    sub: 'Find answers to common questions',
                    action: () => showToast('FAQ section is coming soon.'),
                  },
                  {
                    icon: MessageSquare,
                    label: 'Contact Support',
                    sub: 'Chat with our support team',
                    action: () => window.open('mailto:support@waniconnect.com', '_self'),
                  },
                  {
                    icon: Flag,
                    label: 'Report a Problem',
                    sub: 'Tell us about a bug or issue',
                    action: () => setActiveSection('report'),
                  },
                ].map(({ icon: Icon, label, sub, action }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={action}
                    className={`w-full flex items-center gap-4 px-5 sm:px-6 py-4 ${hoverRow} transition-colors text-left min-h-[68px]`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${brandTint}`}>
                      <Icon className={`w-4 h-4 ${textBrand}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${textHeading}`}>{label}</p>
                      <p className={`text-xs sm:text-sm ${textMuted}`}>{sub}</p>
                    </div>
                    <ChevronRight className={`w-4 h-4 ${textMuted} flex-shrink-0`} />
                  </button>
                ))}
              </div>
            </SettingsCard>

            <SettingsCard title="Legal" icon={Shield}>
              <div className={`divide-y ${divideSubtle}`}>
                <button
                  type="button"
                  onClick={() => openLegalInBrowser('privacy')}
                  className={`w-full flex items-center justify-between px-5 sm:px-6 py-4 ${hoverRow} transition-colors min-h-[56px]`}
                >
                  <span className={`text-sm ${textHeading}`}>Privacy Policy</span>
                  <ChevronRight className={`w-4 h-4 ${textMuted}`} />
                </button>
                <button
                  type="button"
                  onClick={() => openLegalInBrowser('terms')}
                  className={`w-full flex items-center justify-between px-5 sm:px-6 py-4 ${hoverRow} transition-colors min-h-[56px]`}
                >
                  <span className={`text-sm ${textHeading}`}>Consumer Terms</span>
                  <ChevronRight className={`w-4 h-4 ${textMuted}`} />
                </button>
                <button
                  type="button"
                  onClick={() => openLegalInBrowser('usage')}
                  className={`w-full flex items-center justify-between px-5 sm:px-6 py-4 ${hoverRow} transition-colors min-h-[56px]`}
                >
                  <span className={`text-sm ${textHeading}`}>Usage Policy</span>
                  <ChevronRight className={`w-4 h-4 ${textMuted}`} />
                </button>
              </div>
            </SettingsCard>
          </div>
        );

      case 'report':
        return <ReportProblemSection />;

      case 'danger':
        return (
          <div className="flex flex-col gap-5">
            <div className="bg-[#FEF2F2] dark:bg-[#3a1f1f] border border-[#FECACA] dark:border-[#7f1d1d] rounded-2xl p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#EF4444] flex-shrink-0 mt-0.5" />
              <p className="text-sm text-[#EF4444] leading-relaxed">
                Actions in this section are destructive or irreversible. Please read each description carefully before
                proceeding.
              </p>
            </div>

            <SettingsCard title="Account Controls" icon={AlertTriangle} danger>
              <div className={`divide-y ${divideSubtle}`}>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 px-5 sm:px-6 py-4">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-10 h-10 bg-[#F59E0B15] rounded-xl flex items-center justify-center flex-shrink-0">
                      <PauseCircle className="w-4 h-4 text-[#F59E0B]" />
                    </div>
                    <div className="min-w-0">
                      <p className={`text-sm font-medium ${textHeading}`}>Pause Account</p>
                      <p className={`text-xs sm:text-sm ${textMuted}`}>
                        Hide your profile temporarily without losing any data
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handlePauseAccount}
                    className="min-h-[40px] px-4 py-2 border border-[#F59E0B] text-[#F59E0B] text-sm font-medium rounded-xl hover:bg-[#F59E0B15] transition-colors flex-shrink-0 self-start sm:self-center"
                  >
                    {preferences.accountPaused ? 'Resume' : 'Pause'}
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 px-5 sm:px-6 py-4">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-10 h-10 bg-[#EF444415] rounded-xl flex items-center justify-center flex-shrink-0">
                      <LogOut className="w-4 h-4 text-[#EF4444]" />
                    </div>
                    <div className="min-w-0">
                      <p className={`text-sm font-medium ${textHeading}`}>Log Out</p>
                      <p className={`text-xs sm:text-sm ${textMuted}`}>Sign out of your account on this device</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModal('logout')}
                    className="min-h-[40px] px-4 py-2 border border-[#EF4444] text-[#EF4444] text-sm font-medium rounded-xl hover:bg-[#FEF2F2] dark:hover:bg-[#3a1f1f] transition-colors flex-shrink-0 self-start sm:self-center"
                  >
                    Log Out
                  </button>
                </div>

                <div className="px-5 sm:px-6 py-4 border-t border-black/5 dark:border-white/10">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-10 h-10 bg-[#3B82F615] rounded-xl flex items-center justify-center flex-shrink-0">
                      <Smartphone className="w-4 h-4 text-[#3B82F6]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-medium ${textHeading}`}>Signed-in devices</p>
                      <p className={`text-xs sm:text-sm ${textMuted}`}>
                        Sign out a single device without changing your password.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={sessionsBusy || sessionsLoading || authSessions.filter((s) => !s.current).length === 0}
                      onClick={() => void handleRevokeOtherSessions()}
                      className="min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg border border-[#3B82F6] text-[#3B82F6] disabled:opacity-40"
                    >
                      Sign out others
                    </button>
                  </div>
                  {sessionsLoading ? (
                    <p className={`text-xs ${textMuted}`}>Loading devices…</p>
                  ) : authSessions.length === 0 ? (
                    <p className={`text-xs ${textMuted}`}>No active devices listed yet. Sign in again to track this device.</p>
                  ) : (
                    <ul className="space-y-2">
                      {authSessions.map((session) => (
                        <li
                          key={session.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-black/5 dark:border-white/10 px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className={`text-sm font-medium truncate ${textHeading}`}>
                              {session.label || 'Web browser'}
                              {session.current ? ' · This device' : ''}
                            </p>
                            <p className={`text-[11px] ${textMuted}`}>
                              Last active {session.lastSeenAt ? new Date(session.lastSeenAt).toLocaleString() : '—'}
                            </p>
                          </div>
                          {!session.current ? (
                            <button
                              type="button"
                              disabled={sessionsBusy}
                              onClick={() => void handleRevokeSession(session.id)}
                              className="text-xs font-medium text-[#EF4444] disabled:opacity-40"
                            >
                              Sign out
                            </button>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 px-5 sm:px-6 py-4">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-10 h-10 bg-[#EF444415] rounded-xl flex items-center justify-center flex-shrink-0">
                      <AlertTriangle className="w-4 h-4 text-[#EF4444]" />
                    </div>
                    <div className="min-w-0">
                      <p className={`text-sm font-medium ${textHeading}`}>Delete Account</p>
                      <p className={`text-xs sm:text-sm ${textMuted}`}>
                        Permanently deactivate your account. This cannot be undone.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModal('deleteAccount')}
                    className="min-h-[40px] px-4 py-2 bg-[#EF4444] text-white text-sm font-medium rounded-xl hover:bg-[#DC2626] transition-colors flex-shrink-0 self-start sm:self-center"
                  >
                    Delete
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 px-5 sm:px-6 py-4">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-10 h-10 bg-[#22C55E15] rounded-xl flex items-center justify-center flex-shrink-0">
                      <Heart className="w-4 h-4 text-[#22C55E]" />
                    </div>
                    <div className="min-w-0">
                      <p className={`text-sm font-medium ${textHeading}`}>Got Married?</p>
                      <p className={`text-xs sm:text-sm ${textMuted}`}>
                        Share basic details so we can celebrate your success story.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModal('marriedUpdate')}
                    className="min-h-[40px] px-4 py-2 border border-[#22C55E] text-[#15803D] dark:text-[#86EFAC] text-sm font-medium rounded-xl hover:bg-[#F0FDF4] dark:hover:bg-[#163227] transition-colors flex-shrink-0 self-start sm:self-center"
                  >
                    Share
                  </button>
                </div>
              </div>
            </SettingsCard>
          </div>
        );

      default:
        return null;
    }
  };

  const navButtonClass = (s, compact) => {
    const active = activeSection === s.id;
    const isDanger = s.id === 'danger';
    if (compact) {
      return `flex-shrink-0 flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
        active
          ? isDanger
            ? 'bg-[#FEF2F2] dark:bg-[#3a1f1f] text-[#EF4444]'
            : 'bg-card text-[#6B1428] dark:text-[#E8D5A3] shadow-sm'
          : isDanger
            ? 'text-[#EF4444] hover:bg-[#FEF2F2] dark:hover:bg-[#3a1f1f]'
            : `${textBody} hover:text-[#4A0D1C] dark:hover:text-foreground`
      }`;
    }
    return `w-full flex items-center gap-3 px-3.5 py-3 text-left transition-colors rounded-xl mx-0 ${
      active
        ? isDanger
          ? 'bg-[#FEF2F2] dark:bg-[#3a1f1f] text-[#EF4444]'
          : `${brandTint} ${textBrand}`
        : `${textBody} ${hoverRow}`
    } ${isDanger && !active ? 'mt-2' : ''}`;
  };

  return (
    <div className="wani-app-shell flex bg-[#F8F9FB] dark:bg-background overflow-hidden">
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header
          className={`bg-card border-b ${shellBorder} px-4 sm:px-6 h-[57px] box-border flex items-center justify-between shrink-0`}
        >
          <div className="min-w-0">
            <h1 className={`${textHeading} font-semibold text-base sm:text-xl leading-tight`}>Settings</h1>
            <p className={`${textBody} text-xs sm:text-sm hidden sm:block`}>{activeMeta?.label}</p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <NavbarUtils />
            <div className={`hidden sm:flex items-center pl-3 border-l ${shellBorder} relative`} ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
              >
                <HeaderUserAvatar initials={avatarInitials} />
                <div className="text-left leading-tight">
                  <p className={`text-sm font-semibold ${textHeading}`}>{account.fullName || 'User'}</p>
                  <p className={`text-xs ${textBody}`}>{roleLabel}</p>
                </div>
              </button>
              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className={`absolute right-0 top-full mt-2 w-52 ${surfaceCard} rounded-2xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden z-40`}
                  >
                    <div className={`px-4 py-3 border-b ${shellBorder}`}>
                      <p className={`text-sm font-semibold ${textHeading}`}>{account.fullName || 'User'}</p>
                      <p className={`text-xs ${textBody}`}>{account.email || 'No email'}</p>
                    </div>
                    <div className="py-1">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('/profile/me/view');
                        }}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm ${textHeading} ${hoverRow} transition-colors`}
                      >
                        <User className={`w-4 h-4 ${textBody}`} />
                        View Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('/settings');
                        }}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm ${textHeading} ${hoverRow} transition-colors`}
                      >
                        <Settings className={`w-4 h-4 ${textBody}`} />
                        Settings
                      </button>
                    </div>
                    <div className={`border-t ${shellBorder} py-1`}>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setModal('logout');
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#EF4444] hover:bg-[#FEF2F2] dark:hover:bg-[#3a1f1f] transition-colors"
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

        <div className="flex-1 flex flex-col overflow-hidden">
          <div
            className={`md:hidden bg-card border-b ${shellBorder} px-3 py-2.5 overflow-x-auto flex-shrink-0`}
            style={{ scrollbarWidth: 'none' }}
          >
            <div className={`flex items-center gap-1 ${innerWell} rounded-xl p-1 w-max`}>
              {sections.map((s) => (
                <button key={s.id} type="button" onClick={() => setActiveSection(s.id)} className={navButtonClass(s, true)}>
                  <s.icon className="w-3.5 h-3.5" />
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 flex overflow-hidden">
            <aside
              className={`hidden md:flex w-60 flex-shrink-0 bg-card border-r ${shellBorder} overflow-y-auto py-4 px-2 flex-col gap-0.5`}
            >
              <p className={`px-3.5 mb-2 text-[11px] font-semibold uppercase tracking-wider ${textMuted}`}>
                Categories
              </p>
              {sections.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSection(s.id)}
                  className={navButtonClass(s, false)}
                >
                  <s.icon
                    className={`w-4 h-4 flex-shrink-0 ${s.id === 'danger' ? 'text-[#EF4444]' : ''}`}
                  />
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium truncate ${
                        s.id === 'danger' ? 'text-[#EF4444]' : ''
                      }`}
                    >
                      {s.label}
                    </p>
                    <p className={`text-xs ${textMuted} truncate`}>{s.desc}</p>
                  </div>
                </button>
              ))}
            </aside>

            <main className="flex-1 overflow-y-auto overscroll-y-none w-full px-4 pt-4 sm:px-6 sm:pt-6 pb-20 lg:pb-6 bg-[#F8F9FB] dark:bg-background">
              <div className="w-full">
                <div className="mb-5">
                  <h2 className={`text-lg sm:text-xl font-semibold ${textHeading}`}>{activeMeta?.label}</h2>
                  <p className={`text-sm ${textBody} mt-0.5`}>{activeMeta?.desc}</p>
                </div>

                <AnimatePresence>
                  {inlineToast && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="mb-4 flex items-center gap-3 bg-[#F0FDF4] dark:bg-[#163227] border border-[#86EFAC] dark:border-[#166534] text-[#166534] dark:text-[#86EFAC] text-sm px-4 py-3 rounded-xl"
                    >
                      <Check className="w-4 h-4 flex-shrink-0" />
                      {inlineToast}
                    </motion.div>
                  )}
                </AnimatePresence>

                {loading ? (
                  <div className={`${surfaceCard} rounded-2xl p-6 text-sm ${textBody} flex items-center gap-3`}>
                    <Sparkles className={`w-4 h-4 animate-pulse ${textBrand}`} />
                    Loading settings...
                  </div>
                ) : (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeSection}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18 }}
                    >
                      {renderSection()}
                    </motion.div>
                  </AnimatePresence>
                )}
              </div>
            </main>
          </div>
        </div>
        <AppNavbar />
      </div>
      <AnimatePresence>
        {modal === 'logout' && <LogoutModal onConfirm={handleLogout} onClose={() => setModal(null)} />}
        {modal === 'deleteAccount' && (
          <DeleteAccountModal
            onConfirm={handleDeleteAccount}
            onClose={() => setModal(null)}
            deleting={deleting}
            hasPassword={Boolean(user?.hasPassword)}
          />
        )}
        {modal === 'editProfile' && (
          <EditProfilePanel
            initialValues={account}
            onClose={() => setModal(null)}
            onSave={handleSaveProfile}
            saving={saving}
            onContactUpdated={handleContactUpdated}
          />
        )}
        {modal === 'changePassword' && (
          <ChangePasswordPanel
            onClose={() => setModal(null)}
            onSave={handleChangePassword}
            saving={saving}
            hasPassword={Boolean(user?.hasPassword)}
          />
        )}
        {modal === 'marriedUpdate' && (
          <MarriedAchievementPanel
            onClose={() => setModal(null)}
            onSubmit={handleMarriedUpdate}
            saving={marriedSubmitting}
          />
        )}
        {modal === 'blockedList' && (
          <BlockedUsersPanel
            items={blockedProfiles}
            loading={blockedLoading}
            onClose={() => setModal(null)}
            onUnblock={requestUnblockProfile}
          />
        )}
        {modal === 'reportedList' && (
          <ReportedUsersPanel
            items={reportedProfiles}
            loading={reportedLoading}
            onClose={() => setModal(null)}
          />
        )}
        {modal === 'hiddenList' && (
          <HiddenUsersPanel
            items={hiddenProfiles}
            loading={hiddenLoading}
            onClose={() => setModal(null)}
            onUnhide={handleUnhideProfile}
          />
        )}
        {modal === 'unblockConfirm' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 dark:bg-black/60 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18 }}
              className={`${surfaceCard} rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className={`${textHeading} font-semibold text-base`}>Unblock this profile?</h3>
                <button
                  type="button"
                  onClick={() => {
                    setModal('blockedList');
                    setPendingUnblock(null);
                  }}
                  className={`min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl ${textMuted} ${hoverRow} transition-colors`}
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className={`text-sm ${textMuted} mb-5 leading-relaxed`}>
                This will unblock {pendingUnblock?.fullName || 'this profile'} and restore interactions.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setModal('blockedList');
                    setPendingUnblock(null);
                  }}
                  className={`flex-1 min-h-[44px] py-2.5 border ${shellBorder} rounded-xl text-sm font-medium ${textBody} ${hoverRow} transition-colors`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleUnblockProfile}
                  className="flex-1 min-h-[44px] py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors"
                >
                  Unblock
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
