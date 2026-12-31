import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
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
  'min-h-[44px] px-4 rounded-xl text-sm font-semibold border border-[#E5E7EB] dark:border-border text-[#6B1428] dark:text-[#E8D5A3] hover:bg-[#FDF8F3] dark:hover:bg-muted transition-colors disabled:opacity-50';
const inputCls =
  'w-full min-h-[44px] px-3 rounded-xl border border-[#E5E7EB] dark:border-border bg-white dark:bg-muted text-sm text-foreground focus:outline-none focus:border-[#6B1428]';

function ContactChangeModal({ open, channel, onClose, initialEmail, initialPhone, initialCountryCode, onUpdated }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState(initialEmail || '');
  const [phoneCountryCode, setPhoneCountryCode] = useState(initialCountryCode || '91');
  const [phoneNational, setPhoneNational] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [emailLinkSent, setEmailLinkSent] = useState(false);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [devOtp, setDevOtp] = useState('');

  useEffect(() => {
    if (!open) return;
    setEmail(initialEmail || '');
    setPhoneCountryCode(initialCountryCode || '91');
    setPhoneNational('');
    setOtpSent(false);
    setEmailLinkSent(false);
    setCode('');
    setDevOtp('');
    setLoading(false);
  }, [open, channel, initialEmail, initialCountryCode]);

  if (!open) return null;

  const isAddingEmail = channel === 'email' && !String(initialEmail || '').trim();
  const title =
    channel === 'email'
      ? t(isAddingEmail
        ? 'settings.contactUpdate.change.addEmailTitle'
        : 'settings.contactUpdate.change.updateEmailTitle')
      : t('settings.contactUpdate.change.updatePhoneTitle');
  const subtitle =
    channel === 'email'
      ? t(isAddingEmail
        ? 'settings.contactUpdate.change.addEmailSubtitle'
        : 'settings.contactUpdate.change.updateEmailSubtitle')
      : t('settings.contactUpdate.change.updatePhoneSubtitle');

  const handleSendEmailLink = async () => {
    setLoading(true);
    try {
      const next = String(email || '').trim().toLowerCase();
      if (!next || !next.includes('@')) {
        toast.error(t('settings.contactUpdate.toast.invalidEmail'));
        return;
      }
      const res = await requestEmailChange(next);
      setEmailLinkSent(true);
      toast.success(res?.message || t('settings.contactUpdate.toast.verificationLinkSentNewEmail'));
      onUpdated?.(res);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || err?.message || t('settings.contactUpdate.toast.sendVerificationEmailFailed'),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSendPhoneOtp = async () => {
    setLoading(true);
    try {
      const national = normalizePhoneDigits(phoneNational);
      const cc = normalizeCountryCodeDigits(phoneCountryCode);
      if (!isValidNationalPhone(national, cc)) {
        toast.error(t('settings.contactUpdate.toast.invalidWhatsAppNumber'));
        return;
      }
      const res = await requestPhoneChange(national, cc);
      setOtpSent(true);
      if (res?.devOtp) {
        setDevOtp(res.devOtp);
        toast(t('settings.contactUpdate.toast.devOtp', { otp: res.devOtp }), {
          position: 'top-center',
          icon: '📱',
          duration: 12000,
        });
      } else {
        toast.success(res?.message || t('settings.contactUpdate.toast.otpSentWhatsApp'));
      }
    } catch (err) {
      toast.error(formatWhatsAppOtpError(err, t('settings.contactUpdate.toast.sendWhatsAppOtpFailed')));
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPhone = async () => {
    setLoading(true);
    try {
      if (!code.trim()) {
        toast.error(t('settings.contactUpdate.toast.enterOtp'));
        return;
      }
      const national = normalizePhoneDigits(phoneNational);
      const cc = normalizeCountryCodeDigits(phoneCountryCode);
      const res = await confirmPhoneChange(national, code.trim(), cc);
      toast.success(res?.message || t('settings.contactUpdate.toast.phoneUpdated'));
      onUpdated?.(res);
      onClose?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || t('settings.contactUpdate.toast.verifyOtpFailed'));
    } finally {
      setLoading(false);
    }
  };

  const emailLinkSentCheck = t('settings.contactUpdate.change.emailLinkSentCheck');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-card shadow-[0_24px_64px_rgba(0,0,0,0.2)] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <h3 className="text-lg font-semibold text-foreground">{title}</h3>
            <p className="text-sm text-[#7A5C20] dark:text-muted-foreground mt-1">{subtitle}</p>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-[#9CA3AF] hover:text-[#1A1A1A] dark:hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          {channel === 'email' ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#374151] dark:text-muted-foreground mb-1.5">
                  {t('settings.contactUpdate.change.newEmailLabel')}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputCls}
                  placeholder={t('settings.contactUpdate.change.emailPlaceholder')}
                  disabled={emailLinkSent}
                />
              </div>
              {emailLinkSent ? (
                <div className="rounded-xl border border-[#E8DDD4] dark:border-border bg-[#FDF8F3] dark:bg-muted px-3.5 py-3 text-sm text-[#7A5C20] dark:text-muted-foreground leading-relaxed">
                  {emailLinkSentCheck ? (
                    <>
                      {emailLinkSentCheck}
                      {' '}
                    </>
                  ) : null}
                  <span className="font-semibold text-foreground break-all">{String(email || '').trim().toLowerCase()}</span>
                  {' '}
                  {t('settings.contactUpdate.change.emailLinkSentFor')}
                  {' '}
                  <span className="font-semibold text-foreground">{t('settings.contactUpdate.verifyEmailPhrase')}</span>
                  {' '}
                  {t('settings.contactUpdate.change.emailLinkSentAfter')}
                </div>
              ) : null}
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                {!emailLinkSent ? (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleSendEmailLink}
                    className={`${btnPrimary} flex-1 inline-flex items-center justify-center gap-1.5`}
                    style={{ background: BRAND }}
                  >
                    <Mail className="w-4 h-4" />
                    {loading ? t('settings.contactUpdate.buttons.sending') : t('settings.contactUpdate.buttons.sendVerificationLink')}
                  </button>
                ) : (
                  <>
                    <button type="button" disabled={loading} onClick={handleSendEmailLink} className={btnGhost}>
                      {t('settings.contactUpdate.buttons.resendLink')}
                    </button>
                    <button type="button" onClick={onClose} className={`${btnPrimary} flex-1`} style={{ background: BRAND }}>
                      {t('settings.contactUpdate.buttons.done')}
                    </button>
                  </>
                )}
              </div>
            </>
          ) : (
            <>
              <div className={otpSent ? 'pointer-events-none opacity-60' : ''}>
                <PhoneInput
                  label={t('settings.contactUpdate.change.newPhoneLabel')}
                  countryCode={phoneCountryCode}
                  nationalNumber={phoneNational}
                  onCountryCodeChange={setPhoneCountryCode}
                  onNationalNumberChange={setPhoneNational}
                />
              </div>
              {otpSent ? (
                <div>
                  <label className="block text-xs font-semibold text-[#374151] dark:text-muted-foreground mb-1.5">
                    {t('settings.contactUpdate.change.enterOtpLabel')}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className={inputCls}
                    placeholder={t('settings.contactUpdate.change.otpPlaceholder')}
                  />
                  {devOtp ? (
                    <p className="mt-1.5 text-xs text-[#B45309]">
                      {t('settings.contactUpdate.change.devOtp', { otp: devOtp })}
                    </p>
                  ) : null}
                </div>
              ) : null}
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                {!otpSent ? (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleSendPhoneOtp}
                    className={`${btnPrimary} flex-1`}
                    style={{ background: BRAND }}
                  >
                    {loading ? t('settings.contactUpdate.buttons.sending') : t('settings.contactUpdate.buttons.sendWhatsAppOtp')}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleConfirmPhone}
                      className={`${btnPrimary} flex-1 inline-flex items-center justify-center gap-1.5`}
                      style={{ background: BRAND }}
                    >
                      <ShieldCheck className="w-4 h-4" />
                      {loading ? t('settings.contactUpdate.buttons.verifying') : t('settings.contactUpdate.buttons.verifyAndUpdate')}
                    </button>
                    <button type="button" disabled={loading} onClick={handleSendPhoneOtp} className={btnGhost}>
                      {t('settings.contactUpdate.buttons.resendOtp')}
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** Verify current email (link) or phone (WhatsApp OTP). */
function ContactVerifyModal({
  open,
  channel,
  onClose,
  currentEmail,
  currentPhoneDisplay,
  onUpdated,
}) {
  const { t } = useTranslation();
  const [otpSent, setOtpSent] = useState(false);
  const [emailLinkSent, setEmailLinkSent] = useState(false);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [devOtp, setDevOtp] = useState('');

  useEffect(() => {
    if (!open) return;
    setOtpSent(false);
    setEmailLinkSent(false);
    setCode('');
    setDevOtp('');
    setLoading(false);
  }, [open, channel]);

  if (!open) return null;

  const isEmail = channel === 'email';
  const title = isEmail
    ? t('settings.contactUpdate.verify.verifyEmailTitle')
    : t('settings.contactUpdate.verify.verifyPhoneTitle');
  const subtitle = isEmail
    ? t('settings.contactUpdate.verify.verifyEmailSubtitle', {
        target: currentEmail || t('settings.contactUpdate.verify.yourEmail'),
      })
    : t('settings.contactUpdate.verify.verifyPhoneSubtitle', {
        target: currentPhoneDisplay || t('settings.contactUpdate.verify.yourPhone'),
      });

  const handleSendEmailLink = async () => {
    setLoading(true);
    try {
      const res = await requestEmailVerify();
      setEmailLinkSent(true);
      toast.success(res?.message || t('settings.contactUpdate.toast.verificationLinkSentEmail'));
      onUpdated?.(res);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || err?.message || t('settings.contactUpdate.toast.sendVerificationEmailFailed'),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSendPhoneOtp = async () => {
    setLoading(true);
    try {
      const res = await requestPhoneVerify();
      setOtpSent(true);
      if (res?.devOtp) {
        setDevOtp(res.devOtp);
        toast(t('settings.contactUpdate.toast.devOtp', { otp: res.devOtp }), {
          position: 'top-center',
          icon: '📱',
          duration: 12000,
        });
      } else {
        toast.success(res?.message || t('settings.contactUpdate.toast.otpSentWhatsApp'));
      }
    } catch (err) {
      toast.error(formatWhatsAppOtpError(err, t('settings.contactUpdate.toast.sendWhatsAppOtpFailed')));
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPhone = async () => {
    setLoading(true);
    try {
      if (!code.trim()) {
        toast.error(t('settings.contactUpdate.toast.enterOtp'));
        return;
      }
      const res = await confirmPhoneVerify(code.trim());
      toast.success(res?.message || t('settings.contactUpdate.toast.phoneVerified'));
      onUpdated?.(res);
      onClose?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || t('settings.contactUpdate.toast.verifyOtpFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-card shadow-[0_24px_64px_rgba(0,0,0,0.2)] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <h3 className="text-lg font-semibold text-foreground">{title}</h3>
            <p className="text-sm text-[#7A5C20] dark:text-muted-foreground mt-1">{subtitle}</p>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-[#9CA3AF] hover:text-[#1A1A1A] dark:hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-[#F8F9FB] dark:bg-muted text-sm text-foreground break-all">
            {isEmail
              ? (currentEmail || t('settings.contactUpdate.verify.noEmailSet'))
              : (currentPhoneDisplay || t('settings.contactUpdate.verify.noPhoneSet'))}
          </div>

          {isEmail ? (
            <>
              {emailLinkSent ? (
                <div className="rounded-xl border border-[#E8DDD4] dark:border-border bg-[#FDF8F3] dark:bg-muted px-3.5 py-3 text-sm text-[#7A5C20] dark:text-muted-foreground leading-relaxed">
                  {t('settings.contactUpdate.verify.emailLinkSentOpen')}
                  {' '}
                  <span className="font-semibold text-foreground">{t('settings.contactUpdate.verifyEmailPhrase')}</span>
                  {' '}
                  {t('settings.contactUpdate.verify.emailLinkSentAfter')}
                </div>
              ) : null}
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                {!emailLinkSent ? (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleSendEmailLink}
                    className={`${btnPrimary} flex-1 inline-flex items-center justify-center gap-1.5`}
                    style={{ background: BRAND }}
                  >
                    <Mail className="w-4 h-4" />
                    {loading ? t('settings.contactUpdate.buttons.sending') : t('settings.contactUpdate.buttons.sendVerificationLink')}
                  </button>
                ) : (
                  <>
                    <button type="button" disabled={loading} onClick={handleSendEmailLink} className={btnGhost}>
                      {t('settings.contactUpdate.buttons.resendLink')}
                    </button>
                    <button type="button" onClick={onClose} className={`${btnPrimary} flex-1`} style={{ background: BRAND }}>
                      {t('settings.contactUpdate.buttons.done')}
                    </button>
                  </>
                )}
              </div>
            </>
          ) : (
            <>
              {otpSent ? (
                <div>
                  <label className="block text-xs font-semibold text-[#374151] dark:text-muted-foreground mb-1.5">
                    {t('settings.contactUpdate.change.enterOtpLabel')}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className={inputCls}
                    placeholder={t('settings.contactUpdate.change.otpPlaceholder')}
                    autoFocus
                  />
                  {devOtp ? (
                    <p className="mt-1.5 text-xs text-[#B45309]">
                      {t('settings.contactUpdate.change.devOtp', { otp: devOtp })}
                    </p>
                  ) : null}
                </div>
              ) : null}
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                {!otpSent ? (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleSendPhoneOtp}
                    className={`${btnPrimary} flex-1 inline-flex items-center justify-center gap-1.5`}
                    style={{ background: BRAND }}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {loading ? t('settings.contactUpdate.buttons.sending') : t('settings.contactUpdate.buttons.sendWhatsAppOtp')}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleConfirmPhone}
                      className={`${btnPrimary} flex-1 inline-flex items-center justify-center gap-1.5`}
                      style={{ background: BRAND }}
                    >
                      <ShieldCheck className="w-4 h-4" />
                      {loading
                        ? t('settings.contactUpdate.buttons.verifying')
                        : t('settings.contactUpdate.verify.confirmVerification')}
                    </button>
                    <button type="button" disabled={loading} onClick={handleSendPhoneOtp} className={btnGhost}>
                      {t('settings.contactUpdate.buttons.resendOtp')}
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Shared contact card for Preview Profile / Edit Profile / Account settings.
 * Email uses verify-link; phone uses WhatsApp OTP.
 */
export function ContactUpdateCard({
  email,
  phone,
  phoneCountryCode,
  emailVerified = false,
  phoneVerified = false,
  onUpdated,
  compact = false,
  variant = 'card',
}) {
  const { t } = useTranslation();
  const [changeModal, setChangeModal] = useState(null); // 'email' | 'phone' | null
  const [verifyModal, setVerifyModal] = useState(null); // 'email' | 'phone' | null

  const displayPhone = useMemo(() => {
    const cc = normalizeCountryCodeDigits(phoneCountryCode || '91');
    const national = normalizePhoneDigits(phone);
    if (!national) return '';
    if (String(phone || '').startsWith(cc) && String(phone).length > cc.length + 5) {
      const parsed = parseStoredPhone(phone, cc);
      return formatPhoneDisplay(parsed.countryCode, parsed.national);
    }
    return formatPhoneDisplay(cc, national);
  }, [phone, phoneCountryCode]);

  const canVerifyEmail = Boolean(email) && !emailVerified;
  const canVerifyPhone = Boolean(normalizePhoneDigits(phone)) && !phoneVerified;
  const settingsVariant = variant === 'settings';

  return (
    <>
      {settingsVariant ? (
        <>
          <div className="wani-settings-row" data-settings-focus="email">
            <span className="wani-settings-icon" style={{ background: '#2F6FAD', color: '#fff' }} aria-hidden="true">
              <Mail className="w-[15px] h-[15px]" strokeWidth={2.35} />
            </span>
            <span className="wani-settings-row-copy">
              <span className="wani-settings-row-label">{t('settings.contactUpdate.emailLabel')}</span>
              <span className="wani-settings-row-sub">{email || t('settings.contactUpdate.notSet')}</span>
            </span>
            <span className="wani-settings-row-value">
              {emailVerified ? t('settings.contactUpdate.verified') : t('settings.contactUpdate.notVerified')}
            </span>
          </div>
          <div className="px-4 pb-3 flex flex-wrap gap-2">
            {canVerifyEmail ? (
              <button type="button" onClick={() => setVerifyModal('email')} className={btnGhost}>
                {t('settings.contactUpdate.verifyEmail')}
              </button>
            ) : null}
            <button type="button" onClick={() => setChangeModal('email')} className={btnGhost}>
              {t(email ? 'settings.contactUpdate.changeEmail' : 'settings.contactUpdate.addEmail')}
            </button>
          </div>
          <div className="wani-settings-row" data-settings-focus="phone">
            <span className="wani-settings-icon" style={{ background: '#2F8A4E', color: '#fff' }} aria-hidden="true">
              <Phone className="w-[15px] h-[15px]" strokeWidth={2.35} />
            </span>
            <span className="wani-settings-row-copy">
              <span className="wani-settings-row-label">{t('settings.contactUpdate.phoneLabel')}</span>
              <span className="wani-settings-row-sub">{displayPhone || t('settings.contactUpdate.notSet')}</span>
            </span>
            <span className="wani-settings-row-value">
              {phoneVerified ? t('settings.contactUpdate.whatsappVerified') : t('settings.contactUpdate.notVerified')}
            </span>
          </div>
          <div className="px-4 pb-3 flex flex-wrap gap-2">
            {canVerifyPhone ? (
              <button type="button" onClick={() => setVerifyModal('phone')} className={btnGhost}>
                {t('settings.contactUpdate.verifyPhone')}
              </button>
            ) : null}
            <button type="button" onClick={() => setChangeModal('phone')} className={btnGhost}>
              {t('settings.contactUpdate.changePhone')}
            </button>
          </div>
        </>
      ) : (
      <div className={`bg-card rounded-2xl ${compact ? 'p-4' : 'p-5 sm:p-6'} shadow-[0_4px_24px_rgba(0,0,0,0.06)] border border-transparent dark:border-border`}>
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm sm:text-base font-semibold text-foreground">
              {t('settings.contactUpdate.cardTitle')}
            </h3>
            <p className="text-xs sm:text-sm text-[#7A5C20] dark:text-muted-foreground mt-0.5">
              {t('settings.contactUpdate.cardSubtitle')}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 p-3 rounded-xl bg-[#F8F9FB] dark:bg-muted">
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <Mail className="w-4 h-4 mt-0.5 text-[#6B1428] dark:text-[#E8D5A3] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-[#7A5C20] dark:text-muted-foreground">{t('settings.contactUpdate.emailLabel')}</p>
                <p className="text-sm font-medium text-foreground break-all">
                  {email || t('settings.contactUpdate.notSet')}
                </p>
                {emailVerified ? (
                  <span className="inline-flex items-center gap-1 mt-1 text-xs font-medium text-[#16A34A]">
                    <CheckCircle className="w-3 h-3" /> {t('settings.contactUpdate.verified')}
                  </span>
                ) : (
                  <span className="inline-flex mt-1 text-xs font-medium text-[#B45309]">{t('settings.contactUpdate.notVerified')}</span>
                )}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 shrink-0">
              {canVerifyEmail ? (
                <button type="button" onClick={() => setVerifyModal('email')} className={btnGhost}>
                  {t('settings.contactUpdate.verifyEmail')}
                </button>
              ) : null}
              <button type="button" onClick={() => setChangeModal('email')} className={btnGhost}>
                {t(email
                  ? 'settings.contactUpdate.changeEmail'
                  : 'settings.contactUpdate.addEmail')}
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 p-3 rounded-xl bg-[#F8F9FB] dark:bg-muted">
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <Phone className="w-4 h-4 mt-0.5 text-[#6B1428] dark:text-[#E8D5A3] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-[#7A5C20] dark:text-muted-foreground">{t('settings.contactUpdate.phoneLabel')}</p>
                <p className="text-sm font-medium text-foreground">
                  {displayPhone || t('settings.contactUpdate.notSet')}
                </p>
                {phoneVerified ? (
                  <span className="inline-flex items-center gap-1 mt-1 text-xs font-medium text-[#16A34A]">
                    <CheckCircle className="w-3 h-3" /> {t('settings.contactUpdate.whatsappVerified')}
                  </span>
                ) : (
                  <span className="inline-flex mt-1 text-xs font-medium text-[#B45309]">{t('settings.contactUpdate.notVerified')}</span>
                )}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 shrink-0">
              {canVerifyPhone ? (
                <button type="button" onClick={() => setVerifyModal('phone')} className={btnGhost}>
                  {t('settings.contactUpdate.verifyPhone')}
                </button>
              ) : null}
              <button type="button" onClick={() => setChangeModal('phone')} className={btnGhost}>
                {t('settings.contactUpdate.changePhone')}
              </button>
            </div>
          </div>
        </div>
      </div>
      )}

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
