import { forwardRef, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Heart,
  PartyPopper,
  Trash2,
} from 'lucide-react';

const BRAND_MAROON = '#6B1428';
const BRAND_MAROON_LIGHT = '#8B2540';
const PRIMARY_BTN_GRADIENT = `linear-gradient(135deg, ${BRAND_MAROON}, ${BRAND_MAROON_LIGHT})`;

const shellBorder = 'border-[#E8DDD4] dark:border-border';
const textHeading = 'text-[#4A0D1C] dark:text-foreground';
const textMuted = 'text-muted-foreground';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const surfaceCard = `bg-card border ${shellBorder}`;
const focusRing =
  'focus:outline-none focus:ring-2 focus:ring-[#6B1428]/25 dark:focus:ring-[#E8D5A3]/30 focus:border-[#6B1428] dark:focus:border-[#E8D5A3]';

const bone = 'animate-pulse bg-[#E8DDD4] dark:bg-elevated';
const boneSoft = 'animate-pulse bg-[#F0E7DE] dark:bg-muted';

const sheetTransition = {
  type: 'tween',
  duration: 0.28,
  ease: [0.22, 1, 0.36, 1],
};

const stepTransition = {
  type: 'tween',
  duration: 0.2,
  ease: [0.22, 1, 0.36, 1],
};

export const PAUSE_DURATIONS = [
  { days: 7, labelKey: 'week1' },
  { days: 14, labelKey: 'weeks2' },
  { days: 30, labelKey: 'month1' },
  { days: null, labelKey: 'untilResume' },
];

export const DELETE_REASONS = [
  { code: 'got_married' },
  { code: 'taking_break' },
  { code: 'unhappy_matches' },
  { code: 'misuse_profiles' },
  { code: 'unsatisfactory' },
  { code: 'other' },
];

export const BOTHER_OPTIONS = [
  { code: 'poor_matches' },
  { code: 'fake_profiles' },
  { code: 'too_many_messages' },
  { code: 'hard_to_use' },
  { code: 'privacy' },
  { code: 'other' },
];

const DELETE_STEPS = ['reason', 'congrats', 'marriedVia', 'story', 'bother', 'feedback', 'final'];

function Bone({ className = '' }) {
  return <div className={`${bone} ${className}`} aria-hidden="true" />;
}

function SoftBone({ className = '' }) {
  return <div className={`${boneSoft} ${className}`} aria-hidden="true" />;
}

/** Layout-shaped skeleton for pause / delete sheets (light + dark). */
export function AccountLifecycleSkeleton({ rows = 4 }) {
  const { t } = useTranslation();
  return (
    <div
      className="pt-6 pb-8 max-w-md mx-auto space-y-6"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={t('settings.lifecycle.loading')}
    >
      <div className="flex flex-col items-center gap-3">
        <Bone className="w-16 h-16 rounded-full" />
        <Bone className="h-6 w-48 rounded-lg" />
        <SoftBone className="h-4 w-64 max-w-full rounded-md" />
      </div>
      <div className="space-y-2.5">
        {Array.from({ length: rows }, (_, index) => (
          <div
            key={index}
            className={`flex items-center gap-3 min-h-[52px] px-4 py-3 rounded-2xl border ${shellBorder} bg-card`}
          >
            <SoftBone className="h-4 flex-1 rounded-md" />
            <Bone className="w-6 h-6 rounded-full shrink-0" />
          </div>
        ))}
      </div>
      <Bone className="h-13 min-h-[52px] w-full rounded-full" />
    </div>
  );
}

const FlowShell = forwardRef(function FlowShell(
  { title, onBack, children, rightSlot = null },
  ref,
) {
  const { t } = useTranslation();
  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[80] flex flex-col bg-[#F7F3EE] dark:bg-background"
      initial={{ opacity: 0, x: '12%' }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: '8%' }}
      transition={sheetTransition}
    >
      <header className="shrink-0 pt-[env(safe-area-inset-top)] bg-[#F7F3EE]/95 dark:bg-background/95 backdrop-blur-sm">
        <div className="h-14 px-1 flex items-center gap-0.5">
          <button
            type="button"
            onClick={onBack}
            className="shrink-0 inline-flex items-center justify-center min-h-[44px] min-w-[44px] text-foreground active:opacity-70"
            aria-label={t('settings.back')}
          >
            <ChevronLeft className="w-7 h-7" strokeWidth={2.25} />
          </button>
          <h1 className={`${textHeading} font-bold text-[1.2rem] leading-none tracking-tight flex-1`}>
            {title}
          </h1>
          {rightSlot}
        </div>
      </header>
      <div className="relative flex-1 min-h-0 overflow-hidden">
        {children}
      </div>
    </motion.div>
  );
});

function StepPane({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -14 }}
      transition={stepTransition}
      className="absolute inset-0 overflow-y-auto px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
    >
      {children}
    </motion.div>
  );
}

function OptionRow({ label, selected = false, onClick, chevron = true }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-3 min-h-[52px] px-4 py-3 rounded-2xl border text-left transition-colors ${
        selected
          ? 'border-[#6B1428] bg-[#6B142808] dark:border-[#E8D5A3] dark:bg-[#E8D5A315]'
          : `${shellBorder} bg-card hover:bg-[#FDF8F3] dark:hover:bg-muted`
      }`}
    >
      <span className={`flex-1 text-sm font-medium ${textHeading}`}>{label}</span>
      {selected ? (
        <span className="w-6 h-6 rounded-full flex items-center justify-center text-white" style={{ background: PRIMARY_BTN_GRADIENT }}>
          <Check className="w-3.5 h-3.5" />
        </span>
      ) : chevron ? (
        <ChevronRight className={`w-4 h-4 ${textMuted}`} />
      ) : (
        <span className={`w-6 h-6 rounded-full border ${shellBorder}`} />
      )}
    </button>
  );
}

function PrimaryButton({ children, onClick, disabled = false, danger = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`w-full min-h-[52px] rounded-full text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed transition-opacity ${
        danger && !disabled ? 'bg-[#EF4444]' : ''
      }`}
      style={!danger || disabled ? { background: PRIMARY_BTN_GRADIENT } : undefined}
    >
      {children}
    </button>
  );
}

export const PauseAccountFlow = forwardRef(function PauseAccountFlow(
  { onClose, onConfirm, submitting },
  ref,
) {
  const { t } = useTranslation();
  const [days, setDays] = useState(7);

  return (
    <FlowShell ref={ref} title={t('settings.lifecycle.pauseTitle')} onBack={() => { if (!submitting) onClose(); }}>
      <AnimatePresence mode="wait" initial={false}>
        {submitting ? (
          <StepPane key="pause-loading">
            <AccountLifecycleSkeleton rows={4} />
          </StepPane>
        ) : (
          <StepPane key="pause-form">
            <div className="pt-6 pb-8 max-w-md mx-auto space-y-6">
              <div className="text-center space-y-3">
                <div className="mx-auto w-16 h-16 rounded-full bg-[#6B142812] dark:bg-[#E8D5A325] flex items-center justify-center">
                  <EyeOff className={`w-7 h-7 ${textBrand}`} />
                </div>
                <h2 className={`text-xl font-bold ${textHeading}`}>{t('settings.lifecycle.hideProfile')}</h2>
                <p className={`text-sm ${textMuted} leading-relaxed px-2`}>
                  {t('settings.lifecycle.pauseBody')}
                </p>
              </div>

              <div className="space-y-2">
                <p className={`text-sm font-semibold ${textHeading}`}>{t('settings.lifecycle.howLong')}</p>
                <div className="space-y-2.5">
                  {PAUSE_DURATIONS.map((option) => (
                    <OptionRow
                      key={String(option.days)}
                      label={t(`settings.lifecycle.${option.labelKey}`)}
                      selected={days === option.days}
                      chevron={false}
                      onClick={() => setDays(option.days)}
                    />
                  ))}
                </div>
              </div>

              <PrimaryButton disabled={submitting} onClick={() => onConfirm(days)}>
                {t('settings.lifecycle.pauseCta')}
              </PrimaryButton>
            </div>
          </StepPane>
        )}
      </AnimatePresence>
    </FlowShell>
  );
});

export const DeleteAccountFlow = forwardRef(function DeleteAccountFlow(
  {
    onClose,
    onConfirm,
    submitting,
    userName = 'there',
    hasPassword = true,
  },
  ref,
) {
  const { t } = useTranslation();
  const [step, setStep] = useState('reason');
  const [reasonCode, setReasonCode] = useState('');
  const [marriedViaApp, setMarriedViaApp] = useState(null);
  const [partnerName, setPartnerName] = useState('');
  const [storyText, setStoryText] = useState('');
  const [botherReasons, setBotherReasons] = useState([]);
  const [feedbackText, setFeedbackText] = useState('');
  const [stillDeleteDetail, setStillDeleteDetail] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(10);
  const [currentPassword, setCurrentPassword] = useState('');
  const [confirmText, setConfirmText] = useState('');

  const isMarriedPath = reasonCode === 'got_married';

  const stepTitle = DELETE_STEPS.includes(step)
    ? t(`settings.lifecycle.deleteTitles.${step}`)
    : t('settings.lifecycle.deleteFallback');

  useEffect(() => {
    if (step !== 'final') return undefined;
    setSecondsLeft(10);
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [step]);

  const payload = useMemo(() => ({
    reasonCode,
    reasonDetail: stillDeleteDetail.trim() || undefined,
    marriedViaApp: isMarriedPath ? marriedViaApp : undefined,
    partnerName: isMarriedPath && marriedViaApp ? partnerName.trim() : undefined,
    storyText: isMarriedPath && marriedViaApp ? storyText.trim() : undefined,
    botherReasons,
    feedbackText: feedbackText.trim() || undefined,
    ...(hasPassword
      ? { currentPassword }
      : { confirmText: confirmText.trim().toUpperCase() }),
  }), [
    reasonCode,
    stillDeleteDetail,
    isMarriedPath,
    marriedViaApp,
    partnerName,
    storyText,
    botherReasons,
    feedbackText,
    hasPassword,
    currentPassword,
    confirmText,
  ]);

  const reauthReady = hasPassword
    ? currentPassword.trim().length >= 8
    : confirmText.trim().toUpperCase() === 'DELETE';

  const goAfterReason = (code) => {
    setReasonCode(code);
    if (code === 'got_married') setStep('congrats');
    else setStep('bother');
  };

  const toggleBother = (code) => {
    setBotherReasons((prev) => (
      prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code]
    ));
  };

  const back = () => {
    if (submitting) return;
    if (step === 'reason') onClose();
    else if (step === 'congrats') setStep('reason');
    else if (step === 'marriedVia') setStep('congrats');
    else if (step === 'story') setStep('marriedVia');
    else if (step === 'bother') setStep(isMarriedPath ? (marriedViaApp ? 'story' : 'marriedVia') : 'reason');
    else if (step === 'feedback') setStep('bother');
    else if (step === 'final') setStep('feedback');
  };

  const storySkip = (
    <button
      type="button"
      onClick={() => setStep('bother')}
      className={`px-3 min-h-[44px] text-sm font-medium ${textBrand}`}
    >
      {t('settings.lifecycle.skip')}
    </button>
  );

  return (
    <FlowShell
      ref={ref}
      title={stepTitle}
      onBack={back}
      rightSlot={step === 'story' && !submitting ? storySkip : null}
    >
      <AnimatePresence mode="wait" initial={false}>
        {submitting ? (
          <StepPane key="delete-loading">
            <AccountLifecycleSkeleton rows={3} />
          </StepPane>
        ) : null}

        {!submitting && step === 'reason' ? (
          <StepPane key="reason">
            <div className="pt-6 pb-8 max-w-md mx-auto space-y-6">
              <div className="text-center space-y-3">
                <div className="mx-auto w-16 h-16 rounded-full bg-[#EF444415] dark:bg-[#EF444425] flex items-center justify-center">
                  <Trash2 className="w-7 h-7 text-[#EF4444]" />
                </div>
                <h2 className={`text-xl font-bold ${textHeading}`}>{t('settings.lifecycle.whyDelete')}</h2>
                <p className={`text-sm ${textMuted}`}>{t('settings.lifecycle.selectReason')}</p>
              </div>
              <div className="space-y-2.5">
                {DELETE_REASONS.map((item) => (
                  <OptionRow
                    key={item.code}
                    label={t(`settings.lifecycle.reasons.${item.code}`)}
                    onClick={() => goAfterReason(item.code)}
                  />
                ))}
              </div>
            </div>
          </StepPane>
        ) : null}

        {!submitting && step === 'congrats' ? (
          <StepPane key="congrats">
            <div className="pt-8 pb-8 max-w-md mx-auto space-y-8 text-center">
              <div className="mx-auto w-20 h-20 rounded-full bg-[#6B142812] dark:bg-[#E8D5A325] flex items-center justify-center">
                <PartyPopper className={`w-9 h-9 ${textBrand}`} />
              </div>
              <div className="space-y-2">
                <h2 className={`text-2xl font-bold ${textHeading}`}>{t('settings.lifecycle.deleteTitles.congrats')}</h2>
                <p className={`text-lg font-semibold ${textHeading}`}>{userName}</p>
                <p className={`text-sm ${textMuted} leading-relaxed px-4`}>
                  {t('settings.lifecycle.congratsBody')}
                </p>
              </div>
              <div className={`${surfaceCard} rounded-3xl p-4 text-left`}>
                <p className={`text-sm font-semibold ${textHeading} mb-1`}>{t('settings.lifecycle.fromBrand')}</p>
                <p className={`text-sm ${textMuted} leading-relaxed`}>
                  {t('settings.lifecycle.wishMessage')}
                </p>
              </div>
              <PrimaryButton onClick={() => setStep('marriedVia')}>{t('settings.lifecycle.continue')}</PrimaryButton>
            </div>
          </StepPane>
        ) : null}

        {!submitting && step === 'marriedVia' ? (
          <StepPane key="marriedVia">
            <div className="pt-6 pb-8 max-w-md mx-auto space-y-6">
              <div className="text-center space-y-3">
                <div className="mx-auto w-16 h-16 rounded-full bg-[#6B142812] dark:bg-[#E8D5A325] flex items-center justify-center">
                  <Heart className={`w-7 h-7 ${textBrand}`} />
                </div>
                <h2 className={`text-xl font-bold ${textHeading}`}>{t('settings.lifecycle.marriedViaQuestion')}</h2>
              </div>
              <div className="space-y-2.5">
                <OptionRow
                  label={t('settings.lifecycle.marriedViaYes')}
                  selected={marriedViaApp === true}
                  chevron={false}
                  onClick={() => setMarriedViaApp(true)}
                />
                <OptionRow
                  label={t('settings.lifecycle.marriedViaNo')}
                  selected={marriedViaApp === false}
                  chevron={false}
                  onClick={() => setMarriedViaApp(false)}
                />
              </div>
              <PrimaryButton
                disabled={marriedViaApp === null}
                onClick={() => setStep(marriedViaApp ? 'story' : 'bother')}
              >
                {t('settings.lifecycle.continue')}
              </PrimaryButton>
            </div>
          </StepPane>
        ) : null}

        {!submitting && step === 'story' ? (
          <StepPane key="story">
            <div className="pt-6 pb-8 max-w-md mx-auto space-y-5">
              <div className="text-center space-y-2">
                <h2 className={`text-xl font-bold ${textHeading}`}>{t('settings.lifecycle.storyHeading')}</h2>
                <p className={`text-sm ${textMuted}`}>{t('settings.lifecycle.storySub')}</p>
              </div>
              <div>
                <label className={`block text-sm font-medium ${textHeading} mb-1.5`}>{t('settings.lifecycle.partnerName')}</label>
                <input
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                  className={`w-full rounded-2xl border ${shellBorder} bg-card px-3 py-3 text-sm ${textHeading} ${focusRing}`}
                  placeholder={t('settings.lifecycle.partnerNamePlaceholder')}
                />
              </div>
              <div>
                <label className={`block text-sm font-medium ${textHeading} mb-1.5`}>{t('settings.lifecycle.shareStory')}</label>
                <textarea
                  value={storyText}
                  onChange={(e) => setStoryText(e.target.value)}
                  rows={5}
                  className={`w-full rounded-2xl border ${shellBorder} bg-card px-3 py-3 text-sm ${textHeading} ${focusRing} resize-none`}
                  placeholder={t('settings.lifecycle.storyPlaceholder')}
                />
              </div>
              <PrimaryButton onClick={() => setStep('bother')}>{t('settings.lifecycle.continue')}</PrimaryButton>
            </div>
          </StepPane>
        ) : null}

        {!submitting && step === 'bother' ? (
          <StepPane key="bother">
            <div className="pt-6 pb-8 max-w-md mx-auto space-y-6">
              <div className="space-y-2">
                <h2 className={`text-xl font-bold ${textHeading}`}>{t('settings.lifecycle.stillDelete')}</h2>
                <p className={`text-sm ${textMuted}`}>{t('settings.lifecycle.botherPrompt')}</p>
              </div>
              <div className="space-y-2.5">
                {BOTHER_OPTIONS.map((item) => (
                  <OptionRow
                    key={item.code}
                    label={t(`settings.lifecycle.bother.${item.code}`)}
                    selected={botherReasons.includes(item.code)}
                    chevron={false}
                    onClick={() => toggleBother(item.code)}
                  />
                ))}
              </div>
              <textarea
                value={stillDeleteDetail}
                onChange={(e) => setStillDeleteDetail(e.target.value)}
                rows={3}
                className={`w-full rounded-2xl border ${shellBorder} bg-card px-3 py-3 text-sm ${textHeading} ${focusRing} resize-none`}
                placeholder={t('settings.lifecycle.botherElsePlaceholder')}
              />
              <PrimaryButton onClick={() => setStep('feedback')}>{t('settings.lifecycle.continue')}</PrimaryButton>
            </div>
          </StepPane>
        ) : null}

        {!submitting && step === 'feedback' ? (
          <StepPane key="feedback">
            <div className="pt-6 pb-8 max-w-md mx-auto space-y-6">
              <div className="space-y-2">
                <h2 className={`text-xl font-bold ${textHeading}`}>{t('settings.lifecycle.feedbackTitle')}</h2>
                <p className={`text-sm ${textMuted}`}>{t('settings.lifecycle.feedbackSub')}</p>
              </div>
              <textarea
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                rows={6}
                className={`w-full rounded-2xl border ${shellBorder} bg-card px-3 py-3 text-sm ${textHeading} ${focusRing} resize-none`}
                placeholder={t('settings.lifecycle.feedbackPlaceholder')}
              />
              <PrimaryButton onClick={() => setStep('final')}>{t('settings.lifecycle.continueToDelete')}</PrimaryButton>
            </div>
          </StepPane>
        ) : null}

        {!submitting && step === 'final' ? (
          <StepPane key="final">
            <div className="pt-6 pb-8 max-w-md mx-auto space-y-6">
              <div className={`${surfaceCard} rounded-3xl p-5 space-y-2`}>
                <p className={`text-sm font-semibold ${textHeading}`}>{t('settings.lifecycle.finalWarningTitle')}</p>
                <p className={`text-sm ${textMuted} leading-relaxed`}>
                  {t('settings.lifecycle.finalWarningBody')}
                </p>
              </div>
              {hasPassword ? (
                <div className="space-y-2">
                  <label className={`text-xs font-medium ${textMuted}`}>Current password</label>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className={`w-full rounded-2xl border ${shellBorder} bg-card px-3 py-3 text-sm ${textHeading} ${focusRing}`}
                    placeholder="Enter password to confirm"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <label className={`text-xs font-medium ${textMuted}`}>Type DELETE to confirm</label>
                  <input
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    className={`w-full rounded-2xl border ${shellBorder} bg-card px-3 py-3 text-sm ${textHeading} ${focusRing}`}
                    placeholder="DELETE"
                  />
                </div>
              )}
              <PrimaryButton
                danger
                disabled={secondsLeft > 0 || submitting || !reauthReady}
                onClick={() => onConfirm(payload)}
              >
                {secondsLeft > 0
                  ? t('settings.lifecycle.deleteWithTimer', { seconds: secondsLeft })
                  : t('settings.lifecycle.deleteCta')}
              </PrimaryButton>
              <button
                type="button"
                onClick={onClose}
                className={`w-full min-h-[48px] rounded-full border ${shellBorder} text-sm font-medium ${textHeading} bg-card`}
              >
                {t('settings.lifecycle.keepAccount')}
              </button>
            </div>
          </StepPane>
        ) : null}
      </AnimatePresence>
    </FlowShell>
  );
});
