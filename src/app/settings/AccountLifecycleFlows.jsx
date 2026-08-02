import { forwardRef, useEffect, useMemo, useState } from 'react';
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
  { days: 7, label: '1 week' },
  { days: 14, label: '2 weeks' },
  { days: 30, label: '1 month' },
  { days: null, label: 'Until I resume' },
];

export const DELETE_REASONS = [
  { code: 'got_married', label: 'Got married / Found my match' },
  { code: 'taking_break', label: 'Taking a break' },
  { code: 'unhappy_matches', label: 'Unhappy with matches' },
  { code: 'misuse_profiles', label: 'Misuse or non-serious profiles' },
  { code: 'unsatisfactory', label: 'Unsatisfactory experience' },
  { code: 'other', label: 'Reason not mentioned here' },
];

export const BOTHER_OPTIONS = [
  { code: 'poor_matches', label: 'Matches were not relevant' },
  { code: 'fake_profiles', label: 'Saw fake or misuse profiles' },
  { code: 'too_many_messages', label: 'Too many messages / spam' },
  { code: 'hard_to_use', label: 'App was hard to use' },
  { code: 'privacy', label: 'Privacy concerns' },
  { code: 'other', label: 'Something else' },
];

function Bone({ className = '' }) {
  return <div className={`${bone} ${className}`} aria-hidden="true" />;
}

function SoftBone({ className = '' }) {
  return <div className={`${boneSoft} ${className}`} aria-hidden="true" />;
}

/** Layout-shaped skeleton for pause / delete sheets (light + dark). */
export function AccountLifecycleSkeleton({ rows = 4 }) {
  return (
    <div
      className="pt-6 pb-8 max-w-md mx-auto space-y-6"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading"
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
            aria-label="Back"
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

const DELETE_TITLES = {
  reason: 'Delete account',
  congrats: 'Congratulations',
  marriedVia: 'Your match',
  story: 'Your story',
  bother: 'Before you go',
  feedback: 'Feedback',
  final: 'Confirm delete',
};

export const PauseAccountFlow = forwardRef(function PauseAccountFlow(
  { onClose, onConfirm, submitting },
  ref,
) {
  const [days, setDays] = useState(7);

  return (
    <FlowShell ref={ref} title="Pause account" onBack={() => { if (!submitting) onClose(); }}>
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
                <h2 className={`text-xl font-bold ${textHeading}`}>Hide your profile</h2>
                <p className={`text-sm ${textMuted} leading-relaxed px-2`}>
                  Pausing hides you from search and suggestions. You can resume anytime from Manage Account.
                </p>
              </div>

              <div className="space-y-2">
                <p className={`text-sm font-semibold ${textHeading}`}>How long would you like to pause?</p>
                <div className="space-y-2.5">
                  {PAUSE_DURATIONS.map((option) => (
                    <OptionRow
                      key={String(option.days)}
                      label={option.label}
                      selected={days === option.days}
                      chevron={false}
                      onClick={() => setDays(option.days)}
                    />
                  ))}
                </div>
              </div>

              <PrimaryButton disabled={submitting} onClick={() => onConfirm(days)}>
                Pause my profile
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
  },
  ref,
) {
  const [step, setStep] = useState('reason');
  const [reasonCode, setReasonCode] = useState('');
  const [marriedViaApp, setMarriedViaApp] = useState(null);
  const [partnerName, setPartnerName] = useState('');
  const [storyText, setStoryText] = useState('');
  const [botherReasons, setBotherReasons] = useState([]);
  const [feedbackText, setFeedbackText] = useState('');
  const [stillDeleteDetail, setStillDeleteDetail] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(10);

  const isMarriedPath = reasonCode === 'got_married';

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
  }), [
    reasonCode,
    stillDeleteDetail,
    isMarriedPath,
    marriedViaApp,
    partnerName,
    storyText,
    botherReasons,
    feedbackText,
  ]);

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
      Skip
    </button>
  );

  return (
    <FlowShell
      ref={ref}
      title={DELETE_TITLES[step] || 'Delete account'}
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
                <h2 className={`text-xl font-bold ${textHeading}`}>Why do you want to delete?</h2>
                <p className={`text-sm ${textMuted}`}>Please select a reason</p>
              </div>
              <div className="space-y-2.5">
                {DELETE_REASONS.map((item) => (
                  <OptionRow
                    key={item.code}
                    label={item.label}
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
                <h2 className={`text-2xl font-bold ${textHeading}`}>Congratulations</h2>
                <p className={`text-lg font-semibold ${textHeading}`}>{userName}</p>
                <p className={`text-sm ${textMuted} leading-relaxed px-4`}>
                  We&apos;re glad we could be a part of your journey. Share a little more so we can celebrate with you.
                </p>
              </div>
              <div className={`${surfaceCard} rounded-3xl p-4 text-left`}>
                <p className={`text-sm font-semibold ${textHeading} mb-1`}>From Wani Connect</p>
                <p className={`text-sm ${textMuted} leading-relaxed`}>
                  Wishing you a lifetime of happiness, respect, and togetherness.
                </p>
              </div>
              <PrimaryButton onClick={() => setStep('marriedVia')}>Continue</PrimaryButton>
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
                <h2 className={`text-xl font-bold ${textHeading}`}>Did you find your match on Wani Connect?</h2>
              </div>
              <div className="space-y-2.5">
                <OptionRow
                  label="Yes, through Wani Connect"
                  selected={marriedViaApp === true}
                  chevron={false}
                  onClick={() => setMarriedViaApp(true)}
                />
                <OptionRow
                  label="No, somewhere else"
                  selected={marriedViaApp === false}
                  chevron={false}
                  onClick={() => setMarriedViaApp(false)}
                />
              </div>
              <PrimaryButton
                disabled={marriedViaApp === null}
                onClick={() => setStep(marriedViaApp ? 'story' : 'bother')}
              >
                Continue
              </PrimaryButton>
            </div>
          </StepPane>
        ) : null}

        {!submitting && step === 'story' ? (
          <StepPane key="story">
            <div className="pt-6 pb-8 max-w-md mx-auto space-y-5">
              <div className="text-center space-y-2">
                <h2 className={`text-xl font-bold ${textHeading}`}>Tell us your story</h2>
                <p className={`text-sm ${textMuted}`}>Inspire other families on Wani Connect</p>
              </div>
              <div>
                <label className={`block text-sm font-medium ${textHeading} mb-1.5`}>Partner&apos;s name</label>
                <input
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                  className={`w-full rounded-2xl border ${shellBorder} bg-card px-3 py-3 text-sm ${textHeading} ${focusRing}`}
                  placeholder="Your partner's name"
                />
              </div>
              <div>
                <label className={`block text-sm font-medium ${textHeading} mb-1.5`}>Share your story</label>
                <textarea
                  value={storyText}
                  onChange={(e) => setStoryText(e.target.value)}
                  rows={5}
                  className={`w-full rounded-2xl border ${shellBorder} bg-card px-3 py-3 text-sm ${textHeading} ${focusRing} resize-none`}
                  placeholder="Tell us in your own words what you loved about Wani Connect"
                />
              </div>
              <PrimaryButton onClick={() => setStep('bother')}>Continue</PrimaryButton>
            </div>
          </StepPane>
        ) : null}

        {!submitting && step === 'bother' ? (
          <StepPane key="bother">
            <div className="pt-6 pb-8 max-w-md mx-auto space-y-6">
              <div className="space-y-2">
                <h2 className={`text-xl font-bold ${textHeading}`}>Still want to delete?</h2>
                <p className={`text-sm ${textMuted}`}>What bothered you most? Select all that apply.</p>
              </div>
              <div className="space-y-2.5">
                {BOTHER_OPTIONS.map((item) => (
                  <OptionRow
                    key={item.code}
                    label={item.label}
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
                placeholder="Anything else you'd like us to know?"
              />
              <PrimaryButton onClick={() => setStep('feedback')}>Continue</PrimaryButton>
            </div>
          </StepPane>
        ) : null}

        {!submitting && step === 'feedback' ? (
          <StepPane key="feedback">
            <div className="pt-6 pb-8 max-w-md mx-auto space-y-6">
              <div className="space-y-2">
                <h2 className={`text-xl font-bold ${textHeading}`}>Let us know the reason</h2>
                <p className={`text-sm ${textMuted}`}>Your feedback helps us improve Wani Connect.</p>
              </div>
              <textarea
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                rows={6}
                className={`w-full rounded-2xl border ${shellBorder} bg-card px-3 py-3 text-sm ${textHeading} ${focusRing} resize-none`}
                placeholder="Tell us in your own words"
              />
              <PrimaryButton onClick={() => setStep('final')}>Continue to delete</PrimaryButton>
            </div>
          </StepPane>
        ) : null}

        {!submitting && step === 'final' ? (
          <StepPane key="final">
            <div className="pt-6 pb-8 max-w-md mx-auto space-y-6">
              <div className={`${surfaceCard} rounded-3xl p-5 space-y-2`}>
                <p className={`text-sm font-semibold ${textHeading}`}>This cannot be undone from the app</p>
                <p className={`text-sm ${textMuted} leading-relaxed`}>
                  Your profile will be deactivated and hidden. Wait for the timer, then confirm if you still want to leave.
                </p>
              </div>
              <PrimaryButton
                danger
                disabled={secondsLeft > 0 || submitting}
                onClick={() => onConfirm(payload)}
              >
                {secondsLeft > 0
                  ? `Delete my account (${secondsLeft}s)`
                  : 'Delete my account'}
              </PrimaryButton>
              <button
                type="button"
                onClick={onClose}
                className={`w-full min-h-[48px] rounded-full border ${shellBorder} text-sm font-medium ${textHeading} bg-card`}
              >
                Keep my account
              </button>
            </div>
          </StepPane>
        ) : null}
      </AnimatePresence>
    </FlowShell>
  );
});
