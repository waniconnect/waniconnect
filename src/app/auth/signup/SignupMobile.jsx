import { useEffect, useState } from 'react';
import { Check, ChevronLeft, Eye, HelpCircle } from 'lucide-react';
import { PROFILE_FOR_OPTIONS } from '../../../config/constants';
import {
  FlowField, FlowOptionCard, FlowScreen, flowInputCls, getAccountScreenCopy,
} from './SignupFlowShell';

const brandLogoMark = `${process.env.PUBLIC_URL || ''}/brand-logo-mark.png`;
const brandMaroon = '#6B1428';
const brandMaroonLight = '#8B2540';
const primaryBtnGradient = `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})`;
const primaryBtnShadow = '0 4px 20px rgba(107,20,40,0.35)';

export function useIsMobileSignup() {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches,
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isMobile;
}

const PROFILE_FOR_META = {
  Self: { title: 'Myself', description: 'You’ll manage your profile and chat with matches.' },
  Son: { title: 'My son', description: 'One shared profile — he gets a login invite by email.' },
  Daughter: { title: 'My daughter', description: 'One shared profile — she gets a login invite by email.' },
  Brother: { title: 'My brother', description: 'One shared profile — he gets a login invite by email.' },
  Sister: { title: 'My sister', description: 'One shared profile — she gets a login invite by email.' },
  Other: { title: 'Someone else', description: 'A relative, friend, or someone you know.' },
};

const INTENT_OPTIONS = [
  {
    id: 'self',
    title: 'I’m creating my own profile',
    description: 'You’ll manage your profile and chat with matches.',
  },
  {
    id: 'other',
    title: 'I’m creating a profile for someone I know',
    description: 'You’ll create one shared profile. They’ll receive an invitation for their own login.',
  },
];

export function getMobileMacroStep(step) {
  const total = 2;
  return { index: Math.min(Math.max(Number(step) || 1, 1), total), total };
}

export function getMobileStepCopy(step, profileFor, profileForOther, accountPhase = 'creator') {
  const candidateName = profileFor === 'Other'
    ? (profileForOther || 'Candidate')
    : profileFor;

  if (step === 1) {
    if (profileFor === 'Self') {
      return {
        title: 'Set up your account',
        subtitle: null,
        hint: 'Enter your login details and basic information to get started.',
        nextLabel: 'Next: About You',
      };
    }
    if (accountPhase === 'candidate') {
      return {
        title: profileFor === 'Other' ? `${candidateName}'s details` : `Your ${profileFor}'s details`,
        subtitle: 'Candidate profile',
        hint: `Enter the candidate's information below. We'll email them an invitation to create their login for this shared profile.`,
        nextLabel: 'Next: About You',
      };
    }
    return {
      title: 'Tell us about yourself',
      subtitle: '(Your creator account)',
      hint: `Enter your details. You're creating one shared profile — after they join, both of you can update it. Only the candidate can chat with matches.`,
      nextLabel: profileFor === 'Other' ? 'Next: Candidate Details' : `Next: ${candidateName}'s Details`,
    };
  }
  return {
    title: 'Upload your biodata',
    subtitle: 'Import details & optional verification',
    hint: 'Upload an existing biodata, optionally add a masked Aadhaar, then confirm any missing matching fields.',
    nextLabel: 'Finish',
  };
}

function SegmentedProgress({ macroIndex, total }) {
  return (
    <div
      className="flex gap-1.5"
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={macroIndex}
      aria-label={`Setup profile step ${macroIndex} of ${total}`}
    >
      {Array.from({ length: total }, (_, i) => (
        <div
          key={i}
          className={`h-2 flex-1 rounded-full transition-colors duration-300 ${
            i < macroIndex ? 'bg-[#6B1428]' : 'bg-[#E8DDD4]'
          }`}
          aria-hidden
        />
      ))}
    </div>
  );
}

export function MobileSignupBrandHeader({ step, profileForPromptOpen }) {
  const macro = getMobileMacroStep(profileForPromptOpen ? 1 : step);

  return (
    <header className="lg:hidden bg-white px-4 pt-5 pb-4 border-b border-[#E8DDD4]">
      <div className="flex flex-col items-center text-center">
        <img src={brandLogoMark} alt="" className="h-14 w-14 object-contain mb-2" decoding="async" />
        <h1 className="text-xl font-bold text-[#1A1A1A] leading-tight">
          <span style={{ fontFamily: "'Noto Serif Devanagari', serif", color: brandMaroon }}>वाणी</span>
          {' '}Connect
        </h1>
        <p className="text-xs text-[#6B7280] mt-1">Where traditions meet connections.</p>
      </div>

      <div className="mt-5">
        <p className="text-sm font-semibold text-[#374151] text-center mb-2.5">
          Setup Profile: Step {macro.index} of {macro.total}
        </p>
        <SegmentedProgress macroIndex={macro.index} total={macro.total} />
      </div>
    </header>
  );
}

/** First screen of signup on both PWA and desktop. */
export function ProfileForScreen({
  profileFor,
  profileForOther,
  onSelect,
  onOtherChange,
  onConfirm,
  canConfirm,
  onSignIn,
  progress = 3,
}) {
  const copy = getAccountScreenCopy('profileFor', { profileFor, profileForOther });
  const [intentStage, setIntentStage] = useState(() => (
    profileFor && profileFor !== 'Self' ? 'relation' : 'intent'
  ));
  const showRelation = intentStage === 'relation';
  const relationOptions = PROFILE_FOR_OPTIONS.filter((opt) => opt !== 'Self');

  return (
    <FlowScreen
      progress={progress}
      stepLabel="Account · getting started"
      titleEyebrow="Account"
      title={showRelation ? 'Who are you creating this for?' : copy.title}
      subtitle={showRelation
        ? 'You’ll create one shared profile. They’ll get an email invitation for their own login. After they join, both of you can update it — only they can chat.'
        : copy.subtitle}
      footnote={showRelation
        ? 'One creator and one candidate share a single profile.'
        : `${copy.footnote} About 2 minutes remaining after this.`}
      footnoteIcon={Eye}
      onNext={onConfirm}
      nextDisabled={!canConfirm}
      showBack={showRelation}
      onBack={showRelation ? () => {
        setIntentStage('intent');
        onSelect('');
      } : undefined}
      onSkip={onSignIn}
      skipLabel="Have an account? Sign in"
      contentClassName={showRelation ? '' : 'space-y-3'}
    >
      {!showRelation && (
        <div className="space-y-3" role="radiogroup" aria-label="Who is this profile for">
          {INTENT_OPTIONS.map((opt) => (
            <FlowOptionCard
              key={opt.id}
              title={opt.title}
              description={opt.description}
              selected={opt.id === 'self' ? profileFor === 'Self' : false}
              onSelect={() => {
                if (opt.id === 'self') {
                  setIntentStage('intent');
                  onSelect('Self');
                  return;
                }
                setIntentStage('relation');
                onSelect('');
              }}
            />
          ))}
        </div>
      )}

      {showRelation && (
        <div
          className="space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-3"
          role="radiogroup"
          aria-label="Relation to the candidate"
        >
          {relationOptions.map((opt) => {
            const meta = PROFILE_FOR_META[opt] || PROFILE_FOR_META.Other;
            return (
              <FlowOptionCard
                key={opt}
                title={meta.title}
                description={meta.description}
                selected={profileFor === opt}
                onSelect={() => onSelect(opt)}
              />
            );
          })}
        </div>
      )}

      {profileFor === 'Other' && (
        <div className="lg:col-span-2">
          <FlowField label="Your relation to the candidate">
            <input
              type="text"
              value={profileForOther}
              onChange={(e) => onOtherChange(e.target.value)}
              placeholder="e.g. Cousin, Neighbour, Friend"
              className={flowInputCls}
            />
          </FlowField>
        </div>
      )}
    </FlowScreen>
  );
}

export function MobileSignupFooter({
  primaryLabel = 'Next Step',
  onPrimary,
  onBack,
  primaryDisabled = false,
  loading = false,
  showBack = true,
}) {
  return (
    <footer className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-[#E8DDD4] px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.06)]">
      {showBack && onBack && (
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm font-medium text-[#6B7280] mb-3 py-1"
        >
          <ChevronLeft className="w-4 h-4" /> Back
        </button>
      )}

      <button
        type="button"
        onClick={onPrimary}
        disabled={primaryDisabled || loading}
        className="w-full flex items-center justify-center gap-2 text-base font-semibold text-white py-4 rounded-2xl transition-opacity disabled:opacity-50 active:opacity-90"
        style={{ background: primaryBtnGradient, boxShadow: primaryBtnShadow }}
      >
        {loading ? 'Please wait…' : primaryLabel}
        {!loading && <Check className="w-5 h-5" />}
      </button>

      <button
        type="button"
        onClick={() => window.open('mailto:support@waniconnect.com', '_self')}
        className="w-full flex items-center justify-center gap-2 mt-3 py-2 text-sm text-[#6B7280]"
      >
        <span className="w-6 h-6 rounded-full border border-[#D1D5DB] flex items-center justify-center">
          <HelpCircle className="w-3.5 h-3.5" />
        </span>
        Need help? Contact Support.
      </button>
    </footer>
  );
}

export function MobileStepHeading({ copy }) {
  if (!copy) return null;
  return (
    <div className="lg:hidden mb-5 text-center px-1">
      <h2 className="text-2xl font-bold text-[#1A1A1A] leading-snug">{copy.title}</h2>
      {copy.subtitle && (
        <p className="text-sm text-[#6B7280] mt-1">{copy.subtitle}</p>
      )}
      {copy.hint && (
        <p className="text-sm text-[#6B7280] mt-3 leading-relaxed">{copy.hint}</p>
      )}
    </div>
  );
}

/** Tailwind classes applied to step form wrappers on mobile for readable single-column layout */
export const mobileStepFormClass = [
  'max-lg:space-y-5',
  'max-lg:[&_label]:text-sm',
  'max-lg:[&_label]:mb-2',
  'max-lg:[&_.grid-cols-2]:grid-cols-1',
  'max-lg:[&_.sm\\:grid-cols-2]:grid-cols-1',
  'max-lg:[&_input]:text-base',
  'max-lg:[&_input]:py-3.5',
  'max-lg:[&_textarea]:text-base',
  'max-lg:[&_button]:min-h-[44px]',
  'max-lg:[&_.text-\\[10px\\]]:text-xs',
  'max-lg:[&_.text-\\[11px\\]]:text-sm',
].join(' ');
