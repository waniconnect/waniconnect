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
  Mail,
  Phone,
  Eye,
  EyeOff,
  UserX,
  Flag,
  MessageSquare,
  Key,
  Smartphone,
} from 'lucide-react';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils } from '../common/navbar';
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
import { setProfileInteraction } from '../../services/interactionsService';
import {
  getPushSubscriptionState,
  isPushSupported,
  subscribeToPush,
  unsubscribeFromPush,
} from '../../services/pushNotificationsService';
import { getBlockedProfiles, toggleBlock } from '../../services/blocksService';

function Toggle({ enabled, onToggle, disabled }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${
        disabled ? 'opacity-40 cursor-not-allowed' : ''
      } ${enabled ? 'bg-[#6C5CE7]' : 'bg-[#D1D5DB]'}`}
    >
      <span
        className={`absolute left-1 top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
          enabled ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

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
          <button
            onClick={onClose}
            className="flex-1 py-2.5 border border-[#E5E7EB] rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F8F9FB] transition-colors"
          >
            Stay
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors"
          >
            Log Out
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function DeleteAccountModal({ onConfirm, onClose, deleting }) {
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
          <button onClick={onClose} className="text-[#9CA3AF] hover:text-[#1A1A1A] transition-colors" disabled={deleting}>
            <X className="w-5 h-5" />
          </button>
        </div>
        <h3 className="text-[#1A1A1A] font-semibold text-base mb-1">Delete Account?</h3>
        <p className="text-sm text-[#6B7280] mb-4 leading-relaxed">
          Your profile will be hidden immediately. We keep your data for <strong>60 days</strong> for privacy and security,
          and then remove it from our database completely unless you log back in during that period.
        </p>
        <p className="text-xs text-[#6B7280] mb-2">Type <strong>DELETE</strong> to confirm</p>
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="Type DELETE"
          className="w-full border border-[#E5E7EB] rounded-xl px-3 py-2.5 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-[#EF4444]/30 focus:border-[#EF4444]"
          disabled={deleting}
        />
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 border border-[#E5E7EB] rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F8F9FB] transition-colors"
            disabled={deleting}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={typed !== 'DELETE' || deleting}
            className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-colors ${
              typed === 'DELETE' && !deleting
                ? 'bg-[#EF4444] text-white hover:bg-[#DC2626]'
                : 'bg-[#F3F4F6] text-[#D1D5DB] cursor-not-allowed'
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

  return (
    <Panel title="Share Marriage Update" onClose={onClose}>
      <div className="space-y-4">
        <p className="text-xs text-[#6B7280] leading-relaxed">
          Congratulations. Share your details so we can showcase this as a Wani Connect achievement later.
        </p>

        <div>
          <label className="block text-xs font-medium text-[#6B7280] mb-1.5">Partner Name</label>
          <input
            value={form.partnerName}
            onChange={(e) => setForm((prev) => ({ ...prev, partnerName: e.target.value }))}
            placeholder="Enter full name"
            className="w-full border border-[#E5E7EB] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/30 focus:border-[#6C5CE7]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#6B7280] mb-1.5">Wedding Date</label>
          <input
            type="date"
            value={form.weddingDate}
            onChange={(e) => setForm((prev) => ({ ...prev, weddingDate: e.target.value }))}
            className="w-full border border-[#E5E7EB] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/30 focus:border-[#6C5CE7]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#6B7280] mb-1.5">Wedding City</label>
          <input
            value={form.city}
            onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
            placeholder="City, State"
            className="w-full border border-[#E5E7EB] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/30 focus:border-[#6C5CE7]"
          />
        </div>

        <label className="flex items-start gap-2.5 text-sm text-[#4B5563]">
          <input
            type="checkbox"
            checked={form.contactedOnWani}
            onChange={(e) => setForm((prev) => ({ ...prev, contactedOnWani: e.target.checked }))}
            className="mt-0.5"
          />
          We connected through Wani Connect.
        </label>

        <label className="flex items-start gap-2.5 text-sm text-[#4B5563]">
          <input
            type="checkbox"
            checked={form.shareStoryConsent}
            onChange={(e) => setForm((prev) => ({ ...prev, shareStoryConsent: e.target.checked }))}
            className="mt-0.5"
          />
          I consent to sharing this success story (without sensitive details).
        </label>

        {error && <p className="text-xs text-[#EF4444]">{error}</p>}

        <button
          onClick={handleSubmit}
          disabled={saving}
          className="w-full py-2.5 bg-[#6C5CE7] text-white text-sm font-medium rounded-xl hover:bg-[#5B4CD6] transition-colors disabled:opacity-60"
        >
          {saving ? 'Submitting...' : 'Submit Update'}
        </button>
      </div>
    </Panel>
  );
}

function ChangePasswordPanel({ onClose, onSave, saving }) {
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [show, setShow] = useState({ current: false, next: false, confirm: false });
  const [error, setError] = useState('');

  const handleSave = async () => {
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
    <Panel title="Change Password" onClose={onClose}>
      <div className="space-y-4">
        {['current', 'next', 'confirm'].map((field) => (
          <div key={field}>
            <label className="block text-xs font-medium text-[#6B7280] mb-1.5 capitalize">
              {field === 'next'
                ? 'New Password'
                : field === 'confirm'
                ? 'Confirm New Password'
                : 'Current Password'}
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
        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full py-2.5 bg-[#6C5CE7] text-white text-sm font-medium rounded-xl hover:bg-[#5B4CD6] transition-colors disabled:opacity-60"
        >
          {saving ? 'Updating...' : 'Update Password'}
        </button>
      </div>
    </Panel>
  );
}

function EditProfilePanel({ initialValues, onClose, onSave, saving }) {
  const [form, setForm] = useState({
    fullName: initialValues.fullName || '',
    email: initialValues.email || '',
    phone: initialValues.phone || '',
    about: initialValues.about || '',
  });

  useEffect(() => {
    setForm({
      fullName: initialValues.fullName || '',
      email: initialValues.email || '',
      phone: initialValues.phone || '',
      about: initialValues.about || '',
    });
  }, [initialValues]);

  return (
    <Panel title="Edit Profile" onClose={onClose}>
      <div className="space-y-4">
        {[
          { key: 'fullName', label: 'Full Name', icon: User, type: 'text' },
          { key: 'email', label: 'Email Address', icon: Mail, type: 'email' },
          { key: 'phone', label: 'Phone Number', icon: Phone, type: 'tel' },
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
            value={form.about}
            onChange={(e) => setForm({ ...form, about: e.target.value })}
            maxLength={600}
            rows={3}
            className="w-full border border-[#E5E7EB] rounded-xl px-3 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/30 focus:border-[#6C5CE7]"
          />
        </div>
        <button
          onClick={() => onSave(form)}
          disabled={saving}
          className="w-full py-2.5 bg-[#6C5CE7] text-white text-sm font-medium rounded-xl hover:bg-[#5B4CD6] transition-colors disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </Panel>
  );
}

function BlockedUsersPanel({ items, loading, onClose, onUnblock }) {
  return (
    <Panel title="Manage Blocked List" onClose={onClose}>
      {loading ? (
        <p className="text-sm text-[#6B7280]">Loading blocked users...</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-[#6B7280]">No blocked users yet.</p>
      ) : (
        <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
          {items.map((item) => {
            const initials = (item.fullName || 'U')
              .split(' ')
              .map((part) => part[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            return (
              <div key={item.profileId} className="flex items-center gap-3 border border-[#E5E7EB] rounded-xl px-3 py-2.5">
                {item.photoUrl ? (
                  <img src={item.photoUrl} alt={item.fullName} className="w-10 h-10 rounded-full object-cover" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] flex items-center justify-center text-white text-xs font-semibold">
                    {initials}
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#1A1A1A] truncate">{item.fullName}</p>
                  <p className="text-xs text-[#9CA3AF] truncate">
                    {item.location || 'Location not available'}
                  </p>
                </div>

                <button
                  onClick={() => onUnblock(item.profileId, item.fullName)}
                  className="px-3 py-1.5 border border-[#EF4444] text-[#EF4444] text-xs font-medium rounded-lg hover:bg-[#FEF2F2] transition-colors"
                >
                  Unblock
                </button>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}

function ReportedUsersPanel({ items, loading, onClose }) {
  return (
    <Panel title="Reported Users" onClose={onClose}>
      {loading ? (
        <p className="text-sm text-[#6B7280]">Loading reported users...</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-[#6B7280]">No reported users yet.</p>
      ) : (
        <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
          {items.map((item) => {
            const initials = (item.fullName || 'U')
              .split(' ')
              .map((part) => part[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            return (
              <div key={`${item.profileId}-${item.reportedAt}`} className="flex items-center gap-3 border border-[#E5E7EB] rounded-xl px-3 py-2.5">
                {item.photoUrl ? (
                  <img src={item.photoUrl} alt={item.fullName} className="w-10 h-10 rounded-full object-cover" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#F59E0B] to-[#FBBF24] flex items-center justify-center text-white text-xs font-semibold">
                    {initials}
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#1A1A1A] truncate">{item.fullName}</p>
                  <p className="text-xs text-[#9CA3AF] truncate">{item.location || 'Location not available'}</p>
                  <p className="text-xs text-[#6B7280] truncate">{item.reason || 'No reason provided'}</p>
                </div>

                <span className={`px-2 py-1 rounded-md text-[11px] font-medium ${item.isResolved ? 'bg-[#ECFDF3] text-[#166534]' : 'bg-[#FEF3C7] text-[#92400E]'}`}>
                  {item.isResolved ? 'Resolved' : 'Open'}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}

function HiddenUsersPanel({ items, loading, onClose, onUnhide }) {
  return (
    <Panel title="Hidden Users" onClose={onClose}>
      {loading ? (
        <p className="text-sm text-[#6B7280]">Loading hidden users...</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-[#6B7280]">No hidden users yet.</p>
      ) : (
        <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
          {items.map((item) => {
            const initials = (item.fullName || 'U')
              .split(' ')
              .map((part) => part[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            return (
              <div key={item.profileId} className="flex items-center gap-3 border border-[#E5E7EB] rounded-xl px-3 py-2.5">
                {item.photoUrl ? (
                  <img src={item.photoUrl} alt={item.fullName} className="w-10 h-10 rounded-full object-cover" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#6B7280] to-[#9CA3AF] flex items-center justify-center text-white text-xs font-semibold">
                    {initials}
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#1A1A1A] truncate">{item.fullName}</p>
                  <p className="text-xs text-[#9CA3AF] truncate">{item.location || 'Location not available'}</p>
                </div>

                <button
                  onClick={() => onUnhide(item.profileId)}
                  className="px-3 py-1.5 border border-[#6C5CE7] text-[#6C5CE7] text-xs font-medium rounded-lg hover:bg-[#6C5CE715] transition-colors"
                >
                  Unhide
                </button>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}

const defaultPreferences = {
  profileVisible: true,
  showOnlineStatus: true,
  photoVisibility: 'MATCHES',
  readReceipts: true,
  showDistance: true,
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

  const preferences = settingsData?.preferences || defaultPreferences;
  const blockedUsersCount = settingsData?.metadata?.blockedUsersCount ?? blockedProfiles.length;
  const reportedUsersCount = settingsData?.metadata?.reportedUsersCount ?? 0;
  const hiddenUsersCount = settingsData?.metadata?.hiddenUsersCount ?? 0;
  const role = user?.role || settingsData?.metadata?.role || 'CANDIDATE';
  const roleLabel = t(`home.role.${role.toLowerCase()}`, { defaultValue: role });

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
      await patchPreferences({ accountPaused: res.accountPaused }, nextValue ? 'Account paused.' : 'Account resumed.');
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
      const res = await updateSettingsAccount(payload);
      setModal(null);
      setSettingsData((prev) => ({
        ...prev,
        account: {
          ...prev.account,
          fullName: res.user.fullName || '',
          email: res.user.email || '',
          phone: res.user.phone || '',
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

  const sections = useMemo(() => [
    { id: 'account', icon: User, label: 'Account', desc: 'Profile, password, security' },
    { id: 'privacy', icon: Shield, label: 'Privacy', desc: 'Visibility & data controls' },
    { id: 'notifications', icon: Bell, label: 'Notifications', desc: 'Alerts & email preferences' },
    { id: 'subscription', icon: CreditCard, label: 'Subscription', desc: 'Plans, billing & upgrades' },
    { id: 'support', icon: HelpCircle, label: 'Help & Support', desc: 'FAQs, contact, report' },
    { id: 'danger', icon: AlertTriangle, label: 'Manage Account', desc: 'Delete or deactivate' },
  ], []);

  const renderSection = () => {
    switch (activeSection) {
      case 'account':
        return (
          <div className="flex flex-col gap-5">
            <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] p-6 flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] flex items-center justify-center text-white text-2xl font-bold flex-shrink-0">
                {avatarInitials}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[#1A1A1A] text-base">{account.fullName || 'Unknown User'}</p>
                <p className="text-sm text-[#6B7280]">
                  {account.email || 'No email'}
                  {account.phone ? ` · ${account.phone}` : ''}
                </p>
                <p className="text-xs text-[#9CA3AF] mt-0.5">
                  {account.memberSince ? `Member since ${new Date(account.memberSince).toLocaleDateString()}` : 'Member'} · {roleLabel}
                </p>
              </div>
              <button
                onClick={() => navigate('/profile/me/edit')}
                className="px-4 py-2 bg-[#6C5CE715] text-[#6C5CE7] text-sm font-medium rounded-xl hover:bg-[#6C5CE725] transition-colors flex-shrink-0"
              >
                Edit Profile
              </button>
            </div>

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
                    <p className="text-xs text-[#9CA3AF]">Update your password securely</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#D1D5DB]" />
                </button>
              </div>
            </div>
          </div>
        );

      case 'privacy':
        return (
          <div className="flex flex-col gap-5">
            <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E5E7EB]">
                <p className="text-sm font-semibold text-[#1A1A1A]">Profile Visibility</p>
              </div>
              <div className="divide-y divide-[#F3F4F6]">
                {[
                  {
                    label: 'Show My Profile',
                    sub: 'Your profile appears in search results and recommendations',
                    key: 'profileVisible',
                  },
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
                    sub: "Let others know when you've read their messages",
                    key: 'readReceipts',
                  },
                  {
                    label: 'Show Distance',
                    sub: 'Display approximate distance on your profile card',
                    key: 'showDistance',
                  },
                ].map((item) => (
                  <div key={item.key} className="flex items-center gap-4 px-6 py-4">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-[#1A1A1A]">{item.label}</p>
                      <p className="text-xs text-[#9CA3AF] mt-0.5">{item.sub}</p>
                    </div>
                    <Toggle
                      enabled={Boolean(preferences[item.key])}
                      onToggle={item.onToggle ? item.onToggle : () => patchPreferences({ [item.key]: !preferences[item.key] })}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E5E7EB]">
                <p className="text-sm font-semibold text-[#1A1A1A]">Photo Visibility</p>
              </div>
              <div className="px-6 py-4 flex flex-col gap-2">
                <p className="text-xs text-[#9CA3AF] mb-1">Who can see your photos</p>
                {[
                  { val: 'ALL', label: 'Everyone', sub: 'All users can view your photos' },
                  { val: 'MATCHES', label: 'Matches Only', sub: "Only people you've matched with" },
                  { val: 'NONE', label: 'No One', sub: 'Photos hidden from all users' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    onClick={() => setPhotoVisibility(opt.val, opt.label)}
                    className={`flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${
                      preferences.photoVisibility === opt.val ? 'border-[#6C5CE7] bg-[#6C5CE715]' : 'border-[#E5E7EB] hover:bg-[#F8F9FB]'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${preferences.photoVisibility === opt.val ? 'border-[#6C5CE7]' : 'border-[#D1D5DB]'}`}>
                      {preferences.photoVisibility === opt.val && <div className="w-2 h-2 rounded-full bg-[#6C5CE7]" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[#1A1A1A]">{opt.label}</p>
                      <p className="text-xs text-[#9CA3AF]">{opt.sub}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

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
                    <p className="text-xs text-[#9CA3AF]">{blockedUsersCount} users currently blocked</p>
                  </div>
                </div>
                <button
                  onClick={() => void openBlockedList()}
                  className="text-sm text-[#6C5CE7] font-medium hover:underline"
                >
                  View
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E5E7EB]">
                <p className="text-sm font-semibold text-[#1A1A1A]">Reported Users</p>
              </div>
              <div className="px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-[#F59E0B15] rounded-xl flex items-center justify-center">
                    <Flag className="w-4 h-4 text-[#F59E0B]" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#1A1A1A]">Reported Profiles</p>
                    <p className="text-xs text-[#9CA3AF]">{reportedUsersCount} reports submitted</p>
                  </div>
                </div>
                <button
                  onClick={() => void openReportedList()}
                  className="text-sm text-[#6C5CE7] font-medium hover:underline"
                >
                  View
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E5E7EB]">
                <p className="text-sm font-semibold text-[#1A1A1A]">Hidden Users</p>
              </div>
              <div className="px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-[#6B728015] rounded-xl flex items-center justify-center">
                    <EyeOff className="w-4 h-4 text-[#6B7280]" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#1A1A1A]">Hidden Profiles</p>
                    <p className="text-xs text-[#9CA3AF]">{hiddenUsersCount} users hidden by you</p>
                  </div>
                </div>
                <button
                  onClick={() => void openHiddenList()}
                  className="text-sm text-[#6C5CE7] font-medium hover:underline"
                >
                  View
                </button>
              </div>
            </div>
          </div>
        );

      case 'notifications':
        return (
          <div className="flex flex-col gap-5">
            <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E5E7EB]">
                <p className="text-sm font-semibold text-[#1A1A1A]">Browser Push Delivery</p>
              </div>
              <div className="px-6 py-4 flex items-center justify-between gap-4">
                <div className="flex-1">
                  <p className="text-sm font-medium text-[#1A1A1A]">Push when app/browser is closed</p>
                  <p className="text-xs text-[#9CA3AF] mt-0.5">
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
                    onClick={pushState.subscribed ? handleDisablePush : handleEnablePush}
                    disabled={pushBusy}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      pushState.subscribed
                        ? 'border border-[#EF4444] text-[#EF4444] hover:bg-[#FEF2F2]'
                        : 'bg-[#6C5CE7] text-white hover:bg-[#5B4CD6]'
                    } ${pushBusy ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    {pushBusy ? 'Please wait...' : pushState.subscribed ? 'Disable' : 'Enable'}
                  </button>
                ) : null}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E5E7EB]">
                <p className="text-sm font-semibold text-[#1A1A1A]">Push Notifications</p>
              </div>
              <div className="divide-y divide-[#F3F4F6]">
                {[
                  { key: 'notifMatches', label: 'New Matches', sub: 'When someone matches with you' },
                  { key: 'notifMessages', label: 'New Messages', sub: 'When you receive a message' },
                  { key: 'notifProfileViews', label: 'Profile Views', sub: 'When someone views your profile' },
                  { key: 'notifInterests', label: 'Interests Received', sub: 'When someone sends you an interest' },
                  { key: 'notifSounds', label: 'In-App Sounds', sub: 'Play sound for notifications' },
                ].map((item) => (
                  <div key={item.key} className="flex items-center gap-4 px-6 py-4">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-[#1A1A1A]">{item.label}</p>
                      <p className="text-xs text-[#9CA3AF] mt-0.5">{item.sub}</p>
                    </div>
                    <Toggle
                      enabled={Boolean(preferences[item.key])}
                      onToggle={() => void toggleNotificationPreference(item.key)}
                    />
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
                <Toggle
                  enabled={preferences.notifEmailDigest}
                  onToggle={() => patchPreferences({ notifEmailDigest: !preferences.notifEmailDigest })}
                />
              </div>
            </div>
          </div>
        );

      case 'subscription':
        return (
          <div className="flex flex-col gap-5">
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

            <div className="bg-[#F0FDF4] border border-[#86EFAC] rounded-2xl p-4 flex items-start gap-3">
              <Check className="w-4 h-4 text-[#22C55E] flex-shrink-0 mt-0.5" />
              <p className="text-xs text-[#166534] leading-relaxed">
                All plans include a <strong>7-day free trial</strong>. Cancel anytime. No hidden charges.
              </p>
            </div>
          </div>
        );

      case 'support':
        return (
          <div className="flex flex-col gap-5">
            <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E5E7EB]">
                <p className="text-sm font-semibold text-[#1A1A1A]">Help</p>
              </div>
              <div className="divide-y divide-[#F3F4F6]">
                {[
                  { icon: HelpCircle, label: 'FAQs', sub: 'Find answers to common questions', action: () => showToast('FAQ section is coming soon.') },
                  { icon: MessageSquare, label: 'Contact Support', sub: 'Chat with our support team', action: () => window.open('mailto:support@waniconnect.com', '_self') },
                  { icon: Flag, label: 'Report a Problem', sub: 'Tell us about a bug or issue', action: () => window.open('mailto:support@waniconnect.com?subject=Bug%20Report', '_self') },
                ].map(({ icon: Icon, label, sub, action }) => (
                  <button
                    key={label}
                    onClick={action}
                    className="w-full flex items-center gap-4 px-6 py-4 hover:bg-[#F8F9FB] transition-colors text-left"
                  >
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 bg-[#6C5CE715]">
                      <Icon className="w-4 h-4 text-[#6C5CE7]" />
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
                <button onClick={() => navigate('/privacy')} className="w-full flex items-center justify-between px-6 py-3.5 hover:bg-[#F8F9FB] transition-colors">
                  <span className="text-sm text-[#1A1A1A]">Privacy Policy</span>
                  <ChevronRight className="w-4 h-4 text-[#D1D5DB]" />
                </button>
                <button onClick={() => navigate('/terms')} className="w-full flex items-center justify-between px-6 py-3.5 hover:bg-[#F8F9FB] transition-colors">
                  <span className="text-sm text-[#1A1A1A]">Terms of Service</span>
                  <ChevronRight className="w-4 h-4 text-[#D1D5DB]" />
                </button>
              </div>
            </div>
          </div>
        );

      case 'danger':
        return (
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
                    onClick={handlePauseAccount}
                    className="px-3 py-1.5 border border-[#F59E0B] text-[#F59E0B] text-xs font-medium rounded-lg hover:bg-[#F59E0B15] transition-colors flex-shrink-0"
                  >
                    {preferences.accountPaused ? 'Resume' : 'Pause'}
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
                    <AlertTriangle className="w-4 h-4 text-[#EF4444]" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-[#1A1A1A]">Delete Account</p>
                    <p className="text-xs text-[#9CA3AF]">Permanently deactivate your account. This cannot be undone.</p>
                  </div>
                  <button
                    onClick={() => setModal('deleteAccount')}
                    className="px-3 py-1.5 bg-[#EF4444] text-white text-xs font-medium rounded-lg hover:bg-[#DC2626] transition-colors flex-shrink-0"
                  >
                    Delete
                  </button>
                </div>
                <div className="flex items-center gap-4 px-6 py-4">
                  <div className="w-9 h-9 bg-[#22C55E15] rounded-xl flex items-center justify-center flex-shrink-0">
                    <Heart className="w-4 h-4 text-[#22C55E]" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-[#1A1A1A]">Got Married?</p>
                    <p className="text-xs text-[#9CA3AF]">Share basic details so we can celebrate your success story.</p>
                  </div>
                  <button
                    onClick={() => setModal('marriedUpdate')}
                    className="px-3 py-1.5 border border-[#22C55E] text-[#15803D] text-xs font-medium rounded-lg hover:bg-[#F0FDF4] transition-colors flex-shrink-0"
                  >
                    Share
                  </button>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex h-screen bg-[#F8F9FB] overflow-hidden">
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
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
                  {avatarInitials}
                </div>
                <div className="text-left leading-tight">
                  <p className="text-sm font-semibold text-[#1A1A1A]">{account.fullName || 'User'}</p>
                  <p className="text-xs text-[#6B7280]">{roleLabel}</p>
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
                      <p className="text-sm font-semibold text-[#1A1A1A]">{account.fullName || 'User'}</p>
                      <p className="text-xs text-[#6B7280]">{account.email || 'No email'}</p>
                    </div>
                    <div className="py-1">
                      <button
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('/profile/me/view');
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] hover:bg-[#F8F9FB] transition-colors"
                      >
                        <User className="w-4 h-4 text-[#6B7280]" />
                        View Profile
                      </button>
                      <button
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('/settings');
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] hover:bg-[#F8F9FB] transition-colors"
                      >
                        <Settings className="w-4 h-4 text-[#6B7280]" />
                        Settings
                      </button>
                    </div>
                    <div className="border-t border-[#E5E7EB] py-1">
                      <button
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setModal('logout');
                        }}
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

        <div className="flex-1 flex flex-col overflow-hidden">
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
                    ? s.id === 'danger'
                      ? 'bg-[#FEF2F2] text-[#EF4444]'
                      : 'bg-[#6C5CE715] text-[#6C5CE7]'
                    : s.id === 'danger'
                    ? 'text-[#EF4444] hover:bg-[#FEF2F2]'
                    : 'text-[#6B7280] hover:bg-[#F8F9FB]'
                }`}
              >
                <s.icon className="w-3.5 h-3.5" />
                {s.label}
              </button>
            ))}
          </div>

          <div className="flex-1 flex overflow-hidden">
            <div className="hidden md:block w-56 flex-shrink-0 bg-white border-r border-[#E5E7EB] overflow-y-auto py-3">
              {sections.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setActiveSection(s.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                    activeSection === s.id
                      ? 'bg-[#6C5CE715] text-[#6C5CE7]'
                      : 'text-[#6B7280] hover:bg-[#F8F9FB] hover:text-[#1A1A1A]'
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

            <main className="flex-1 overflow-y-auto px-4 pt-4 sm:px-6 sm:pt-6 pb-20 lg:pb-6">
              <AnimatePresence>
                {inlineToast && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="mb-4 flex items-center gap-3 bg-[#F0FDF4] border border-[#86EFAC] text-[#166534] text-sm px-4 py-3 rounded-xl"
                  >
                    <Check className="w-4 h-4 flex-shrink-0" />
                    {inlineToast}
                  </motion.div>
                )}
              </AnimatePresence>

              {loading ? (
                <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 text-sm text-[#6B7280]">Loading settings...</div>
              ) : (
                renderSection()
              )}
            </main>
          </div>
        </div>
      </div>

      <AppNavbar />

      <AnimatePresence>
        {modal === 'logout' && <LogoutModal onConfirm={handleLogout} onClose={() => setModal(null)} />}
        {modal === 'deleteAccount' && (
          <DeleteAccountModal
            onConfirm={handleDeleteAccount}
            onClose={() => setModal(null)}
            deleting={deleting}
          />
        )}
        {modal === 'editProfile' && (
          <EditProfilePanel
            initialValues={account}
            onClose={() => setModal(null)}
            onSave={handleSaveProfile}
            saving={saving}
          />
        )}
        {modal === 'changePassword' && (
          <ChangePasswordPanel
            onClose={() => setModal(null)}
            onSave={handleChangePassword}
            saving={saving}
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
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="bg-white rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm mx-4"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-[#1A1A1A] font-semibold text-base">Unblock this profile?</h3>
                <button
                  onClick={() => {
                    setModal('blockedList');
                    setPendingUnblock(null);
                  }}
                  className="text-[#9CA3AF] hover:text-[#1A1A1A] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-[#6B7280] mb-5 leading-relaxed">
                This will unblock {pendingUnblock?.fullName || 'this profile'} and restore interactions.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setModal('blockedList');
                    setPendingUnblock(null);
                  }}
                  className="flex-1 py-2.5 border border-[#E5E7EB] rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F8F9FB] transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUnblockProfile}
                  className="flex-1 py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors"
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
