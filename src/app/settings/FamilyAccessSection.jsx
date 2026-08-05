import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Check,
  HeartHandshake,
  UserPlus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { PhoneInput, isValidNationalPhone } from '../components/PhoneInput';
import {
  cancelCreatorInvite,
  getFamilyAccess,
  inviteCreator,
  removeCreator,
} from '../../services/inviteService';

const FAMILY_CREATOR_RELATION_OPTIONS = ['Father', 'Mother', 'Brother', 'Sister', 'Other'];

const BRAND_MAROON = '#6B1428';
const BRAND_MAROON_LIGHT = '#8B2540';
const PRIMARY_BTN_GRADIENT = `linear-gradient(135deg, ${BRAND_MAROON}, ${BRAND_MAROON_LIGHT})`;

const shellBorder = 'border-[#E8DDD4] dark:border-border';
const surfaceCard = `bg-card border ${shellBorder}`;
const textHeading = 'text-[#4A0D1C] dark:text-foreground';
const textBody = 'text-[#5C4638] dark:text-muted-foreground';
const textMuted = 'text-muted-foreground';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const brandTint = 'bg-[#6B142812] dark:bg-[#E8D5A325]';
const hoverRow = 'hover:bg-[#FDF8F3] dark:hover:bg-muted';
const focusRing =
  'focus:outline-none focus:ring-2 focus:ring-[#6B1428]/25 dark:focus:ring-[#E8D5A3]/30 focus:border-[#6B1428] dark:focus:border-[#E8D5A3]';
const bone = 'animate-pulse bg-[#E8DDD4] dark:bg-elevated';
const boneSoft = 'animate-pulse bg-[#F0E7DE] dark:bg-muted';

function relationDisplayLabel(relation, t) {
  const rel = String(relation || '').trim();
  if (!rel) return t('settings.family.relationFallback');
  if (FAMILY_CREATOR_RELATION_OPTIONS.includes(rel)) {
    return t(`settings.family.relations.${rel}`);
  }
  return rel;
}

function FamilySkeleton() {
  const { t } = useTranslation();
  return (
    <div className="space-y-5" role="status" aria-busy="true" aria-label={t('settings.family.loading')}>
      <div className={`${surfaceCard} rounded-[24px] overflow-hidden px-5 py-6 space-y-4`}>
        <div className={`h-12 w-12 rounded-2xl ${bone}`} />
        <div className={`h-5 w-48 rounded-md ${bone}`} />
        <div className={`h-4 w-full rounded-md ${boneSoft}`} />
        <div className={`h-4 w-[85%] rounded-md ${boneSoft}`} />
      </div>
      <div className={`${surfaceCard} rounded-[24px] overflow-hidden px-5 py-6 space-y-3`}>
        <div className={`h-11 w-full rounded-2xl ${boneSoft}`} />
        <div className={`h-11 w-full rounded-2xl ${boneSoft}`} />
        <div className={`h-12 w-full rounded-2xl ${bone}`} />
      </div>
    </div>
  );
}

function CompactHelpNote({ title, children }) {
  return (
    <div className={`rounded-2xl border ${shellBorder} bg-[#FDF8F3] dark:bg-muted px-4 py-3.5`}>
      <div className="flex items-start gap-2.5">
        <HeartHandshake className={`w-4 h-4 mt-0.5 shrink-0 ${textBrand}`} strokeWidth={2.25} />
        <div className="min-w-0 space-y-1">
          <p className={`text-sm font-semibold ${textHeading}`}>{title}</p>
          <div className={`text-sm ${textBody} leading-relaxed`}>{children}</div>
        </div>
      </div>
    </div>
  );
}

function BenefitList() {
  const { t } = useTranslation();
  const items = [
    t('settings.family.benefit1'),
    t('settings.family.benefit2'),
    t('settings.family.benefit3'),
  ];

  return (
    <ul className="space-y-1.5">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2">
          <Check className={`w-3.5 h-3.5 mt-1 shrink-0 ${textBrand}`} strokeWidth={2.5} />
          <span>{item}</span>
        </li>
      ))}
    </ul>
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

function initialsFromName(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'F';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0].slice(0, 1)}${parts[1].slice(0, 1)}`.toUpperCase();
}

export function FamilyAccessSection({ showToast }) {
  const { t } = useTranslation();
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
      toast.error(err?.response?.data?.message || t('settings.family.loadFailed'));
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const handleInvite = async () => {
    if (!relation) {
      toast.error(t('settings.family.chooseRelation'));
      return;
    }
    if (relation === 'Other' && !String(relationOther || '').trim()) {
      toast.error(t('settings.family.tellRelation'));
      return;
    }
    if (!inviteEmail.trim() || !inviteEmail.includes('@')) {
      toast.error(t('settings.family.validEmail'));
      return;
    }
    if (!isValidNationalPhone(invitePhone, phoneCountryCode)) {
      toast.error(t('settings.family.validWhatsapp'));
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
      showToast?.(t('settings.family.inviteSent'));
      toast.success(t('settings.family.inviteSentToast'));
      setRelation('');
      setRelationOther('');
      setInviteEmail('');
      setInvitePhone('');
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.message || t('settings.family.inviteFailed'));
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    setBusy(true);
    try {
      await cancelCreatorInvite();
      showToast?.(t('settings.family.inviteCancelled'));
      toast.success(t('settings.family.inviteCancelledToast'));
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.message || t('settings.family.cancelFailed'));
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
      showToast?.(t('settings.family.inviteResent'));
      toast.success(t('settings.family.inviteResentToast'));
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.message || t('settings.family.resendFailed'));
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    setBusy(true);
    try {
      await removeCreator();
      setConfirmRemove(false);
      showToast?.(t('settings.family.managerRemoved'));
      toast.success(t('settings.family.managerRemovedToast'));
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.message || t('settings.family.removeFailed'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <FamilySkeleton />;
  }

  if (data?.creator) {
    const name = data.creator.fullName || t('settings.family.managerFallback');
    const relationLabel = relationDisplayLabel(data.creator.relation, t);

    return (
      <div className="space-y-5">
        <section className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
          <div className="px-5 py-6 sm:px-6 space-y-5">
            <div className="flex items-center gap-4">
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center text-white text-lg font-bold shrink-0"
                style={{ background: PRIMARY_BTN_GRADIENT }}
              >
                {initialsFromName(name)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className={`text-lg font-bold ${textHeading} truncate`}>{name}</p>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${brandTint} ${textBrand}`}>
                    <Check className="w-3.5 h-3.5" />
                    {t('settings.family.active')}
                  </span>
                </div>
                <p className={`text-[0.9375rem] ${textBody} mt-1`}>{relationLabel}</p>
                {data.creator.email ? (
                  <p className={`text-sm ${textMuted} mt-1 break-all`}>{data.creator.email}</p>
                ) : null}
              </div>
            </div>

            <div className={`rounded-2xl ${brandTint} px-4 py-3.5`}>
              <p className={`text-sm ${textBody} leading-relaxed`}>
                {t('settings.family.activeHelp')}
              </p>
            </div>
          </div>

          <div className={`px-5 sm:px-6 py-5 border-t ${shellBorder}`}>
            {!confirmRemove ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmRemove(true)}
                className="w-full min-h-12 rounded-2xl text-[0.9375rem] font-semibold text-[#B91C1C] border border-[#FECACA] dark:border-[#7f1d1d] bg-[#FEF2F2] dark:bg-[#3a1f1f] disabled:opacity-50"
              >
                {t('settings.family.removeAccess')}
              </button>
            ) : (
              <div className="space-y-4">
                <p className={`text-[0.9375rem] text-[#991B1B] dark:text-[#FCA5A5] leading-relaxed`}>
                  {t('settings.family.removeWarning')}
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmRemove(false)}
                    className={`min-h-12 rounded-2xl border ${shellBorder} bg-card text-[0.9375rem] font-semibold ${textHeading}`}
                  >
                    {t('settings.family.keepThem')}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleRemove}
                    className="min-h-12 rounded-2xl text-[0.9375rem] font-semibold text-white bg-[#EF4444] disabled:opacity-50"
                  >
                    {busy ? t('settings.family.removing') : t('settings.family.yesRemove')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        <CompactHelpNote title={t('settings.family.controlTitle')}>
          {t('settings.family.controlBody')}
        </CompactHelpNote>
      </div>
    );
  }

  if (data?.pendingInvite) {
    return (
      <div className="space-y-5">
        <section className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
          <div className="px-5 py-6 sm:px-6 space-y-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-[#FEF3C7] dark:bg-[#3f2e15] text-[#92400E] dark:text-[#FCD34D]">
                {t('settings.family.pending')}
              </span>
              <p className={`text-[0.9375rem] font-semibold ${textHeading}`}>
                {relationDisplayLabel(data.pendingInvite.creatorRelation, t)}
              </p>
            </div>

            <div className={`rounded-2xl border ${shellBorder} bg-[#FDF8F3] dark:bg-muted divide-y divide-[#E8DDD4] dark:divide-border`}>
              <div className="px-4 py-3.5">
                <p className={`text-xs font-semibold uppercase tracking-wide ${textMuted}`}>{t('settings.family.whatsappInvite')}</p>
                <p className={`text-[0.9375rem] ${textHeading} mt-1`}>
                  {maskInvitePhone(
                    data.pendingInvite.invitePhone,
                    data.pendingInvite.invitePhoneCountryCode,
                  )}
                </p>
              </div>
              <div className="px-4 py-3.5">
                <p className={`text-xs font-semibold uppercase tracking-wide ${textMuted}`}>{t('settings.family.loginEmail')}</p>
                <p className={`text-[0.9375rem] ${textHeading} mt-1 break-all`}>
                  {maskInviteEmail(data.pendingInvite.inviteEmail)}
                </p>
              </div>
            </div>

            <p className={`text-sm ${textBody} leading-relaxed`}>
              {t('settings.family.pendingHelp')}
            </p>
          </div>

          <div className={`px-5 sm:px-6 py-5 border-t ${shellBorder} grid grid-cols-1 sm:grid-cols-2 gap-3`}>
            <button
              type="button"
              disabled={busy}
              onClick={handleResend}
              className="min-h-12 rounded-2xl text-[0.9375rem] font-semibold text-white disabled:opacity-50"
              style={{ background: PRIMARY_BTN_GRADIENT }}
            >
              {busy ? t('settings.family.sending') : t('settings.family.resendInvite')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleCancel}
              className="min-h-12 rounded-2xl text-[0.9375rem] font-semibold text-[#B91C1C] border border-[#FECACA] dark:border-[#7f1d1d] bg-[#FEF2F2] dark:bg-[#3a1f1f] disabled:opacity-50"
            >
              {t('settings.family.cancelInvite')}
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (!data?.canInvite) {
    return (
      <div className="space-y-5">
        <section className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none px-5 py-6 space-y-3`}>
          <p className={`text-base font-bold ${textHeading}`}>{t('settings.family.unavailableTitle')}</p>
          <p className={`text-[0.9375rem] ${textBody} leading-relaxed`}>
            {t('settings.family.unavailableBody')}
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
        <div className="px-5 py-6 sm:px-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl ${brandTint} flex items-center justify-center shrink-0`}>
              <UserPlus className={`w-5 h-5 ${textBrand}`} strokeWidth={2.25} />
            </div>
            <div>
              <p className={`text-base font-bold ${textHeading}`}>{t('settings.family.sendInviteTitle')}</p>
              <p className={`text-sm ${textBody}`}>{t('settings.family.sendInviteSub')}</p>
            </div>
          </div>

          <div>
            <p className={`text-sm font-semibold ${textHeading} mb-2.5`}>{t('settings.family.theyAreMy')}</p>
            <div className="flex flex-wrap gap-2.5">
              {FAMILY_CREATOR_RELATION_OPTIONS.map((option) => {
                const selected = relation === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setRelation(option)}
                    className={`min-h-11 px-4 rounded-full text-[0.9375rem] font-semibold border transition-colors ${
                      selected
                        ? 'border-[#6B1428] bg-[#6B1428] text-white dark:border-[#E8D5A3] dark:bg-[#E8D5A3] dark:text-[#1A1A1A]'
                        : `${shellBorder} ${textHeading} bg-card ${hoverRow}`
                    }`}
                  >
                    {t(`settings.family.relations.${option}`)}
                  </button>
                );
              })}
            </div>
            {relation === 'Other' ? (
              <input
                value={relationOther}
                onChange={(e) => setRelationOther(e.target.value)}
                placeholder={t('settings.family.relationOtherPlaceholder')}
                className={`mt-3 w-full rounded-2xl border ${shellBorder} bg-card px-4 py-3.5 text-[0.9375rem] ${textHeading} ${focusRing}`}
              />
            ) : null}
          </div>

          <div>
            <label className={`block text-sm font-semibold ${textHeading} mb-2`}>{t('settings.family.theirEmail')}</label>
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder={t('settings.family.emailPlaceholder')}
              autoComplete="email"
              className={`w-full rounded-2xl border ${shellBorder} bg-card px-4 py-3.5 text-[0.9375rem] ${textHeading} ${focusRing}`}
            />
            <p className={`text-sm ${textMuted} mt-2 leading-relaxed`}>
              {t('settings.family.emailHelp')}
            </p>
          </div>

          <div>
            <label className={`block text-sm font-semibold ${textHeading} mb-2`}>{t('settings.family.theirWhatsapp')}</label>
            <PhoneInput
              nationalNumber={invitePhone}
              onNationalNumberChange={setInvitePhone}
              countryCode={phoneCountryCode}
              onCountryCodeChange={setPhoneCountryCode}
            />
            <p className={`text-sm ${textMuted} mt-2 leading-relaxed`}>
              {t('settings.family.whatsappHelp')}
            </p>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleInvite}
            className="w-full min-h-[52px] rounded-full text-[1rem] font-semibold text-white disabled:opacity-50"
            style={{ background: PRIMARY_BTN_GRADIENT }}
          >
            {busy ? t('settings.family.sendingInvite') : t('settings.family.sendFamilyInvite')}
          </button>
        </div>
      </section>

      <CompactHelpNote title={t('settings.family.whyInviteTitle')}>
        <BenefitList />
      </CompactHelpNote>
    </div>
  );
}
