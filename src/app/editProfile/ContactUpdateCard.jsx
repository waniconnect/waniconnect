import { useEffect, useMemo, useState } from 'react';
import { CheckCircle, Mail, Phone, ShieldCheck, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { isValidNationalPhone, PhoneInput } from '../components/PhoneInput';
import {
  formatPhoneDisplay,
  normalizeCountryCodeDigits,
  normalizePhoneDigits,
  parseStoredPhone,
} from '../utils/phoneData';
import { formatWhatsAppOtpError } from '../utils/whatsappOtpErrors';
import {
  confirmEmailChange,
  confirmEmailVerify,
  confirmPhoneChange,
  confirmPhoneVerify,
  requestEmailChange,
  requestEmailVerify,
  requestPhoneChange,
  requestPhoneVerify,
} from '../../services/settingsService';

const BRAND = '#6B1428';
const btnPrimary =
  'min-h-[44px] px-4 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed';
const btnGhost =
  'min-h-[44px] px-4 rounded-xl text-sm font-semibold border border-[#E5E7EB] dark:border-[#2d3148] text-[#6B1428] dark:text-[#E8D5A3] hover:bg-[#FDF8F3] dark:hover:bg-[#252a3f] transition-colors disabled:opacity-50';
const inputCls =
  'w-full min-h-[44px] px-3 rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] bg-white dark:bg-[#252a3f] text-sm text-[#1A1A1A] dark:text-[#e8e9f3] focus:outline-none focus:border-[#6B1428]';

function ContactChangeModal({ open, channel, onClose, initialEmail, initialPhone, initialCountryCode, onUpdated }) {
  const [email, setEmail] = useState(initialEmail || '');
  const [phoneCountryCode, setPhoneCountryCode] = useState(initialCountryCode || '91');
  const [phoneNational, setPhoneNational] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [devOtp, setDevOtp] = useState('');

  useEffect(() => {
    if (!open) return;
    setEmail(initialEmail || '');
    setPhoneCountryCode(initialCountryCode || '91');
    setPhoneNational('');
    setOtpSent(false);
    setCode('');
    setDevOtp('');
    setLoading(false);
  }, [open, channel, initialEmail, initialCountryCode]);

  if (!open) return null;

  const title = channel === 'email' ? 'Update email' : 'Update phone number';
  const subtitle =
    channel === 'email'
      ? 'We will send an OTP to the new email. Your email updates only after verification.'
      : 'We will send a WhatsApp OTP to the new number. Your phone updates only after verification.';

  const handleSendOtp = async () => {
    setLoading(true);
    try {
      if (channel === 'email') {
        const next = String(email || '').trim().toLowerCase();
        if (!next || !next.includes('@')) {
          toast.error('Enter a valid email address');
          return;
        }
        const res = await requestEmailChange(next);
        setOtpSent(true);
        toast.success(res?.message || 'OTP sent to your new email');
      } else {
        const national = normalizePhoneDigits(phoneNational);
        const cc = normalizeCountryCodeDigits(phoneCountryCode);
        if (!isValidNationalPhone(national, cc)) {
          toast.error('Enter a valid WhatsApp number for the selected country');
          return;
        }
        const res = await requestPhoneChange(national, cc);
        setOtpSent(true);
        if (res?.devOtp) {
          setDevOtp(res.devOtp);
          toast(`Dev OTP (WhatsApp not enabled): ${res.devOtp}`, {
            position: 'top-center',
            icon: '📱',
            duration: 12000,
          });
        } else {
          toast.success(res?.message || 'OTP sent via WhatsApp');
        }
      }
    } catch (err) {
      toast.error(
        channel === 'email'
          ? (err?.response?.data?.message || err?.message || 'Could not send OTP')
          : formatWhatsAppOtpError(err, 'Could not send WhatsApp OTP'),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    setLoading(true);
    try {
      if (!code.trim()) {
        toast.error('Enter the OTP');
        return;
      }
      if (channel === 'email') {
        const next = String(email || '').trim().toLowerCase();
        const res = await confirmEmailChange(next, code.trim());
        toast.success(res?.message || 'Email updated');
        onUpdated?.(res);
        onClose?.();
      } else {
        const national = normalizePhoneDigits(phoneNational);
        const cc = normalizeCountryCodeDigits(phoneCountryCode);
        const res = await confirmPhoneChange(national, code.trim(), cc);
        toast.success(res?.message || 'Phone updated');
        onUpdated?.(res);
        onClose?.();
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Could not verify OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1c1f2e] shadow-[0_24px_64px_rgba(0,0,0,0.2)] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <h3 className="text-lg font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">{title}</h3>
            <p className="text-sm text-[#7A5C20] dark:text-[#8b8fa8] mt-1">{subtitle}</p>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-[#9CA3AF] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          {channel === 'email' ? (
            <div>
              <label className="block text-xs font-semibold text-[#374151] dark:text-[#9CA3AF] mb-1.5">New email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputCls}
                placeholder="you@example.com"
                disabled={otpSent}
              />
            </div>
          ) : (
            <div>
              <div className={otpSent ? 'pointer-events-none opacity-60' : ''}>
                <PhoneInput
                  label="New phone number"
                  countryCode={phoneCountryCode}
                  nationalNumber={phoneNational}
                  onCountryCodeChange={setPhoneCountryCode}
                  onNationalNumberChange={setPhoneNational}
                />
              </div>
            </div>
          )}

          {otpSent && (
            <div>
              <label className="block text-xs font-semibold text-[#374151] dark:text-[#9CA3AF] mb-1.5">Enter OTP</label>
              <input
                type="text"
                inputMode="numeric"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className={inputCls}
                placeholder="6-digit code"
              />
              {devOtp && (
                <p className="mt-1.5 text-xs text-[#B45309]">Dev OTP: {devOtp}</p>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            {!otpSent ? (
              <button
                type="button"
                disabled={loading}
                onClick={handleSendOtp}
                className={`${btnPrimary} flex-1`}
                style={{ background: BRAND }}
              >
                {loading ? 'Sending…' : channel === 'email' ? 'Send email OTP' : 'Send WhatsApp OTP'}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleConfirm}
                  className={`${btnPrimary} flex-1 inline-flex items-center justify-center gap-1.5`}
                  style={{ background: BRAND }}
                >
                  <ShieldCheck className="w-4 h-4" />
                  {loading ? 'Verifying…' : 'Verify & update'}
                </button>
                <button type="button" disabled={loading} onClick={handleSendOtp} className={btnGhost}>
                  Resend OTP
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** OTP flow to verify the account's current email or phone (no contact change). */
function ContactVerifyModal({
  open,
  channel,
  onClose,
  currentEmail,
  currentPhoneDisplay,
  onUpdated,
}) {
  const [otpSent, setOtpSent] = useState(false);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [devOtp, setDevOtp] = useState('');

  useEffect(() => {
    if (!open) return;
    setOtpSent(false);
    setCode('');
    setDevOtp('');
    setLoading(false);
  }, [open, channel]);

  if (!open) return null;

  const isEmail = channel === 'email';
  const title = isEmail ? 'Verify email' : 'Verify phone number';
  const subtitle = isEmail
    ? `We will send an OTP to ${currentEmail || 'your email'}.`
    : `We will send a WhatsApp OTP to ${currentPhoneDisplay || 'your phone'}.`;

  const handleSendOtp = async () => {
    setLoading(true);
    try {
      if (isEmail) {
        const res = await requestEmailVerify();
        setOtpSent(true);
        toast.success(res?.message || 'OTP sent to your email');
      } else {
        const res = await requestPhoneVerify();
        setOtpSent(true);
        if (res?.devOtp) {
          setDevOtp(res.devOtp);
          toast(`Dev OTP (WhatsApp not enabled): ${res.devOtp}`, {
            position: 'top-center',
            icon: '📱',
            duration: 12000,
          });
        } else {
          toast.success(res?.message || 'OTP sent via WhatsApp');
        }
      }
    } catch (err) {
      toast.error(
        channel === 'email'
          ? (err?.response?.data?.message || err?.message || 'Could not send OTP')
          : formatWhatsAppOtpError(err, 'Could not send WhatsApp OTP'),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    setLoading(true);
    try {
      if (!code.trim()) {
        toast.error('Enter the OTP');
        return;
      }
      const res = isEmail
        ? await confirmEmailVerify(code.trim())
        : await confirmPhoneVerify(code.trim());
      toast.success(res?.message || (isEmail ? 'Email verified' : 'Phone verified'));
      onUpdated?.(res);
      onClose?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Could not verify OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1c1f2e] shadow-[0_24px_64px_rgba(0,0,0,0.2)] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <h3 className="text-lg font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">{title}</h3>
            <p className="text-sm text-[#7A5C20] dark:text-[#8b8fa8] mt-1">{subtitle}</p>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-[#9CA3AF] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-[#F8F9FB] dark:bg-[#252a3f] text-sm text-[#1A1A1A] dark:text-[#e8e9f3] break-all">
            {isEmail ? (currentEmail || 'No email set') : (currentPhoneDisplay || 'No phone set')}
          </div>

          {otpSent && (
            <div>
              <label className="block text-xs font-semibold text-[#374151] dark:text-[#9CA3AF] mb-1.5">Enter OTP</label>
              <input
                type="text"
                inputMode="numeric"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className={inputCls}
                placeholder="6-digit code"
                autoFocus
              />
              {devOtp && (
                <p className="mt-1.5 text-xs text-[#B45309]">Dev OTP: {devOtp}</p>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            {!otpSent ? (
              <button
                type="button"
                disabled={loading}
                onClick={handleSendOtp}
                className={`${btnPrimary} flex-1 inline-flex items-center justify-center gap-1.5`}
                style={{ background: BRAND }}
              >
                <ShieldCheck className="w-4 h-4" />
                {loading ? 'Sending…' : isEmail ? 'Send email OTP' : 'Send WhatsApp OTP'}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleConfirm}
                  className={`${btnPrimary} flex-1 inline-flex items-center justify-center gap-1.5`}
                  style={{ background: BRAND }}
                >
                  <ShieldCheck className="w-4 h-4" />
                  {loading ? 'Verifying…' : 'Confirm verification'}
                </button>
                <button type="button" disabled={loading} onClick={handleSendOtp} className={btnGhost}>
                  Resend OTP
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Shared contact card for Preview Profile / Edit Profile.
 * Email & phone can be verified in place, or changed via OTP re-verification.
 */
export function ContactUpdateCard({
  email,
  phone,
  phoneCountryCode,
  emailVerified = false,
  phoneVerified = false,
  onUpdated,
  compact = false,
}) {
  const [changeModal, setChangeModal] = useState(null); // 'email' | 'phone' | null
  const [verifyModal, setVerifyModal] = useState(null); // 'email' | 'phone' | null

  const displayPhone = useMemo(() => {
    const cc = normalizeCountryCodeDigits(phoneCountryCode || '91');
    const national = normalizePhoneDigits(phone);
    if (!national) return 'Not set';
    if (String(phone || '').startsWith(cc) && String(phone).length > cc.length + 5) {
      const parsed = parseStoredPhone(phone, cc);
      return formatPhoneDisplay(parsed.countryCode, parsed.national);
    }
    return formatPhoneDisplay(cc, national);
  }, [phone, phoneCountryCode]);

  const canVerifyEmail = Boolean(email) && !emailVerified;
  const canVerifyPhone = Boolean(normalizePhoneDigits(phone)) && !phoneVerified;

  return (
    <>
      <div className={`bg-white dark:bg-[#1c1f2e] rounded-2xl ${compact ? 'p-4' : 'p-5 sm:p-6'} shadow-[0_4px_24px_rgba(0,0,0,0.06)] border border-transparent dark:border-[#2d3148]`}>
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm sm:text-base font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">
              Contact details
            </h3>
            <p className="text-xs sm:text-sm text-[#7A5C20] dark:text-[#8b8fa8] mt-0.5">
              Verify your current email or phone with OTP, or change them anytime
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 p-3 rounded-xl bg-[#F8F9FB] dark:bg-[#252a3f]">
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <Mail className="w-4 h-4 mt-0.5 text-[#6B1428] dark:text-[#E8D5A3] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-[#7A5C20] dark:text-[#8b8fa8]">Email</p>
                <p className="text-sm font-medium text-[#1A1A1A] dark:text-[#e8e9f3] break-all">
                  {email || 'Not set'}
                </p>
                {emailVerified ? (
                  <span className="inline-flex items-center gap-1 mt-1 text-xs font-medium text-[#16A34A]">
                    <CheckCircle className="w-3 h-3" /> Verified
                  </span>
                ) : (
                  <span className="inline-flex mt-1 text-xs font-medium text-[#B45309]">Not verified</span>
                )}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 shrink-0">
              {canVerifyEmail ? (
                <button type="button" onClick={() => setVerifyModal('email')} className={btnGhost}>
                  Verify email
                </button>
              ) : null}
              <button type="button" onClick={() => setChangeModal('email')} className={btnGhost}>
                Change email
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 p-3 rounded-xl bg-[#F8F9FB] dark:bg-[#252a3f]">
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <Phone className="w-4 h-4 mt-0.5 text-[#6B1428] dark:text-[#E8D5A3] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-[#7A5C20] dark:text-[#8b8fa8]">Phone</p>
                <p className="text-sm font-medium text-[#1A1A1A] dark:text-[#e8e9f3]">
                  {displayPhone}
                </p>
                {phoneVerified ? (
                  <span className="inline-flex items-center gap-1 mt-1 text-xs font-medium text-[#16A34A]">
                    <CheckCircle className="w-3 h-3" /> WhatsApp verified
                  </span>
                ) : (
                  <span className="inline-flex mt-1 text-xs font-medium text-[#B45309]">Not verified</span>
                )}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 shrink-0">
              {canVerifyPhone ? (
                <button type="button" onClick={() => setVerifyModal('phone')} className={btnGhost}>
                  Verify phone
                </button>
              ) : null}
              <button type="button" onClick={() => setChangeModal('phone')} className={btnGhost}>
                Change phone
              </button>
            </div>
          </div>
        </div>
      </div>

      <ContactChangeModal
        open={Boolean(changeModal)}
        channel={changeModal}
        onClose={() => setChangeModal(null)}
        initialEmail={email || ''}
        initialPhone={phone || ''}
        initialCountryCode={phoneCountryCode || '91'}
        onUpdated={onUpdated}
      />

      <ContactVerifyModal
        open={Boolean(verifyModal)}
        channel={verifyModal}
        onClose={() => setVerifyModal(null)}
        currentEmail={email || ''}
        currentPhoneDisplay={displayPhone}
        onUpdated={onUpdated}
      />
    </>
  );
}
