import { useEffect, useState } from 'react';
import { Check, ChevronLeft, HelpCircle } from 'lucide-react';
import { PROFILE_FOR_OPTIONS } from '../../../config/constants';
import {
  FlowField, FlowOptionCard, FlowScreen, flowInputCls,
} from './SignupFlowShell';
import {
  COMMON_UI,
  PROFILE_FOR_INTENT,
  PROFILE_FOR_RELATION,
  PROFILE_FOR_SCREEN,
  SIGNUP_LANG_SCREEN,
  normalizeCreatorSignupLang,
} from './signupCreatorI18n';
import { LegalConsentNote } from '../../settings/legalShared';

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
    hint: 'Upload an existing biodata, optionally add a selfie for verification, then confirm any missing matching fields.',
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

function LanguageOptionCard({ glyph, label, selected, onSelect }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`w-full min-h-[64px] text-left rounded-2xl bg-white border px-4 py-3.5 transition-all active:scale-[0.99] flex items-center gap-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] focus-visible:ring-offset-2 ${
        selected
          ? 'border-[#1A1A1A] shadow-[0_2px_10px_rgba(0,0,0,0.06)]'
          : 'border-[#E8DDD4] hover:border-[#DACDC1]'
      }`}
    >
      <span
        className="flex-shrink-0 text-[28px] font-bold leading-none text-[#1A1A1A] w-9 text-center"
        style={glyph === 'म' ? { fontFamily: "'Noto Serif Devanagari', 'Noto Sans Devanagari', serif" } : undefined}
        aria-hidden
      >
        {glyph}
      </span>
      <span
        className="flex-1 min-w-0 text-[17px] font-medium text-[#1A1A1A]"
        style={label === 'मराठी' ? { fontFamily: "'Noto Serif Devanagari', 'Noto Sans Devanagari', serif" } : undefined}
      >
        {label}
      </span>
      <span
        className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all ${
          selected ? 'border-[#1A1A1A] bg-[#1A1A1A]' : 'border-transparent bg-transparent'
        }`}
        aria-hidden
      >
        {selected ? <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} /> : null}
      </span>
    </button>
  );
}

/** First signup screen — English / Marathi, before profile-for. */
export function SignupLangScreen({
  lang = 'en',
  onLangChange,
  onConfirm,
  onSignIn,
  progress = 2,
}) {
  const resolvedLang = normalizeCreatorSignupLang(lang);
  const copy = SIGNUP_LANG_SCREEN[resolvedLang] || SIGNUP_LANG_SCREEN.en;

  return (
    <FlowScreen
      progress={progress}
      stepLabel={copy.stepLabel}
      titleEyebrow={copy.titleEyebrow}
      title={copy.title}
      subtitle={copy.subtitle}
      onNext={onConfirm}
      nextDisabled={!resolvedLang}
      nextLabel={copy.continueLabel}
      showBack={false}
      onSkip={onSignIn}
      skipLabel={copy.skipLabel}
    >
      <div className="space-y-3" role="radiogroup" aria-label={copy.title}>
        {copy.options.map((opt) => (
          <LanguageOptionCard
            key={opt.value}
            glyph={opt.glyph}
            label={opt.label}
            selected={resolvedLang === opt.value}
            onSelect={() => onLangChange?.(opt.value)}
          />
        ))}
      </div>
    </FlowScreen>
  );
}

/** Second screen of signup — who the profile is for. */
export function ProfileForScreen({
  profileFor,
  profileForOther,
  onSelect,
  onOtherChange,
  onConfirm,
  canConfirm,
  onSignIn,
  onBackToLang,
  /** When true, show son/daughter/… picks; parent owns this for history sync. */
  relationOpen = false,
  onRelationOpenChange,
  progress = 3,
  lang = 'en',
}) {
  const resolvedLang = normalizeCreatorSignupLang(lang);
  const screenCopy = PROFILE_FOR_SCREEN[resolvedLang];
  const intentCopy = PROFILE_FOR_INTENT[resolvedLang];
  const relationMeta = PROFILE_FOR_RELATION[resolvedLang];
  const showRelation = Boolean(relationOpen);
  const relationOptions = PROFILE_FOR_OPTIONS.filter((opt) => opt !== 'Self');

  return (
    <FlowScreen
      progress={progress}
      stepLabel={screenCopy.stepLabel}
      titleEyebrow={screenCopy.titleEyebrow}
      title={showRelation ? screenCopy.relationTitle : screenCopy.intentTitle}
      subtitle={showRelation ? screenCopy.relationSubtitle : screenCopy.intentSubtitle}
      onNext={onConfirm}
      nextDisabled={!canConfirm}
      nextLabel={COMMON_UI[resolvedLang].continue}
      showBack={showRelation || Boolean(onBackToLang)}
      onBack={onBackToLang}
      onSkip={onSignIn}
      skipLabel={screenCopy.skipLabel}
      contentClassName={showRelation ? '' : 'space-y-3'}
      footerNote={<LegalConsentNote />}
    >
      {!showRelation && (
        <div className="space-y-3" role="radiogroup" aria-label={screenCopy.intentTitle}>
          <FlowOptionCard
            title={intentCopy.selfTitle}
            description={intentCopy.selfDescription}
            selected={profileFor === 'Self'}
            onSelect={() => {
              onRelationOpenChange?.(false);
              onSelect('Self');
            }}
          />
          <FlowOptionCard
            title={intentCopy.otherTitle}
            description={intentCopy.otherDescription}
            selected={false}
            onSelect={() => {
              onRelationOpenChange?.(true);
              onSelect('');
            }}
          />
        </div>
      )}

      {showRelation && (
        <div
          className="space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-3"
          role="radiogroup"
          aria-label={screenCopy.relationTitle}
        >
          {relationOptions.map((opt) => {
            const meta = relationMeta[opt] || relationMeta.Other;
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
          <FlowField label={screenCopy.otherRelationLabel}>
            <input
              type="text"
              value={profileForOther}
              onChange={(e) => onOtherChange(e.target.value)}
              placeholder={screenCopy.otherRelationPlaceholder}
              className={flowInputCls}
            />
          </FlowField>
        </div>
      )}
    </FlowScreen>
  );
}

export function MobileSignupFooter({
  onBack,
  onNext,
  nextDisabled,
  nextLoading,
  nextLabel = 'Continue',
  showBack = true,
}) {
  return (
    <div className="flex-shrink-0 flex items-center gap-3 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
      {showBack ? (
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          className="flex-shrink-0 w-12 h-12 rounded-full border border-[#E8DDD4] bg-white flex items-center justify-center text-[#1A1A1A]"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      ) : null}
      <button
        type="button"
        onClick={onNext}
        disabled={nextDisabled || nextLoading}
        className="flex-1 min-h-14 rounded-2xl text-white text-[16px] font-bold disabled:opacity-40"
        style={{ background: primaryBtnGradient, boxShadow: primaryBtnShadow }}
      >
        {nextLoading ? (
          <span className="inline-flex items-center gap-2">
            <span className="w-5 h-5 rounded-full border-2 border-white/35 border-t-white animate-spin" />
          </span>
        ) : nextLabel}
      </button>
    </div>
  );
}

export function AccessSummaryCard({ items = [] }) {
  if (!items.length) return null;
  return (
    <div className="rounded-2xl border border-[#E8DDD4] bg-[#FFF9F5] p-4 space-y-2">
      <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#8C7A6B] flex items-center gap-1.5">
        <HelpCircle className="w-3.5 h-3.5" /> What you can do
      </p>
      <ul className="space-y-1.5">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2 text-[14px] text-[#1A1A1A]">
            <Check className="w-4 h-4 text-[#15803D] flex-shrink-0 mt-0.5" strokeWidth={2.5} />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
