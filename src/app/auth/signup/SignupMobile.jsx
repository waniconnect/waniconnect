import { useEffect, useState } from 'react';
import { Check, ChevronLeft, HelpCircle, Lock, User, Users } from 'lucide-react';
import { PROFILE_FOR_OPTIONS } from '../../../config/constants';

const brandLogoMark = `${process.env.PUBLIC_URL || ''}/brand-logo-mark.png`;
const brandMaroon = '#6B1428';
const brandMaroonLight = '#8B2540';
const primaryBtnGradient = `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})`;
const primaryBtnShadow = '0 4px 20px rgba(107,20,40,0.35)';

export const mobileInputCls = 'w-full py-3.5 px-4 rounded-xl border border-[#E5E7EB] text-base text-[#1A1A1A] placeholder:text-[#9CA3AF] bg-[#F8F9FB] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all';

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
  Self: {
    title: 'MYSELF',
    description: 'Create a profile for yourself (ages 18–70).',
    icon: User,
  },
  Son: {
    title: 'MY SON',
    description: 'You will enter your details first, then your son\'s profile details.',
    icon: User,
  },
  Daughter: {
    title: 'MY DAUGHTER',
    description: 'You will enter your details first, then your daughter\'s profile details.',
    icon: User,
  },
  Brother: {
    title: 'MY BROTHER',
    description: 'You will enter your details first, then your brother\'s profile details.',
    icon: Users,
  },
  Sister: {
    title: 'MY SISTER',
    description: 'You will enter your details first, then your sister\'s profile details.',
    icon: Users,
  },
  Other: {
    title: 'OTHER',
    description: 'Create a profile for someone you know. Your creator details come first.',
    icon: Users,
  },
};

export function getMobileMacroStep(step) {
  if (step <= 1) return { index: 1, total: 3 };
  if (step <= 3) return { index: 2, total: 3 };
  return { index: 3, total: 3 };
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
        hint: `Enter the candidate's information below. An invite will be sent to their email.`,
        nextLabel: 'Next: About You',
      };
    }
    return {
      title: 'Tell us about yourself',
      subtitle: "(Creator's profile)",
      hint: `Please enter your information. This will be used to manage your ${profileFor === 'Other' ? "candidate's" : `${profileFor.toLowerCase()}'s`} profile and communication.`,
      nextLabel: profileFor === 'Other' ? 'Next: Candidate Details' : `Next: ${candidateName}'s Details`,
    };
  }
  if (step === 2) {
    return {
      title: 'About yourself',
      subtitle: 'Cultural & background',
      hint: 'Help matches understand your community, family background, and values.',
      nextLabel: 'Next: Personal Details',
    };
  }
  if (step === 3) {
    return {
      title: 'Personal details',
      subtitle: 'Lifestyle & interests',
      hint: 'Share your lifestyle, hobbies, and what matters to you.',
      nextLabel: 'Next: Career & Education',
    };
  }
  if (step === 4) {
    return {
      title: 'Career & education',
      subtitle: 'Professional background',
      hint: 'Add your education, work, and income details.',
      nextLabel: 'Next: Family Background',
    };
  }
  return {
    title: 'Family background',
    subtitle: 'Parents & relatives',
    hint: 'Tell us about your family — you can add more details later from your profile.',
    nextLabel: 'Create Profile',
  };
}

function SegmentedProgress({ macroIndex, total }) {
  return (
    <div className="flex gap-1.5">
      {Array.from({ length: total }, (_, i) => (
        <div
          key={i}
          className={`h-2 flex-1 rounded-full transition-colors duration-300 ${
            i < macroIndex ? 'bg-[#2563EB]' : 'bg-[#E5E7EB]'
          }`}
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

export function MobileFieldLabel({ children, optional }) {
  return (
    <label className="block text-sm font-semibold text-[#374151] mb-2">
      {children}
      {optional && <span className="text-[#9CA3AF] font-normal"> (optional)</span>}
    </label>
  );
}

export function MobileLockedField({ label, value }) {
  return (
    <div>
      <MobileFieldLabel>{label}</MobileFieldLabel>
      <div className="flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border border-[#E5E7EB] bg-[#F3F4F6]">
        <span className="text-base text-[#374151] font-medium">{value}</span>
        <span className="flex items-center gap-1.5 text-xs font-semibold text-[#16A34A] bg-[#DCFCE7] px-2 py-1 rounded-lg">
          <Lock className="w-3 h-3" /> Confirmed
        </span>
      </div>
    </div>
  );
}

function ProfileForCard({ option, selected, onSelect }) {
  const meta = PROFILE_FOR_META[option] || PROFILE_FOR_META.Other;
  const Icon = meta.icon;

  return (
    <button
      type="button"
      onClick={() => onSelect(option)}
      className={`relative text-left rounded-2xl border-2 p-4 min-h-[140px] transition-all active:scale-[0.98] ${
        selected
          ? 'border-[#2563EB] bg-[#EFF6FF] shadow-[0_4px_16px_rgba(37,99,235,0.12)]'
          : 'border-[#E5E7EB] bg-white'
      }`}
    >
      {selected && (
        <div
          className="absolute top-0 right-0 w-0 h-0 border-t-[36px] border-l-[36px] border-t-[#2563EB] border-l-transparent rounded-tr-xl"
          aria-hidden
        >
          <Check className="absolute -top-[30px] right-[5px] w-3.5 h-3.5 text-white" strokeWidth={3} />
        </div>
      )}

      <div className={`w-11 h-11 rounded-full flex items-center justify-center mb-3 ${selected ? 'bg-[#2563EB]/10' : 'bg-[#F3F4F6]'}`}>
        {selected ? (
          <Check className="w-5 h-5 text-[#2563EB]" strokeWidth={2.5} />
        ) : (
          <Icon className="w-5 h-5 text-[#6B7280]" />
        )}
      </div>

      <p className={`text-sm font-extrabold tracking-wide mb-1.5 ${selected ? 'text-[#1D4ED8]' : 'text-[#1A1A1A]'}`}>
        {meta.title}
      </p>
      <p className={`text-xs leading-relaxed ${selected ? 'text-[#1E40AF]/80' : 'text-[#6B7280]'}`}>
        {meta.description}
      </p>
    </button>
  );
}

export function MobileProfileForScreen({
  profileFor,
  profileForOther,
  onSelect,
  onOtherChange,
  onConfirm,
  canConfirm,
  inputCls,
  Label,
}) {
  const flowNote = profileFor === 'Self'
    ? 'You will enter your own account and profile details on the next screen.'
    : profileFor
      ? `Profile creator's details will be collected first, then ${profileFor === 'Other' ? 'the candidate' : `your ${profileFor.toLowerCase()}`}'s details.`
      : 'Please choose who this profile is for to continue.';

  return (
    <div className="lg:hidden fixed inset-0 z-[60] flex flex-col bg-[#FAFAFA]">
      <MobileSignupBrandHeader step={1} profileForPromptOpen />

      <div className="flex-1 overflow-y-auto px-4 py-6 pb-36">
        <h2 className="text-2xl font-bold text-[#1A1A1A] text-center mb-2 leading-snug">
          Who is this profile being created for?
        </h2>
        <p className="text-sm text-[#6B7280] text-center mb-6 leading-relaxed">
          Choose one option below to personalize your signup path.
        </p>

        <div className="grid grid-cols-2 gap-3">
          {PROFILE_FOR_OPTIONS.map((opt) => (
            <ProfileForCard
              key={opt}
              option={opt}
              selected={profileFor === opt}
              onSelect={onSelect}
            />
          ))}
        </div>

        {profileFor === 'Other' && (
          <div className="mt-4 rounded-2xl border border-[#E5E7EB] bg-white p-4">
            <Label>Please specify your relation to the candidate</Label>
            <input
              type="text"
              value={profileForOther}
              onChange={(e) => onOtherChange(e.target.value)}
              placeholder="e.g. Cousin, Neighbour"
              className={inputCls}
            />
          </div>
        )}

        {profileFor && (
          <div className="mt-5 rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3.5">
            <p className="text-sm text-[#374151] leading-relaxed">{flowNote}</p>
          </div>
        )}
      </div>

      <MobileSignupFooter
        primaryLabel="Next Step"
        onPrimary={onConfirm}
        primaryDisabled={!canConfirm}
        showBack={false}
      />
    </div>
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
