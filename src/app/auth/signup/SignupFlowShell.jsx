import { useEffect, useRef, useState } from 'react';
import {
  Check, ChevronLeft, ChevronRight, Eye, Heart, MessageCircle, Users,
} from 'lucide-react';

const brandLogoMark = `${process.env.PUBLIC_URL || ''}/brand-logo-mark.png`;
const brandMaroon = '#6B1428';
const brandMaroonLight = '#8B2540';
const brandCream = '#FDF8F3';
const brandInk = '#1A1A1A';
const brandMuted = '#6B5344';

export const flowCanvas = brandCream;

/** White pill input used across the one-question-per-screen flow. */
export const flowInputCls = 'w-full py-4 px-4 rounded-2xl border border-[#E8DDD4] bg-white text-base text-[#1A1A1A] placeholder:text-[#A69384] focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/12 transition-all';

/** Country-code trigger — same border/radius/type as flowInputCls; height via parent stretch. */
export const flowPhoneCodeTriggerCls = 'w-full flex-1 flex items-center justify-center gap-1 px-2 rounded-2xl border border-[#E8DDD4] bg-white text-base leading-normal text-[#1A1A1A] focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/12 transition-all';

export const flowPhoneCodeWrapperCls = 'relative w-[92px] flex-shrink-0 self-stretch flex';

/** Plain-language explainer of the creator / candidate model on the signup brand panel. */
const SIGNUP_BRAND_HIGHLIGHTS = [
  {
    icon: Users,
    title: 'Anyone can create the profile',
    description: 'You, a parent, sibling or friend can create one shared candidate profile.',
  },
  {
    icon: Heart,
    title: 'One shared profile',
    description: 'The candidate gets their own login from an email invite. After they join, both of you can update the same profile.',
  },
  {
    icon: MessageCircle,
    title: 'Only the candidate chats',
    description: 'Matches stay private to the bride or groom — only they can chat.',
  },
];

/**
 * Ordered sub-screens for signup Step 1.
 * Self (own profile): name → gender → DOB → contact → OTP → password.
 * Non-Self collects both names once on the creator pass, then skips identity
 * on the candidate pass. Only the person creating the account is verified;
 * an invited candidate verifies their own contact details when accepting.
 * Creator relation/gender are collected on identity (quick pick + title).
 * Candidate gender is skipped when implied by Son/Daughter/Brother/Sister;
 * only Other asks gender explicitly.
 */
export function getAccountScreens(profileFor, phase) {
  if (profileFor === 'Self') return ['identity', 'gender', 'dob', 'contact', 'verify', 'password'];
  if (phase === 'creator') return ['identity', 'contact', 'verify', 'password'];
  if (profileFor === 'Other') return ['contact', 'gender', 'dob'];
  return ['contact', 'dob'];
}

/** True only when both channels are verified and server proofs are stored. */
export function hasSignupOtpProofs(verification = {}, profileFor, phase) {
  const isCreator = profileFor !== 'Self' && phase === 'creator';
  if (isCreator) {
    return Boolean(
      verification.creatorEmailVerified
      && verification.creatorPhoneVerified
      && verification.creatorEmailProof
      && verification.creatorPhoneProof,
    );
  }
  return Boolean(
    verification.candidateEmailVerified
    && verification.candidatePhoneVerified
    && verification.candidateEmailProof
    && verification.candidatePhoneProof,
  );
}

/** Never restore or advance past verify without valid OTP proofs. */
export function clampSignupAccountScreen(screenIndex, profileFor, phase, verification = {}) {
  const screens = getAccountScreens(profileFor, phase);
  const safeIndex = Math.min(Math.max(Number(screenIndex) || 0, 0), screens.length - 1);
  const verifyIdx = screens.indexOf('verify');
  const passwordIdx = screens.indexOf('password');
  if (verifyIdx < 0 || passwordIdx < 0) return safeIndex;
  if (!hasSignupOtpProofs(verification, profileFor, phase) && safeIndex >= passwordIdx) {
    return verifyIdx;
  }
  return safeIndex;
}

/** Gender implied by who the profile is for — empty when the user must choose. */
export function genderFromProfileFor(profileFor) {
  if (profileFor === 'Son' || profileFor === 'Brother') return 'Male';
  if (profileFor === 'Daughter' || profileFor === 'Sister') return 'Female';
  return '';
}

/** Gender implied by creator relation — empty for Guardian / Friend / Other. */
export function genderFromCreatorRelation(relation) {
  const value = String(relation || '').trim();
  if (value === 'Father' || value === 'Brother') return 'Male';
  if (value === 'Mother' || value === 'Sister') return 'Female';
  if (/^Uncle/i.test(value)) return 'Male';
  if (/^Aunt/i.test(value)) return 'Female';
  return '';
}

function candidateLabel(profileFor, profileForOther) {
  if (profileFor === 'Self') return 'you';
  if (profileFor === 'Other') return (profileForOther || 'the candidate').trim();
  return `your ${profileFor.toLowerCase()}`;
}

function possessive(label) {
  if (label === 'you') return 'your';
  return label.endsWith('s') ? `${label}'` : `${label}'s`;
}

function capitalise(text) {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

/**
 * Contextual labels for the Non-Self paired name screen.
 * When the creator relation is known (e.g. Father), the first field becomes
 * "Father's name"; the second always follows who the profile is for.
 */
export function getPairedNameLabels(profileFor, profileForOther, creatorRelation) {
  const relation = String(creatorRelation || '').trim();
  const shortRelation = relation
    .replace(/^Uncle\s*\((.+)\)$/i, '$1')
    .replace(/^Aunt\s*\((.+)\)$/i, '$1');

  let creator = 'Your name';
  if (relation === 'Father') creator = "Father's name";
  else if (relation === 'Mother') creator = "Mother's name";
  else if (relation === 'Brother') creator = "Your name (brother)";
  else if (relation === 'Sister') creator = "Your name (sister)";
  else if (relation && relation !== 'Other' && relation !== 'Guardian' && relation !== 'Friend') {
    creator = `${shortRelation}'s name`;
  } else if (relation === 'Guardian' || relation === 'Friend') {
    creator = 'Your name';
  }

  const candidateByProfile = {
    Son: "Son's name",
    Daughter: "Daughter's name",
    Brother: "Brother's name",
    Sister: "Sister's name",
  };
  const otherLabel = String(profileForOther || '').trim();
  const candidate = candidateByProfile[profileFor]
    || (otherLabel ? `${otherLabel}'s name` : "Candidate's name");

  return { creator, candidate };
}

/** Quick relation choices shown above the paired name fields. */
export function getCreatorRelationQuickOptions(profileFor) {
  if (profileFor === 'Son' || profileFor === 'Daughter') {
    return ['Father', 'Mother', 'Guardian'];
  }
  if (profileFor === 'Brother' || profileFor === 'Sister') {
    return ['Brother', 'Sister', 'Guardian'];
  }
  return null;
}

export function getAccountScreenCopy(screen, { profileFor, profileForOther, phase }) {
  const isSelf = profileFor === 'Self';
  const isCreatorPhase = !isSelf && phase === 'creator';
  const first = isCreatorPhase || isSelf;
  const who = candidateLabel(profileFor, profileForOther);
  const whose = possessive(who);

  if (screen === 'identity') {
    if (isSelf) {
      return {
        title: "What's your name?",
        subtitle: 'This is how you appear to families you connect with.',
        footnote: 'You can always update this later.',
      };
    }
    if (isCreatorPhase) {
      return {
        title: `Your name and ${whose}`,
        subtitle: 'Enter both names the way they should appear on the profile.',
        footnote: 'You can always update these later.',
      };
    }
    return {
      title: `What's ${whose} name?`,
      subtitle: 'Enter the name as it should appear on the profile.',
      footnote: 'You can always update this later.',
    };
  }

  if (screen === 'contact') {
    return first
      ? {
        title: 'How can we reach you?',
        subtitle: 'We verify both so every profile on WaniConnect stays genuine.',
        footnote: 'We never show your email or number on your profile.',
      }
      : {
        title: `How can we reach ${who}?`,
        subtitle: `We'll email ${who} an invitation to create their own login for this shared profile.`,
        footnote: 'After they join, both of you can access and update the profile. Only they can chat with matches.',
      };
  }

  if (screen === 'verify') {
    return first
      ? {
        title: 'Enter your codes',
        subtitle: 'We sent a 6-digit code to your email address and your WhatsApp number.',
        footnote: 'Both codes are needed before we can continue.',
      }
      : {
        title: `Verify ${whose} details`,
        subtitle: `We sent a 6-digit code to the email address and WhatsApp number you entered for ${who}.`,
        footnote: 'Both codes are needed before we can continue.',
      };
  }

  if (screen === 'gender') {
    return first
      ? {
        title: 'How do you identify?',
        subtitle: 'This helps us show the right matches.',
        footnote: 'You can always update this later.',
      }
      : {
        title: `How does ${who} identify?`,
        subtitle: 'This helps us show the right matches.',
        footnote: 'You can always update this later.',
      };
  }

  if (screen === 'dob') {
    return first
      ? {
        title: "When's your birthday?",
        subtitle: 'We use this for age matching and kundali.',
        footnote: 'We only show age to matches, never the full date.',
      }
      : {
        title: `When is ${whose} birthday?`,
        subtitle: 'We use this for age matching and kundali.',
        footnote: 'We only show age to matches, never the full date.',
      };
  }

  if (screen === 'profileFor') {
    return {
      title: 'Who is this profile for?',
      subtitle: 'Choose whether you are creating your own profile, or one shared profile for someone you know.',
      footnote: 'One creator and one candidate share a single profile. Only the candidate can chat with matches.',
    };
  }

  return {
    title: 'Create a password',
    subtitle: 'You will use this with your email address to sign in.',
    footnote: 'At least 6 letters, 1 number and 1 special character.',
  };
}

export { candidateLabel, possessive, capitalise };

function FlowBrandMark({ light = false, size = 'sm' }) {
  const large = size === 'lg';
  return (
    <span className={`flex items-center min-w-0 ${large ? 'gap-3' : 'gap-1.5'}`}>
      <img
        src={brandLogoMark}
        alt=""
        className={`object-contain flex-shrink-0 ${large ? 'h-14 w-14' : 'h-7 w-7'}`}
        decoding="async"
      />
      <span className="min-w-0">
        <span
          className={`block font-bold leading-none truncate ${large ? 'text-xl' : 'text-[14px]'}`}
          style={{ color: light ? '#FFFFFF' : brandInk }}
        >
          <span
            style={{
              fontFamily: "'Noto Serif Devanagari', serif",
              color: light ? '#E8D5A3' : brandMaroon,
            }}
          >
            वाणी
          </span>
          {' '}Connect
        </span>
        {large && (
          <span
            className="mt-1.5 block text-[11px] font-semibold"
            style={{ color: light ? 'rgba(255,255,255,0.6)' : brandMuted }}
          >
            Where traditions meet connections
          </span>
        )}
      </span>
    </span>
  );
}

function FlowProgressRail({ value, onDark = false, thick = false }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-label={`${Math.round(pct)} percent complete`}
      className={`w-full rounded-full overflow-hidden ${thick ? 'h-[6px]' : 'h-[3px]'}`}
      style={{ background: onDark ? 'rgba(255,255,255,0.22)' : '#E8DDD4' }}
    >
      <div
        className="h-full rounded-full transition-[width] duration-300 ease-out"
        style={{
          width: `${pct}%`,
          background: onDark
            ? 'linear-gradient(90deg, #FFFFFF, rgba(255,255,255,0.75))'
            : `linear-gradient(90deg, ${brandMaroon}, ${brandMaroonLight})`,
        }}
      />
    </div>
  );
}

/**
 * One-question-per-screen shell for signup / login.
 * Mobile & PWA: full-bleed cream column.
 * Desktop (lg+): maroon brand panel + wider content.
 * variant="signin" drops the stepper / progress chrome used by signup.
 */
export function FlowScreen({
  progress,
  stepLabel,
  title,
  subtitle,
  children,
  footnote,
  footnoteIcon: FootnoteIcon = Eye,
  onNext,
  nextDisabled = false,
  nextLoading = false,
  nextLabel,
  onBack,
  showBack = true,
  onSkip,
  skipLabel = 'Skip',
  bodyKey,
  /** Extra classes for the children wrapper (e.g. desktop option grids). */
  contentClassName = '',
  /** "signup" keeps step progress; "signin" is a normal auth form. */
  variant = 'signup',
  /** Optional left-panel copy overrides (signin / recovery). */
  brandEyebrow,
  brandHeadline,
  brandSubhead,
  /** Optional trust / feature rows on the maroon panel (signin / recovery). */
  brandHighlights,
  /** Small label above the form title (e.g. "Account"). */
  titleEyebrow,
}) {
  const isSignIn = variant === 'signin';
  const panelEyebrow = brandEyebrow ?? (isSignIn ? 'Welcome back' : 'How it works');
  const panelHeadline = brandHeadline ?? (isSignIn ? 'Your journey continues here.' : 'Find a match that feels like home.');
  const panelSubhead = brandSubhead ?? (isSignIn
    ? 'Sign in with the email or WhatsApp number linked to your creator or candidate account.'
    : 'A few clear questions, one screen at a time. Here is how it works.');
  const highlights = Array.isArray(brandHighlights)
    ? brandHighlights
    : (isSignIn ? [] : SIGNUP_BRAND_HIGHLIGHTS);

  const nextButton = isSignIn ? (
    <button
      type="button"
      onClick={onNext}
      disabled={nextDisabled || nextLoading}
      className="w-full min-h-14 rounded-2xl flex items-center justify-center gap-2 text-[16px] font-bold text-white transition-all disabled:opacity-40 active:scale-[0.99] hover:opacity-95"
      style={{
        background: `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})`,
        boxShadow: '0 6px 20px rgba(107,20,40,0.28)',
      }}
    >
      {nextLoading ? (
        <span className="w-5 h-5 rounded-full border-2 border-white/35 border-t-white animate-spin" />
      ) : (
        nextLabel || 'Sign in'
      )}
    </button>
  ) : (
    <button
      type="button"
      onClick={onNext}
      disabled={nextDisabled || nextLoading}
      aria-label="Continue"
      className="flex-shrink-0 w-14 h-14 rounded-full flex items-center justify-center text-white transition-all disabled:opacity-40 active:scale-95 hover:opacity-95"
      style={{
        background: `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})`,
        boxShadow: '0 6px 20px rgba(107,20,40,0.32)',
      }}
    >
      {nextLoading ? (
        <span className="w-5 h-5 rounded-full border-2 border-white/35 border-t-white animate-spin" />
      ) : (
        <ChevronRight className="w-6 h-6" strokeWidth={2.5} />
      )}
    </button>
  );

  const footerLeft = onSkip ? (
    <button
      type="button"
      onClick={onSkip}
      className="text-[15px] font-semibold underline underline-offset-4 py-2"
      style={{ color: brandMuted }}
    >
      {skipLabel}
    </button>
  ) : footnote ? (
    <p className="flex items-start gap-2 text-[13px] leading-snug" style={{ color: brandMuted }}>
      <FootnoteIcon className="w-4 h-4 mt-[1px] flex-shrink-0" />
      <span>{footnote}</span>
    </p>
  ) : null;

  return (
    <div
      className="fixed inset-0 z-[55] flex flex-col lg:flex-row overflow-hidden"
      style={{ backgroundColor: brandCream, colorScheme: 'light' }}
    >
      {/* Desktop brand panel — flat colour block, type-led (Bumble style) */}
      <aside
        className="hidden lg:flex lg:w-[40%] xl:w-[38%] flex-col relative overflow-hidden text-white flex-shrink-0"
        style={{ backgroundColor: brandMaroon }}
      >
        <div className="relative z-10 flex flex-col h-full min-h-0 overflow-y-auto px-10 xl:px-14 py-10">
          <div className="flex-shrink-0">
            <FlowBrandMark light size="lg" />
          </div>
          <div className="mt-auto max-w-md pb-1">
            <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#E8D5A3] mb-4">
              {panelEyebrow}
            </p>
            <h2 className="text-[34px] xl:text-[42px] font-bold leading-[1.06] tracking-[-0.02em] text-white">
              {panelHeadline}
            </h2>
            <p className="mt-4 text-[16px] leading-relaxed text-white/75">
              {panelSubhead}
            </p>
            {highlights.length > 0 && (
              <div className="mt-8 space-y-5">
                {highlights.map(({ icon: Icon, title: itemTitle, description }) => (
                  <div key={itemTitle} className="flex items-start gap-3.5">
                    {Icon ? (
                      <span
                        className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full"
                        style={{ backgroundColor: '#E8D5A3', color: brandMaroon }}
                      >
                        <Icon className="h-4 w-4" strokeWidth={2.5} />
                      </span>
                    ) : null}
                    <div className="min-w-0">
                      <p className="text-[15px] font-bold leading-snug text-white">{itemTitle}</p>
                      {description ? (
                        <p className="mt-1 text-[13px] leading-snug text-white/65">{description}</p>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {!isSignIn && (
              <div className="mt-9 flex items-center gap-3.5">
                <div className="w-[160px] flex-shrink-0">
                  <FlowProgressRail value={progress} onDark thick />
                </div>
                <p className="text-[13px] font-semibold text-white/60 tabular-nums">
                  {Math.round(Math.max(0, Math.min(100, Number(progress) || 0)))}% complete
                </p>
              </div>
            )}
          </div>
          {isSignIn && (
            <p className="relative z-10 mt-9 text-[13px] leading-relaxed text-white/55">
              Your password is encrypted and never shared with anyone.
            </p>
          )}
        </div>
      </aside>

      {/* Content column */}
      <div className="relative z-10 flex flex-col h-full w-full lg:flex-1 min-w-0 min-h-0 lg:items-center">
        <div className={`flex flex-col h-full w-full min-h-0 ${isSignIn ? 'lg:max-w-[600px]' : 'lg:max-w-[720px]'}`}>
          {/* Mobile / PWA header */}
          <div className="px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 flex-shrink-0 lg:hidden">
            <div className={`flex items-center gap-2 min-h-[36px] ${isSignIn ? '' : 'mb-3'}`}>
              {showBack && onBack ? (
                <button
                  type="button"
                  onClick={onBack}
                  aria-label="Go back"
                  className="-ml-2 p-2 rounded-full hover:bg-black/[0.04] active:bg-black/[0.06] transition-colors flex-shrink-0"
                >
                  <ChevronLeft className="w-6 h-6" style={{ color: brandInk }} />
                </button>
              ) : (
                <span className="w-1" aria-hidden />
              )}

              <FlowBrandMark />
            </div>
            {!isSignIn && <FlowProgressRail value={progress} />}
          </div>

          {/* Desktop content chrome — signup only */}
          {!isSignIn && (
            <div className="hidden lg:flex flex-shrink-0 items-center justify-between gap-4 px-10 xl:px-12 pt-8 pb-2">
              <div className="flex items-center gap-2 min-w-0">
                {showBack && onBack ? (
                  <button
                    type="button"
                    onClick={onBack}
                    aria-label="Go back"
                    className="-ml-2 p-2 rounded-full hover:bg-black/[0.04] transition-colors flex-shrink-0"
                  >
                    <ChevronLeft className="w-6 h-6" style={{ color: brandInk }} />
                  </button>
                ) : null}
                {stepLabel ? (
                  <span
                    className="text-[12px] font-bold uppercase tracking-[0.14em]"
                    style={{ color: '#A69384' }}
                  >
                    {stepLabel}
                  </span>
                ) : null}
              </div>
              <div className="w-36 flex-shrink-0">
                <FlowProgressRail value={progress} />
              </div>
            </div>
          )}
          {isSignIn && (
            <div className="hidden lg:block flex-shrink-0 px-10 xl:px-12 pt-8 pb-2">
              {showBack && onBack ? (
                <button
                  type="button"
                  onClick={onBack}
                  aria-label="Go back"
                  className="-ml-2 p-2 rounded-full hover:bg-black/[0.04] transition-colors"
                >
                  <ChevronLeft className="w-6 h-6" style={{ color: brandInk }} />
                </button>
              ) : (
                <div className="h-2" aria-hidden />
              )}
            </div>
          )}

          <div
            key={bodyKey}
            className={`flex-1 overflow-y-auto overscroll-contain px-5 pb-5 lg:px-10 xl:px-12 lg:pb-6 ${
              isSignIn ? 'lg:pt-14 xl:pt-16' : ''
            }`}
          >
            <div>
              {titleEyebrow ? (
                <p
                  className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.16em]"
                  style={{ color: brandMaroon }}
                >
                  {titleEyebrow}
                </p>
              ) : null}
              <h1
                className="text-[29px] lg:text-[34px] leading-[1.16] font-bold tracking-[-0.02em]"
                style={{ color: brandInk }}
              >
                {title}
              </h1>
              {subtitle && (
                <p
                  className="mt-3 text-[15px] lg:text-[16px] leading-relaxed max-w-xl"
                  style={{ color: brandMuted }}
                >
                  {subtitle}
                </p>
              )}
              <div className={`mt-7 space-y-4 ${contentClassName}`.trim()}>{children}</div>

              {isSignIn && (
                <div className="mt-8 flex flex-col gap-3 pb-2">
                  {nextButton}
                  {onSkip ? (
                    <p className="text-center text-[14px]" style={{ color: brandMuted }}>
                      New here?{' '}
                      <button
                        type="button"
                        onClick={onSkip}
                        className="font-semibold underline underline-offset-4"
                        style={{ color: brandMaroon }}
                      >
                        {skipLabel}
                      </button>
                    </p>
                  ) : footerLeft}
                </div>
              )}
            </div>
          </div>

          {!isSignIn && (
            <div className="flex-shrink-0 flex items-end justify-between gap-4 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] lg:px-10 xl:px-12 lg:pb-10">
              <div className="min-w-0 flex-1">{footerLeft}</div>
              {nextButton}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** White selectable card with a trailing radio / check indicator. */
export function FlowOptionCard({ title, description, selected, onSelect }) {
  return (
    <button
      type="button"
      role="radio"
      onClick={onSelect}
      aria-checked={selected}
      className={`w-full min-h-[56px] text-left rounded-2xl bg-white border px-4 py-4 transition-all active:scale-[0.99] flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] focus-visible:ring-offset-2 ${
        selected
          ? 'border-[#6B1428] shadow-[0_4px_16px_rgba(107,20,40,0.13)]'
          : 'border-[#E8DDD4] shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:border-[#DACDC1]'
      }`}
    >
      <span className="flex-1 min-w-0">
        <span className="block text-[17px] font-semibold leading-snug" style={{ color: brandInk }}>
          {title}
        </span>
        {description && (
          <span className="mt-1 block text-[13px] leading-snug" style={{ color: brandMuted }}>
            {description}
          </span>
        )}
      </span>

      <span
        className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all ${
          selected ? 'border-[#6B1428] bg-[#6B1428]' : 'border-[#DACDC1] bg-white'
        }`}
        aria-hidden
      >
        {selected && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
      </span>
    </button>
  );
}

/** Small label + optional helper/error text around a flow input. */
export function FlowField({ label, hint, error, children, optional }) {
  return (
    <div>
      {label && (
        <label className="block text-[13px] font-bold uppercase tracking-[0.08em] mb-2" style={{ color: '#8C7A6B' }}>
          {label}
          {optional && <span className="font-medium normal-case tracking-normal text-[#A69384]"> (optional)</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 text-[13px] text-[#DC2626]" role="alert">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-[13px]" style={{ color: brandMuted }}>{hint}</p>
      ) : null}
    </div>
  );
}

/** Six discrete OTP boxes with sequential fill, backspace and paste support. */
export function OtpBoxes({
  value = '',
  onChange,
  length = 6,
  disabled = false,
  label,
  onComplete,
}) {
  const inputsRef = useRef([]);
  const completedRef = useRef('');

  useEffect(() => {
    if (disabled) return;
    if (String(value).length !== length) {
      completedRef.current = '';
      return;
    }
    if (completedRef.current === value) return;
    completedRef.current = value;
    onComplete?.(value);
  }, [value, length, disabled, onComplete]);

  const focusAt = (index) => {
    const target = inputsRef.current[Math.max(0, Math.min(index, length - 1))];
    target?.focus();
    target?.select?.();
  };

  const handleChange = (index, raw) => {
    const digits = raw.replace(/\D/g, '');
    if (!digits) return;
    const next = (value.slice(0, index) + digits + value.slice(index + digits.length)).slice(0, length);
    onChange(next);
    focusAt(index + digits.length);
  };

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace') {
      event.preventDefault();
      if (value[index]) {
        onChange(value.slice(0, index) + value.slice(index + 1));
        return;
      }
      if (index > 0) {
        onChange(value.slice(0, index - 1) + value.slice(index));
        focusAt(index - 1);
      }
      return;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusAt(index - 1);
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusAt(index + 1);
    }
  };

  const handlePaste = (event) => {
    const digits = (event.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, length);
    if (!digits) return;
    event.preventDefault();
    onChange(digits);
    focusAt(digits.length);
  };

  return (
    <div className="flex gap-2" role="group" aria-label={label || 'One-time code'} style={{ colorScheme: 'light' }}>
      {Array.from({ length }, (_, index) => (
        <input
          key={index}
          ref={(el) => { inputsRef.current[index] = el; }}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={1}
          disabled={disabled}
          value={value[index] || ''}
          aria-label={`${label || 'Code'} digit ${index + 1}`}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          className={`flex-1 min-w-0 h-14 text-center text-[22px] font-bold rounded-2xl border bg-white text-[#1A1A1A] transition-all focus:outline-none disabled:opacity-50 [color-scheme:light] ${
            value[index]
              ? 'border-[#6B1428]'
              : 'border-[#E8DDD4] focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/12'
          }`}
        />
      ))}
    </div>
  );
}

function splitIso(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!match) return { day: '', month: '', year: '' };
  return { year: match[1], month: match[2], day: match[3] };
}

/** Returns an ISO date only when the three parts form a real calendar date. */
export function partsToIso({ day, month, year }) {
  if (year?.length !== 4 || !month || !day) return '';
  const d = Number(day);
  const m = Number(month);
  const y = Number(year);
  if (!d || !m || !y || m < 1 || m > 12 || d < 1 || d > 31) return '';
  const candidate = new Date(Date.UTC(y, m - 1, d));
  if (candidate.getUTCFullYear() !== y || candidate.getUTCMonth() !== m - 1 || candidate.getUTCDate() !== d) {
    return '';
  }
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** Bumble-style DD / MM / YYYY birthday entry that emits an ISO date. */
export function DobFields({ value, onChange }) {
  const [parts, setParts] = useState(() => splitIso(value));
  const emittedRef = useRef(value || '');
  const monthRef = useRef(null);
  const yearRef = useRef(null);

  useEffect(() => {
    if ((value || '') !== emittedRef.current) {
      setParts(splitIso(value));
      emittedRef.current = value || '';
    }
  }, [value]);

  const update = (key, raw, maxLen, nextRef) => {
    const digits = raw.replace(/\D/g, '').slice(0, maxLen);
    const next = { ...parts, [key]: digits };
    setParts(next);
    const iso = partsToIso(next);
    emittedRef.current = iso;
    onChange(iso);
    if (digits.length === maxLen) nextRef?.current?.focus();
  };

  const boxCls = 'w-full h-14 text-center text-[20px] font-semibold rounded-2xl border border-[#E8DDD4] bg-white text-[#1A1A1A] placeholder:text-[#C9B8A8] focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/12 transition-all';

  return (
    <div className="flex gap-3">
      <div className="w-[84px]">
        <label className="block text-[12px] font-semibold mb-1.5" style={{ color: brandMuted }}>Day</label>
        <input
          type="text"
          inputMode="numeric"
          placeholder="DD"
          value={parts.day}
          onChange={(e) => update('day', e.target.value, 2, monthRef)}
          className={boxCls}
        />
      </div>
      <div className="w-[84px]">
        <label className="block text-[12px] font-semibold mb-1.5" style={{ color: brandMuted }}>Month</label>
        <input
          ref={monthRef}
          type="text"
          inputMode="numeric"
          placeholder="MM"
          value={parts.month}
          onChange={(e) => update('month', e.target.value, 2, yearRef)}
          className={boxCls}
        />
      </div>
      <div className="flex-1 min-w-0">
        <label className="block text-[12px] font-semibold mb-1.5" style={{ color: brandMuted }}>Year</label>
        <input
          ref={yearRef}
          type="text"
          inputMode="numeric"
          placeholder="YYYY"
          value={parts.year}
          onChange={(e) => update('year', e.target.value, 4, null)}
          className={boxCls}
        />
      </div>
    </div>
  );
}
