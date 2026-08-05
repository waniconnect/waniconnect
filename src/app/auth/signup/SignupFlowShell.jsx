import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle, Check, ChevronLeft, Eye, Heart, Info, Languages, MessageCircle, UserRound, Users,
} from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '../../components/ui/popover';
import {
  childPlain,
  childWhose,
  nameGenitiveMr,
  nameLocativeMr,
  normalizeCreatorSignupLang,
} from './signupCreatorI18n';
import { HEIGHTS } from '../../../config/constants';
import { LanguageToggle } from '../../common/navbar';

const brandLogoMark = `${process.env.PUBLIC_URL || ''}/brand-logo-mark.png`;
const brandMaroon = '#6B1428';
const brandMaroonLight = '#8B2540';
const brandCream = '#FDF8F3';
const brandInk = '#1A1A1A';
const brandMuted = '#6B5344';

export const flowCanvas = brandCream;

/** White pill input used across the one-question-per-screen flow. */
export const flowInputCls = 'w-full py-4 px-4 rounded-2xl border border-[#E8DDD4] bg-white text-base text-[#1A1A1A] placeholder:text-[#A69384] focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/12 transition-all';

/** Applied with flowInputCls when a field fails validation. */
export const flowInputErrorCls = 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/15';

/** Country-code trigger — same border/radius/type as flowInputCls; height via parent stretch. */
export const flowPhoneCodeTriggerCls = [
  'w-full flex-1 flex items-center justify-center gap-1.5 px-2 rounded-2xl',
  'border border-[#E8DDD4] bg-white text-base font-semibold leading-none tabular-nums text-[#4A0D1C]',
  'hover:border-[#6B1428] focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/12',
  'transition-all touch-manipulation shadow-none',
].join(' ');

export const flowPhoneCodeErrorCls = 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/15 hover:border-[#DC2626]';

/** Scroll to and focus the first invalid field in the current flow screen. */
export function focusFlowField(fieldKey) {
  if (!fieldKey || typeof document === 'undefined') return;
  const root = document.querySelector(`[data-flow-field="${fieldKey}"]`);
  if (!root) return;
  root.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const focusable = root.matches('input, textarea, select, button')
    ? root
    : root.querySelector('input, textarea, select, button, [tabindex]:not([tabindex="-1"])');
  if (focusable && typeof focusable.focus === 'function') {
    try {
      focusable.focus({ preventScroll: true });
    } catch {
      focusable.focus();
    }
  }
}

/** Persistent form-level alert for API errors (not field validation). */
export function FlowFormAlert({ message }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 flex items-start gap-2.5"
    >
      <AlertCircle className="w-4 h-4 text-[#DC2626] flex-shrink-0 mt-0.5" strokeWidth={2.25} />
      <p className="text-[13px] leading-snug text-[#B91C1C]">{message}</p>
    </div>
  );
}

export const flowPhoneCodeWrapperCls = 'relative w-[112px] flex-shrink-0 self-stretch flex';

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
    description: 'The candidate gets their own login from a WhatsApp invite. After they join, both of you can update the same profile.',
  },
  {
    icon: MessageCircle,
    title: 'Only the candidate chats',
    description: 'Matches stay private to the bride or groom — only they can chat.',
  },
];

/**
 * Ordered sub-screens for signup Step 1.
 * Self (own profile): name → gender → DOB → height → marital → education → employment →
 * location → contact → OTP → password.
 * Non-Self: creator pass collects names + creator contact/OTP/password; candidate pass
 * then collects the candidate's contact, DOB, and the same early profile fields (height,
 * marital, education, employment, location) from the creator's point of view.
 * Candidate gender is skipped when implied by Son/Daughter/Brother/Sister;
 * only Other asks gender explicitly.
 */
export function getAccountScreens(profileFor, phase) {
  if (profileFor === 'Self') {
    return ['identity', 'gender', 'dob', 'height', 'maritalStatus', 'education', 'employment', 'location', 'contact', 'verify', 'password'];
  }
  if (phase === 'creator') return ['identity', 'contact', 'verify'];
  const candidateBasics = ['height', 'maritalStatus', 'education', 'employment', 'location'];
  if (profileFor === 'Other') return ['contact', 'gender', 'dob', ...candidateBasics];
  return ['contact', 'dob', ...candidateBasics];
}

/** True when WhatsApp is verified and the signup phone proof is stored. */
export function hasSignupOtpProofs(verification = {}, profileFor, phase) {
  const isCreator = profileFor !== 'Self' && phase === 'creator';
  if (isCreator) {
    return Boolean(
      verification.creatorPhoneVerified
      && verification.creatorPhoneProof,
    );
  }
  return Boolean(
    verification.candidatePhoneVerified
    && verification.candidatePhoneProof,
  );
}

/** Never restore or advance past verify without valid OTP proofs. */
export function clampSignupAccountScreen(screenIndex, profileFor, phase, verification = {}) {
  const screens = getAccountScreens(profileFor, phase);
  const safeIndex = Math.min(Math.max(Number(screenIndex) || 0, 0), screens.length - 1);
  const verifyIdx = screens.indexOf('verify');
  const passwordIdx = screens.indexOf('password');
  if (verifyIdx < 0) return safeIndex;
  if (passwordIdx < 0) {
    // Creator flow ends at verify — do not advance past it without OTP proofs.
    if (!hasSignupOtpProofs(verification, profileFor, phase) && safeIndex > verifyIdx) {
      return verifyIdx;
    }
    return safeIndex;
  }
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
  if (relation === 'Father') creator = 'Your name (father)';
  else if (relation === 'Mother') creator = 'Your name (mother)';
  else if (relation === 'Brother') creator = 'Your name (brother)';
  else if (relation === 'Sister') creator = 'Your name (sister)';
  else if (relation === 'Guardian') creator = 'Your name (guardian)';
  else if (relation === 'Friend') creator = 'Your name (friend)';
  else if (relation && relation !== 'Other') {
    creator = `Your name (${shortRelation.toLowerCase()})`;
  } else if (relation === 'Other') {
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
    return ['Father', 'Mother'];
  }
  if (profileFor === 'Brother' || profileFor === 'Sister') {
    return ['Brother', 'Sister'];
  }
  return null;
}

function joinDisplayName(firstName, lastName, fallback = '') {
  const joined = [firstName, lastName].map((part) => String(part || '').trim()).filter(Boolean).join(' ');
  return joined || fallback;
}

function namePossessive(fullName) {
  const name = String(fullName || '').trim();
  if (!name) return '';
  return name.endsWith('s') || name.endsWith('S') ? `${name}'` : `${name}'s`;
}

function getAccountScreenCopyMr(screen, ctx) {
  const {
    profileFor, profileForOther, phase,
    creatorFirstName, creatorLastName, candidateFirstName, candidateLastName,
  } = ctx;
  const isCreatorPhase = phase === 'creator';
  const child = childPlain(profileFor, profileForOther, 'mr');
  const whose = childWhose(profileFor, profileForOther, 'mr');
  const creatorName = joinDisplayName(creatorFirstName, creatorLastName, '');
  const candidateName = joinDisplayName(candidateFirstName, candidateLastName, '');
  const creatorRef = creatorName ? nameLocativeMr(creatorName) : 'तुमचा';
  const candidateRef = candidateName ? nameLocativeMr(candidateName) : whose;
  const creatorGen = creatorName ? nameGenitiveMr(creatorName) : 'तुमचे';
  const candidateGen = candidateName ? nameGenitiveMr(candidateName) : whose;
  const possessiveLabel = candidateName ? candidateGen : whose;
  const subjectLabel = candidateName ? candidateName : child;

  if (screen === 'identity') {
    if (isCreatorPhase) {
      return {
        title: 'आधी तुमचे नाव, मग त्यांचे नाव',
        subtitle: '',
        footnote: '',
        guide: {
          tone: 'both',
          tip: `आधी तुमचे नाव लिहा. मग ${whose} नाव लिहा.`,
          title: 'सोपी सूचना',
          detail: `वरील चौकट = तुम्ही. खालची चौकट = ${child} (लग्नाच्या प्रोफाइलसाठी).`,
        },
      };
    }
    return {
      title: `${whose} नाव काय आहे?`,
      subtitle: '',
      footnote: '',
      guide: {
        tone: 'them',
        tip: `इथे ${whose} नाव लिहा — तुमचे नाव नाही.`,
        title: 'कोणाचे नाव?',
        detail: `हे ${whose} नाव प्रोफाइलवर दिसेल.`,
      },
    };
  }

  if (screen === 'contact') {
    if (isCreatorPhase) {
      const tip = creatorName
        ? `${creatorRef} WhatsApp टाका. ${whose} WhatsApp इथे टाकू नका.`
        : `तुमचा WhatsApp टाका — ${whose} नाही.`;
      return {
        title: creatorName ? `${creatorGen} WhatsApp` : 'तुमचा WhatsApp',
        subtitle: 'सत्यापनासाठी WhatsApp वर वन-टाइम कोड पाठवू.',
        footnote: '',
        guide: {
          tone: 'you',
          tip,
          title: 'हे तुमच्यासाठी आहे',
          detail: candidateName
            ? `${candidateGen} WhatsApp पुढच्या पायरीवर — आमंत्रणासाठी.`
            : `${whose} WhatsApp पुढच्या पायरीवर — आमंत्रणासाठी.`,
        },
      };
    }
    const tip = creatorName && candidateName
      ? `${candidateRef} WhatsApp टाका. ${creatorRef} WhatsApp इथे टाकू नका.`
      : `आता ${whose} WhatsApp टाका — तुमचे नाही.`;
    return {
      title: candidateName ? `${candidateGen} WhatsApp` : `${whose} WhatsApp`,
      subtitle: 'या क्रमांकावर आमंत्रण WhatsApp वर जाईल.',
      footnote: '',
      guide: {
        tone: 'them',
        tip,
        title: candidateName ? `${candidateName} यांची माहिती` : `${child} यांची माहिती`,
        detail: creatorName
          ? `${creatorName} यांच्याहून वेगळा क्रमांक वापरा.`
          : 'तुमच्याहून वेगळा क्रमांक वापरा.',
      },
    };
  }

  if (screen === 'verify') {
    if (isCreatorPhase) {
      return {
        title: 'तुमचे कोड टाका',
        subtitle: '',
        footnote: '',
        guide: {
          tone: 'you',
          tip: creatorName
            ? `${creatorGen} ईमेल आणि WhatsApp मध्ये कोड पहा.`
            : 'तुमच्या ईमेल आणि WhatsApp मध्ये कोड पहा.',
          title: 'कुठे पाहायचे?',
          detail: candidateName
            ? `${creatorName || 'तुम्ही'} यांचे मेसेज उघडा — ${candidateName} यांचे नाही.`
            : 'तुमचे मेसेज उघडा — मुलाचे/मुलीचे नाही.',
        },
      };
    }
    return {
      title: candidateName ? `${candidateGen} पडताळणी` : `${whose} पडताळणी`,
      subtitle: '',
      footnote: '',
      guide: {
        tone: 'them',
        tip: candidateName
          ? `${candidateName} यांच्यासाठी कोड पाठवले आहेत. गरज असल्यास त्यांना विचारा.`
          : `${child} यांच्यासाठी कोड पाठवले आहेत. गरज असल्यास विचारा.`,
        title: 'या कोडबद्दल',
        detail: `${candidateGen} ईमेल आणि WhatsApp वर गेले आहेत.`,
      },
    };
  }

  if (screen === 'gender') {
    return {
      title: `${possessiveLabel} लिंग काय आहे?`,
      subtitle: '',
      footnote: '',
      guide: {
        tone: 'them',
        tip: `${possessiveLabel} लिंग निवडा — तुमचे नाही.`,
      },
    };
  }

  if (screen === 'dob') {
    return {
      title: `${possessiveLabel} जन्मदिन केव्हा आहे?`,
      subtitle: '',
      footnote: '',
      guide: {
        tone: 'them',
        tip: `${possessiveLabel} जन्मदिनांक टाका — तुमची नाही.`,
      },
    };
  }

  if (screen === 'height') {
    return {
      title: `${possessiveLabel} उंची किती आहे?`,
      subtitle: 'प्रोफाइलवर चांगल्या मॅचसाठी दिसते.',
      footnote: '',
      guide: {
        tone: 'them',
        tip: `${possessiveLabel} उंची निवडा — तुमची नाही.`,
      },
    };
  }

  if (screen === 'maritalStatus') {
    return {
      title: `${possessiveLabel} वैवाहिक स्थिती कोणती आहे?`,
      subtitle: 'कुटुंबांना योग्य मॅच शोधण्यासाठी मदत होते.',
      footnote: '',
      guide: {
        tone: 'them',
        tip: `${possessiveLabel} वैवाहिक स्थिती निवडा.`,
      },
    };
  }

  if (screen === 'education') {
    return {
      title: `${possessiveLabel} सर्वोच्च शिक्षण कोणते आहे?`,
      subtitle: 'नंतर Edit Profile मधून आणखी दोन पात्रता जोडता येतील.',
      footnote: '',
      guide: {
        tone: 'them',
        tip: `${possessiveLabel} शिक्षण निवडा.`,
      },
    };
  }

  if (screen === 'employment') {
    return {
      title: `${subjectLabel} कोणत्या क्षेत्रात काम करतात?`,
      subtitle: '',
      footnote: '',
      guide: {
        tone: 'them',
        tip: `${possessiveLabel} कार्यक्षेत्र निवडा.`,
      },
    };
  }

  if (screen === 'location') {
    return {
      title: `${subjectLabel} सध्या कुठे राहतात?`,
      subtitle: 'शहर किंवा जिल्हा मुख्यालय निवडा — गावे यादीत नाहीत.',
      footnote: '',
      locationPlaceholder: 'शहर शोधा',
      guide: {
        tone: 'them',
        tip: `${possessiveLabel} सध्याचे शहर निवडा.`,
      },
    };
  }

  if (screen === 'profileFor') {
    return {
      title: 'हे प्रोफाइल कोणासाठी आहे?',
      subtitle: 'तुमच्यासाठी, की मुलगा / मुलगी / ओळखीच्या व्यक्तीसाठी.',
      footnote: '',
      guide: null,
    };
  }

  // password
  if (isCreatorPhase) {
    return {
      title: 'तुमचा पासवर्ड तयार करा',
      subtitle: '',
      footnote: '',
      guide: {
        tone: 'you',
        tip: 'हा पासवर्ड तुम्ही साइन इन करण्यासाठी आहे.',
        title: 'तुमचा पासवर्ड',
        detail: `${child} सामील झाल्यावर स्वतःचा पासवर्ड बनवेल.`,
      },
    };
  }

  return {
    title: 'पासवर्ड तयार करा',
    subtitle: 'साइन इनसाठी ईमेलसोबत हा पासवर्ड वापरा.',
    footnote: '',
    guide: null,
  };
}

export function getAccountScreenCopy(screen, {
  profileFor,
  profileForOther,
  phase,
  creatorFirstName,
  creatorLastName,
  candidateFirstName,
  candidateLastName,
  lang = 'en',
} = {}) {
  const isSelf = profileFor === 'Self';
  const resolvedLang = normalizeCreatorSignupLang(lang);
  // Marathi only for creator / candidate-of-creator flows — never Self.
  if (resolvedLang === 'mr' && profileFor && profileFor !== 'Self') {
    return getAccountScreenCopyMr(screen, {
      profileFor, profileForOther, phase,
      creatorFirstName, creatorLastName, candidateFirstName, candidateLastName,
    });
  }
  if (resolvedLang === 'mr' && screen === 'profileFor') {
    return getAccountScreenCopyMr(screen, {
      profileFor, profileForOther, phase,
      creatorFirstName, creatorLastName, candidateFirstName, candidateLastName,
    });
  }

  const isCreatorPhase = !isSelf && phase === 'creator';
  const first = isCreatorPhase || isSelf;
  const who = candidateLabel(profileFor, profileForOther);
  const whose = possessive(who);
  // Plain labels parents recognise quickly (son / daughter / …).
  const child = who === 'you' ? 'you' : who;
  const childCap = capitalise(child);
  const creatorName = joinDisplayName(creatorFirstName, creatorLastName, 'you');
  const candidateName = joinDisplayName(
    candidateFirstName,
    candidateLastName,
    child === 'you' ? 'you' : childCap,
  );
  const creatorPossessive = creatorName === 'you' ? 'your' : namePossessive(creatorName);
  const candidatePossessive = candidateName === 'you' ? 'your' : namePossessive(candidateName);
  const subjectLabel = candidateName !== childCap ? candidateName : (who === 'you' ? 'the candidate' : who);
  const possessiveLabel = candidateName !== childCap ? candidatePossessive : whose;

  if (screen === 'identity') {
    if (isSelf) {
      return {
        title: "What's your name?",
        subtitle: 'This is how you appear to families you connect with.',
        footnote: '',
        guide: null,
      };
    }
    if (isCreatorPhase) {
      return {
        title: 'Your name, then their name',
        subtitle: '',
        footnote: '',
        guide: {
          tone: 'both',
          tip: `First write YOUR name. Then write ${whose} name.`,
          title: 'Simple tip',
          detail: `Top box = you. Bottom box = ${child} (for the marriage profile).`,
        },
      };
    }
    return {
      title: `What's ${whose} name?`,
      subtitle: '',
      footnote: '',
      guide: {
        tone: 'them',
        tip: `Write ${whose} name here — not yours.`,
        title: 'Whose name?',
        detail: `This is ${whose} name for the profile.`,
      },
    };
  }

  if (screen === 'contact') {
    if (isSelf) {
      return {
        title: 'How can we reach you?',
        subtitle: "We'll send a WhatsApp code to verify your number. We'll also email a verification link after you create your account.",
        footnote: '',
        guide: null,
      };
    }
    if (isCreatorPhase) {
      const tip = creatorName !== 'you' && candidateName !== childCap
        ? `Enter ${creatorPossessive} WhatsApp number. Do not enter ${candidatePossessive} WhatsApp here.`
        : creatorName !== 'you'
          ? `Enter ${creatorPossessive} WhatsApp — not ${whose}.`
          : `Use YOUR WhatsApp — not ${whose}.`;
      return {
        title: creatorName !== 'you' ? `${creatorPossessive} WhatsApp` : 'Your WhatsApp',
        subtitle: "We'll send a WhatsApp code to verify this number.",
        footnote: '',
        guide: {
          tone: 'you',
          tip,
          title: 'This is for you',
          detail: candidateName !== childCap
            ? `${candidatePossessive} WhatsApp comes next, for their invite.`
            : `${childCap}'s WhatsApp comes next, for their invite.`,
        },
      };
    }
    const tip = creatorName !== 'you' && candidateName !== childCap
      ? `Enter ${candidatePossessive} WhatsApp number. Do not enter ${creatorPossessive} WhatsApp here.`
      : `Now enter ${whose} WhatsApp — not yours.`;
    return {
      title: candidateName !== childCap ? `${candidatePossessive} WhatsApp` : `${childCap}'s WhatsApp`,
      subtitle: "We'll send the profile invite to this WhatsApp number.",
      footnote: '',
      guide: {
        tone: 'them',
        tip,
        title: candidateName !== childCap ? `${candidateName}'s details` : `${childCap}'s details`,
        detail: creatorName !== 'you'
          ? `Use a different number from ${creatorName}.`
          : 'Use a different number from yours.',
      },
    };
  }

  if (screen === 'verify') {
    if (isCreatorPhase || isSelf) {
      return {
        title: 'Enter your WhatsApp code',
        subtitle: '',
        footnote: '',
        guide: isCreatorPhase
          ? {
            tone: 'you',
            tip: creatorName !== 'you'
              ? `Check ${creatorPossessive} WhatsApp for the code.`
              : 'Check YOUR WhatsApp for the code.',
            title: 'Where to look',
            detail: candidateName !== childCap
              ? `Open ${creatorName === 'you' ? 'your' : creatorPossessive} WhatsApp — not ${candidatePossessive}.`
              : 'Open your own WhatsApp — not your child’s.',
          }
          : {
            tone: 'you',
            tip: 'Check your WhatsApp for the verification code.',
          },
      };
    }
    return {
      title: candidateName !== childCap ? `Verify ${candidatePossessive} details` : `Verify ${whose} details`,
      subtitle: '',
      footnote: '',
      guide: {
        tone: 'them',
        tip: candidateName !== childCap
          ? `A WhatsApp code was sent for ${candidateName}. Ask them if you need help.`
          : `A WhatsApp code was sent for ${child}. Ask them if you need help.`,
        title: 'About this code',
        detail: `It went to ${candidatePossessive} WhatsApp.`,
      },
    };
  }

  if (screen === 'gender') {
    return first
      ? {
        title: 'How do you identify?',
        subtitle: 'This helps us show the right matches.',
        footnote: '',
        guide: null,
      }
      : {
        title: `What is ${possessiveLabel} gender?`,
        subtitle: '',
        footnote: '',
        guide: {
          tone: 'them',
          tip: `Choose ${possessiveLabel} gender — not yours.`,
        },
      };
  }

  if (screen === 'dob') {
    return first
      ? {
        title: "When's your birthday?",
        subtitle: 'Used for age matching and kundali.',
        footnote: '',
        guide: null,
      }
      : {
        title: `When is ${possessiveLabel} birthday?`,
        subtitle: '',
        footnote: '',
        guide: {
          tone: 'them',
          tip: `Enter ${possessiveLabel} date of birth — not yours.`,
        },
      };
  }

  if (screen === 'height') {
    return first
      ? {
        title: 'What is your height?',
        subtitle: 'Shown on your profile for better matching.',
        footnote: '',
        guide: null,
      }
      : {
        title: `What is ${possessiveLabel} height?`,
        subtitle: 'Shown on the profile for better matching.',
        footnote: '',
        guide: {
          tone: 'them',
          tip: `Choose ${possessiveLabel} height — not yours.`,
        },
      };
  }

  if (screen === 'maritalStatus') {
    return first
      ? {
        title: "What's your marital status?",
        subtitle: 'Helps families find the right matches.',
        footnote: '',
        guide: null,
      }
      : {
        title: `What is ${possessiveLabel} marital status?`,
        subtitle: 'Helps families find the right matches.',
        footnote: '',
        guide: {
          tone: 'them',
          tip: `Choose ${possessiveLabel} marital status.`,
        },
      };
  }

  if (screen === 'education') {
    return first
      ? {
        title: 'Tell us your highest qualification',
        subtitle: 'You can add upto two more qualifications later from Edit Profile.',
        footnote: '',
        guide: null,
      }
      : {
        title: `What is ${possessiveLabel} highest qualification?`,
        subtitle: 'You can add up to 2 more qualifications later from Edit Profile.',
        footnote: '',
        guide: {
          tone: 'them',
          tip: `Enter ${possessiveLabel} education details.`,
        },
      };
  }

  if (screen === 'employment') {
    return first
      ? {
        title: 'Which sector do you work in?',
        subtitle: '',
        footnote: '',
        guide: null,
      }
      : {
        title: `Which sector does ${subjectLabel} work in?`,
        subtitle: '',
        footnote: '',
        guide: {
          tone: 'them',
          tip: `Choose ${possessiveLabel} work sector.`,
        },
      };
  }

  if (screen === 'location') {
    return first
      ? {
        title: 'Where do you currently live?',
        subtitle: 'Choose a city or district headquarters — villages are not listed.',
        footnote: '',
        locationPlaceholder: 'Type to search your city',
        guide: null,
      }
      : {
        title: `Where does ${subjectLabel} currently live?`,
        subtitle: 'Choose a city or district headquarters — villages are not listed.',
        footnote: '',
        locationPlaceholder: 'Type to search their city',
        guide: {
          tone: 'them',
          tip: `Select ${possessiveLabel} current city.`,
        },
      };
  }

  if (screen === 'profileFor') {
    return {
      title: 'Who are you creating this profile for?',
      subtitle: 'Yourself, or your son, daughter, or someone you know.',
      footnote: '',
      guide: null,
    };
  }

  // password
  if (isCreatorPhase) {
    return {
      title: 'Create your password',
      subtitle: '',
      footnote: '',
      guide: {
        tone: 'you',
        tip: 'This password is for YOU to sign in later.',
        title: 'Your password',
        detail: `${childCap} will make their own password when they join.`,
      },
    };
  }

  return {
    title: 'Create a password',
    subtitle: 'You will use this with your email address to sign in.',
    footnote: '',
    guide: null,
  };
}

/**
 * Soft guidance content (used inside the title info popover).
 * tone: you | them | both | info
 */
export function FlowGuideCallout({ tone = 'info', title, body, tip }) {
  const text = tip || body;
  if (!title && !text) return null;
  const styles = {
    you: {
      wrap: 'border-[#6B1428]/20 bg-[#6B1428]/[0.05]',
      iconWrap: 'bg-[#6B1428] text-white',
      Icon: UserRound,
    },
    them: {
      wrap: 'border-[#E8D5A3] bg-[#FFF9F0]',
      iconWrap: 'bg-[#E8D5A3] text-[#6B1428]',
      Icon: Users,
    },
    both: {
      wrap: 'border-[#E8DDD4] bg-[#FFF9F5]',
      iconWrap: 'bg-[#6B1428] text-white',
      Icon: Info,
    },
    info: {
      wrap: 'border-[#E8DDD4] bg-[#FFF9F5]',
      iconWrap: 'bg-[#6B1428]/10 text-[#6B1428]',
      Icon: Info,
    },
  }[tone] || {
    wrap: 'border-[#E8DDD4] bg-[#FFF9F5]',
    iconWrap: 'bg-[#6B1428]/10 text-[#6B1428]',
    Icon: Info,
  };
  const { wrap, iconWrap, Icon } = styles;

  return (
    <div role="note" className={`rounded-xl border px-2.5 py-2 flex items-start gap-2 ${wrap}`}>
      <span className={`mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full ${iconWrap}`}>
        <Icon className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        {title ? (
          <p className="text-[13px] font-semibold leading-snug text-[#1A1A1A]">{title}</p>
        ) : null}
        {text ? (
          <p className={`text-[13px] leading-snug text-[#6B5344] ${title ? 'mt-0.5' : ''}`}>{text}</p>
        ) : null}
      </div>
    </div>
  );
}

/** Info icon beside the title — opens a little more help if needed. */
export function FlowTitleGuide({ guide }) {
  if (!guide) return null;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Help"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#6B1428] hover:bg-[#6B1428]/8 active:scale-95 transition-colors flex-shrink-0"
        >
          <Info className="h-5 w-5" strokeWidth={2.25} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" side="bottom" sideOffset={8} className="z-[270]">
        <FlowGuideCallout
          tone={guide.tone}
          title={guide.title}
          tip={guide.detail || guide.tip || guide.body}
        />
      </PopoverContent>
    </Popover>
  );
}

/**
 * Slim whose-info header above fields (no tall card chrome).
 * who: 'you' | 'them'
 */
export function PersonSection({ who = 'you', title, hint, children, youLabel = 'You', profileLabel = 'Profile' }) {
  const isYou = who === 'you';
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 min-w-0">
        <span
          className={`inline-flex h-5 items-center rounded-full px-2 text-[10px] font-bold uppercase tracking-[0.08em] flex-shrink-0 ${
            isYou
              ? 'bg-[#6B1428] text-white'
              : 'bg-[#E8D5A3] text-[#6B1428]'
          }`}
        >
          {isYou ? youLabel : profileLabel}
        </span>
        <p className="min-w-0 text-[13px] font-semibold text-[#1A1A1A] truncate">
          {title}
          {hint ? <span className="font-normal text-[#6B5344]"> · {hint}</span> : null}
        </p>
      </div>
      <div className="space-y-2.5">{children}</div>
    </div>
  );
}

export { candidateLabel, possessive, capitalise };

function FlowBrandMark({ light = false, size = 'sm' }) {
  const sizes = {
    sm: { img: 'h-7 w-7', text: 'text-[14px]', gap: 'gap-1.5', tagline: 'text-[11px] mt-1.5', showTagline: false },
    md: { img: 'h-11 w-11', text: 'text-[20px]', gap: 'gap-2.5', tagline: 'text-[11px] mt-1.5', showTagline: false },
    lg: { img: 'h-14 w-14', text: 'text-xl', gap: 'gap-3', tagline: 'text-[11px] mt-1.5', showTagline: true },
    xl: { img: 'h-[4.5rem] w-[4.5rem]', text: 'text-[28px]', gap: 'gap-3.5', tagline: 'text-[13px] mt-2', showTagline: true },
  };
  const s = sizes[size] || sizes.sm;
  return (
    <span className={`flex items-center min-w-0 ${s.gap}`}>
      <img
        src={brandLogoMark}
        alt=""
        className={`object-contain flex-shrink-0 ${s.img}`}
        decoding="async"
      />
      <span className="min-w-0">
        <span
          className={`block font-bold leading-none truncate ${s.text}`}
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
        {s.showTagline ? (
          <span
            className={`block font-semibold ${s.tagline}`}
            style={{ color: light ? 'rgba(255,255,255,0.6)' : brandMuted }}
          >
            Where traditions meet connections
          </span>
        ) : null}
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
  guide = null,
  /** Soft note under the guide: enter typed details in English (creator flow). */
  englishInputNote = null,
  /** Optional note above the primary Continue / Sign in button (e.g. legal consent). */
  footerNote = null,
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
  /** When false, hides the primary footer CTA (caller renders it in the form). */
  showNext = true,
}) {
  const { t } = useTranslation();
  const isSignIn = variant === 'signin';
  const panelEyebrow = brandEyebrow ?? (isSignIn ? t('login.brand.eyebrow') : 'How it works');
  const panelHeadline = brandHeadline ?? (isSignIn ? t('login.brand.headline') : 'Find a match that feels like home.');
  const panelSubhead = brandSubhead ?? (isSignIn
    ? t('login.brand.subhead')
    : 'A few clear questions, one screen at a time. Here is how it works.');
  const highlights = Array.isArray(brandHighlights)
    ? brandHighlights
    : (isSignIn ? [] : SIGNUP_BRAND_HIGHLIGHTS);

  const nextButton = (
    <button
      type="button"
      onClick={onNext}
      disabled={nextDisabled || nextLoading}
      className="w-full min-h-14 rounded-2xl flex items-center justify-center gap-2 text-[16px] font-bold text-white transition-all disabled:opacity-40 active:scale-[0.99] hover:opacity-95"
      style={{
        background: `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})`,
        boxShadow: '0 3px 12px rgba(107,20,40,0.16)',
      }}
    >
      {nextLoading ? (
        <>
          <span className="w-5 h-5 rounded-full border-2 border-white/35 border-t-white animate-spin" />
          {typeof nextLabel === 'string' && /sending/i.test(nextLabel) ? nextLabel : null}
        </>
      ) : (
        nextLabel || (isSignIn ? 'Sign in' : 'Continue')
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
            <FlowBrandMark light size="xl" />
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
              {t('login.brand.passwordNote')}
            </p>
          )}
        </div>
      </aside>

      {/* Content column */}
      <div className="relative z-10 flex flex-col h-full w-full lg:flex-1 min-w-0 min-h-0 lg:items-center">
        <div className={`flex flex-col h-full w-full min-h-0 ${isSignIn ? 'lg:max-w-[600px]' : 'lg:max-w-[720px]'}`}>
          {/* Mobile / PWA header */}
          <div className="px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 flex-shrink-0 lg:hidden">
            <div className="flex items-center gap-3 min-h-[52px]">
              {showBack && onBack ? (
                <button
                  type="button"
                  onClick={onBack}
                  aria-label={t('login.goBack')}
                  className="-ml-1 h-11 w-11 rounded-full border border-[#DACDC1] bg-white flex items-center justify-center text-[#1A1A1A] shadow-[0_1px_3px_rgba(0,0,0,0.06)] hover:border-[#6B1428]/35 hover:bg-[#FFF9F5] active:scale-95 transition-all flex-shrink-0"
                >
                  <ChevronLeft className="w-7 h-7" strokeWidth={2.5} aria-hidden />
                </button>
              ) : (
                <span className="w-1" aria-hidden />
              )}

              <FlowBrandMark size="md" />
              {isSignIn ? (
                <div className="ml-auto flex-shrink-0">
                  <LanguageToggle />
                </div>
              ) : null}
            </div>
            {!isSignIn && <FlowProgressRail value={progress} />}
          </div>

          {/* Desktop sign-in language toggle */}
          {isSignIn ? (
            <div className="hidden lg:flex flex-shrink-0 items-center justify-end px-10 xl:px-12 pt-6 pb-0">
              <LanguageToggle />
            </div>
          ) : null}

          {/* Desktop content chrome — signup only */}
          {!isSignIn && (
            <div className="hidden lg:flex flex-shrink-0 items-center justify-between gap-4 px-10 xl:px-12 pt-8 pb-2">
              <div className="flex items-center gap-3 min-w-0">
                {showBack && onBack ? (
                  <button
                    type="button"
                    onClick={onBack}
                    aria-label="Go back"
                    className="-ml-1 h-11 w-11 rounded-full border border-[#DACDC1] bg-white flex items-center justify-center text-[#1A1A1A] shadow-[0_1px_3px_rgba(0,0,0,0.06)] hover:border-[#6B1428]/35 hover:bg-[#FFF9F5] active:scale-95 transition-all flex-shrink-0"
                  >
                    <ChevronLeft className="w-7 h-7" strokeWidth={2.5} aria-hidden />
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
                  className="-ml-1 h-11 w-11 rounded-full border border-[#DACDC1] bg-white flex items-center justify-center text-[#1A1A1A] shadow-[0_1px_3px_rgba(0,0,0,0.06)] hover:border-[#6B1428]/35 hover:bg-[#FFF9F5] active:scale-95 transition-all"
                >
                  <ChevronLeft className="w-7 h-7" strokeWidth={2.5} aria-hidden />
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
            <div className={isSignIn ? 'flex min-h-full flex-col' : undefined}>
              {titleEyebrow ? (
                <p
                  className={`${isSignIn ? 'mb-1' : 'mb-2.5'} text-[11px] font-bold uppercase tracking-[0.16em]`}
                  style={{ color: brandMaroon }}
                >
                  {titleEyebrow}
                </p>
              ) : null}
              <div className="flex items-center gap-1.5 min-w-0">
                <h1
                  className="text-[29px] lg:text-[34px] leading-[1.16] font-bold tracking-[-0.02em] min-w-0"
                  style={{ color: brandInk }}
                >
                  {title}
                </h1>
                {guide ? <FlowTitleGuide guide={guide} /> : null}
              </div>
              {subtitle ? (
                <p
                  className="mt-2 text-[14px] lg:text-[15px] leading-snug max-w-xl"
                  style={{ color: brandMuted }}
                >
                  {subtitle}
                </p>
              ) : null}
              {guide?.tip ? (
                <div className="mt-3 max-w-xl">
                  <FlowGuideCallout tone={guide.tone} tip={guide.tip} />
                </div>
              ) : null}
              {englishInputNote ? (
                <div
                  role="note"
                  className={`max-w-xl flex items-start gap-2 ${guide?.tip ? 'mt-2' : 'mt-3'}`}
                >
                  <Languages
                    className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#6B1428]"
                    strokeWidth={2.25}
                    aria-hidden
                  />
                  <p className="text-[13px] leading-snug text-[#6B5344]">{englishInputNote}</p>
                </div>
              ) : null}
              <div className={`mt-5 space-y-3 ${contentClassName}`.trim()}>{children}</div>

              {isSignIn && (
                <>
                  <div className="mt-5 flex flex-col gap-3">
                    {showNext ? nextButton : null}
                    {onSkip ? (
                      <div className="text-center">
                        <p className="text-[14px] leading-snug" style={{ color: brandMuted }}>
                          {t('login.actions.newHere')}
                        </p>
                        <button
                          type="button"
                          onClick={onSkip}
                          className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center rounded-2xl border-2 px-4 text-[15px] sm:text-[16px] font-bold tracking-tight transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] focus-visible:ring-offset-2"
                          style={{
                            color: brandMaroon,
                            borderColor: brandMaroon,
                            backgroundColor: '#fff',
                          }}
                        >
                          {skipLabel || t('login.actions.createAccount')}
                        </button>
                      </div>
                    ) : footerLeft}
                  </div>
                  {footerNote ? (
                    <div className="mt-auto pt-6 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                      {footerNote}
                    </div>
                  ) : (
                    <div className="pb-[max(0.75rem,env(safe-area-inset-bottom))]" aria-hidden />
                  )}
                </>
              )}
            </div>
          </div>

          {!isSignIn && (
            <div className="flex-shrink-0 flex flex-col gap-3 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] lg:px-10 xl:px-12 lg:pb-10">
              {nextButton}
              {footerLeft}
              {footerNote ? <div className="pt-0.5 pb-0.5">{footerNote}</div> : null}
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
export function FlowField({ label, hint, error, children, optional, fieldKey }) {
  return (
    <div data-flow-field={fieldKey || undefined}>
      {label && (
        <label className="block text-[13px] font-bold uppercase tracking-[0.08em] mb-2" style={{ color: '#8C7A6B' }}>
          {label}
          {optional && <span className="font-medium normal-case tracking-normal text-[#A69384]"> (optional)</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 text-[13px] text-[#DC2626] flex items-start gap-1.5" role="alert">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" strokeWidth={2.25} aria-hidden />
          <span>{error}</span>
        </p>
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

const DOB_MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOB_WHEEL_ITEM_H = 48;
const DOB_WHEEL_VISIBLE = 5;

function daysInMonth(month, year) {
  const m = Number(month);
  const y = Number(year);
  if (!m || !y) return 31;
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function defaultDobParts() {
  const now = new Date();
  const year = String(now.getFullYear() - 25);
  return { day: '01', month: '01', year };
}

function buildYearOptions() {
  const maxYear = new Date().getFullYear() - 18;
  const minYear = maxYear - 72;
  const years = [];
  for (let y = minYear; y <= maxYear; y += 1) years.push(String(y));
  return years;
}

/** One scroll-snap column for the birthday wheel picker. */
function DobWheelColumn({
  options,
  value,
  onChange,
  ariaLabel,
  formatLabel = (opt) => opt,
}) {
  const listRef = useRef(null);
  const settleTimer = useRef(null);
  const suppressScroll = useRef(false);
  const valueIndex = Math.max(0, options.indexOf(value));
  const [activeIndex, setActiveIndex] = useState(valueIndex);

  const scrollToIndex = (index, behavior = 'auto') => {
    const el = listRef.current;
    if (!el) return;
    suppressScroll.current = true;
    el.scrollTo({ top: index * DOB_WHEEL_ITEM_H, behavior });
    setActiveIndex(index);
    window.setTimeout(() => {
      suppressScroll.current = false;
    }, behavior === 'smooth' ? 180 : 40);
  };

  useEffect(() => {
    setActiveIndex(valueIndex);
    scrollToIndex(valueIndex, 'auto');
    // Only re-sync when the selected value or option list length changes.
  }, [value, options.length]);

  const commitFromScroll = () => {
    const el = listRef.current;
    if (!el || !options.length) return;
    const index = Math.max(0, Math.min(options.length - 1, Math.round(el.scrollTop / DOB_WHEEL_ITEM_H)));
    setActiveIndex(index);
    scrollToIndex(index, 'smooth');
    const next = options[index];
    if (next != null && next !== value) onChange(next);
  };

  const handleScroll = () => {
    if (suppressScroll.current) return;
    const el = listRef.current;
    if (el) {
      const index = Math.max(0, Math.min(options.length - 1, Math.round(el.scrollTop / DOB_WHEEL_ITEM_H)));
      setActiveIndex(index);
    }
    if (settleTimer.current) window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(commitFromScroll, 90);
  };

  useEffect(() => () => {
    if (settleTimer.current) window.clearTimeout(settleTimer.current);
  }, []);

  const padY = DOB_WHEEL_ITEM_H * Math.floor(DOB_WHEEL_VISIBLE / 2);

  return (
    <div
      className="relative flex-1 min-w-0 h-full"
      role="listbox"
      aria-label={ariaLabel}
      aria-activedescendant={`${ariaLabel}-${options[activeIndex] || value}`}
    >
      <div
        ref={listRef}
        onScroll={handleScroll}
        className="h-full overflow-y-auto overscroll-contain snap-y snap-mandatory [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        style={{
          paddingTop: padY,
          paddingBottom: padY,
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {options.map((opt, index) => {
          const selected = index === activeIndex;
          return (
            <button
              key={opt}
              id={`${ariaLabel}-${opt}`}
              type="button"
              role="option"
              aria-selected={selected}
              onClick={() => {
                onChange(opt);
                scrollToIndex(index, 'smooth');
              }}
              className={`w-full snap-center flex items-center justify-center transition-colors ${
                selected
                  ? 'text-[#1A1A1A] font-bold'
                  : 'text-[#C4B5A8] font-medium'
              }`}
              style={{ height: DOB_WHEEL_ITEM_H, fontSize: selected ? 22 : 18 }}
            >
              {formatLabel(opt)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Wheel-style Month / Day / Year birthday picker (reference signup screenshot).
 * Always holds a valid calendar date and emits ISO `YYYY-MM-DD`.
 */
export function DobFields({ value, onChange, invalid = false, onBlur }) {
  const yearOptions = buildYearOptions();
  const initial = splitIso(value);
  const seeded = initial.year
    ? initial
    : defaultDobParts();

  const [parts, setParts] = useState(() => {
    const maxDay = daysInMonth(seeded.month || '01', seeded.year || yearOptions[0]);
    const dayNum = Math.min(Number(seeded.day) || 1, maxDay);
    return {
      day: String(dayNum).padStart(2, '0'),
      month: String(Number(seeded.month) || 1).padStart(2, '0'),
      year: seeded.year && yearOptions.includes(seeded.year)
        ? seeded.year
        : yearOptions[Math.floor(yearOptions.length / 2)],
    };
  });
  const partsRef = useRef(parts);
  const emittedRef = useRef('');
  partsRef.current = parts;

  const dayOptions = Array.from(
    { length: daysInMonth(parts.month, parts.year) },
    (_, i) => String(i + 1).padStart(2, '0'),
  );
  const monthOptions = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));

  const emitPatch = (patch) => {
    const next = { ...partsRef.current, ...patch };
    const maxDay = daysInMonth(next.month, next.year);
    const clamped = {
      ...next,
      day: String(Math.min(Number(next.day) || 1, maxDay)).padStart(2, '0'),
      month: String(Number(next.month) || 1).padStart(2, '0'),
    };
    partsRef.current = clamped;
    setParts(clamped);
    const iso = partsToIso(clamped);
    if (iso && iso !== emittedRef.current) {
      emittedRef.current = iso;
      onChange(iso);
    }
  };

  useEffect(() => {
    const iso = partsToIso(partsRef.current);
    if (iso && !value) {
      emittedRef.current = iso;
      onChange(iso);
    }
    // Seed empty parent value once on mount.
  }, []);

  useEffect(() => {
    if (!value || value === emittedRef.current) return;
    const next = splitIso(value);
    if (!next.year) return;
    emittedRef.current = value;
    const clamped = {
      day: next.day,
      month: next.month,
      year: next.year,
    };
    partsRef.current = clamped;
    setParts(clamped);
  }, [value]);

  const wheelH = DOB_WHEEL_ITEM_H * DOB_WHEEL_VISIBLE;

  return (
    <div
      className={`relative select-none ${invalid ? 'ring-2 ring-[#DC2626]/30 rounded-2xl' : ''}`}
      onBlur={onBlur}
    >
      {/* Selection band behind the center row */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-0 right-0 z-0 rounded-xl bg-[#1A1A1A]/[0.04]"
        style={{
          top: DOB_WHEEL_ITEM_H * Math.floor(DOB_WHEEL_VISIBLE / 2),
          height: DOB_WHEEL_ITEM_H,
        }}
      />
      {/* Soft fade masks */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-14 bg-gradient-to-b from-[#FDF8F3] to-transparent"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-14 bg-gradient-to-t from-[#FDF8F3] to-transparent"
      />

      <div className="relative z-[1] flex gap-1" style={{ height: wheelH }}>
        <DobWheelColumn
          ariaLabel="Month"
          options={monthOptions}
          value={parts.month}
          formatLabel={(m) => DOB_MONTH_LABELS[Number(m) - 1] || m}
          onChange={(month) => emitPatch({ month })}
        />
        <DobWheelColumn
          ariaLabel="Day"
          options={dayOptions}
          value={parts.day}
          formatLabel={(d) => String(Number(d))}
          onChange={(day) => emitPatch({ day })}
        />
        <DobWheelColumn
          ariaLabel="Year"
          options={yearOptions}
          value={parts.year}
          onChange={(year) => emitPatch({ year })}
        />
      </div>
    </div>
  );
}

const HEIGHT_WHEEL_ITEM_H = 52;
const HEIGHT_WHEEL_VISIBLE = 5;

/** Parse stored height like `5'7"` → total inches. */
export function heightToInches(height) {
  const match = /^(\d+)\s*'\s*(\d+)\s*"?$/.exec(String(height || '').trim());
  if (!match) return null;
  return Number(match[1]) * 12 + Number(match[2]);
}

/** Display label in feet/inches only: `5' 7"`. */
export function formatHeightWheelLabel(height) {
  const inches = heightToInches(height);
  if (inches == null) return String(height || '');
  const feet = Math.floor(inches / 12);
  const inch = inches % 12;
  return `${feet}' ${inch}"`;
}

/**
 * Single-column height wheel for Self signup (screenshot reference).
 * Emits the canonical HEIGHTS value (e.g. `5'7"`).
 */
export function HeightFields({ value, onChange, invalid = false }) {
  const options = HEIGHTS;
  const defaultValue = options.includes("5'7\"") ? "5'7\"" : options[Math.floor(options.length / 2)];
  const [selected, setSelected] = useState(() => (
    options.includes(value) ? value : defaultValue
  ));
  const listRef = useRef(null);
  const settleTimer = useRef(null);
  const suppressScroll = useRef(false);
  const emittedRef = useRef('');
  const valueIndex = Math.max(0, options.indexOf(selected));
  const [activeIndex, setActiveIndex] = useState(valueIndex);
  const padY = HEIGHT_WHEEL_ITEM_H * Math.floor(HEIGHT_WHEEL_VISIBLE / 2);
  const wheelH = HEIGHT_WHEEL_ITEM_H * HEIGHT_WHEEL_VISIBLE;

  const scrollToIndex = (index, behavior = 'auto') => {
    const el = listRef.current;
    if (!el) return;
    suppressScroll.current = true;
    el.scrollTo({ top: index * HEIGHT_WHEEL_ITEM_H, behavior });
    setActiveIndex(index);
    window.setTimeout(() => {
      suppressScroll.current = false;
    }, behavior === 'smooth' ? 180 : 40);
  };

  const emit = (next) => {
    setSelected(next);
    if (next && next !== emittedRef.current) {
      emittedRef.current = next;
      onChange(next);
    }
  };

  useEffect(() => {
    if (!value) {
      emit(selected);
      return;
    }
    if (options.includes(value) && value !== selected) {
      emittedRef.current = value;
      setSelected(value);
    }
  }, [value]);

  useEffect(() => {
    setActiveIndex(valueIndex);
    scrollToIndex(valueIndex, 'auto');
  }, [selected, options.length]);

  const commitFromScroll = () => {
    const el = listRef.current;
    if (!el || !options.length) return;
    const index = Math.max(0, Math.min(options.length - 1, Math.round(el.scrollTop / HEIGHT_WHEEL_ITEM_H)));
    setActiveIndex(index);
    scrollToIndex(index, 'smooth');
    const next = options[index];
    if (next != null && next !== selected) emit(next);
  };

  const handleScroll = () => {
    if (suppressScroll.current) return;
    const el = listRef.current;
    if (el) {
      const index = Math.max(0, Math.min(options.length - 1, Math.round(el.scrollTop / HEIGHT_WHEEL_ITEM_H)));
      setActiveIndex(index);
    }
    if (settleTimer.current) window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(commitFromScroll, 90);
  };

  useEffect(() => () => {
    if (settleTimer.current) window.clearTimeout(settleTimer.current);
  }, []);

  return (
    <div
      className={`relative select-none ${invalid ? 'ring-2 ring-[#DC2626]/30 rounded-2xl' : ''}`}
      role="listbox"
      aria-label="Height"
      aria-activedescendant={`height-${selected}`}
    >
      {/* Center selection rules (screenshot) */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-4 right-4 z-[2] border-t border-b border-[#DACDC1]"
        style={{
          top: padY,
          height: HEIGHT_WHEEL_ITEM_H,
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-14 bg-gradient-to-b from-[#FDF8F3] to-transparent"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-14 bg-gradient-to-t from-[#FDF8F3] to-transparent"
      />

      <div
        ref={listRef}
        onScroll={handleScroll}
        className="relative z-[1] overflow-y-auto overscroll-contain snap-y snap-mandatory [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        style={{
          height: wheelH,
          paddingTop: padY,
          paddingBottom: padY,
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {options.map((opt, index) => {
          const distance = Math.abs(index - activeIndex);
          const selectedRow = index === activeIndex;
          const size = selectedRow ? 22 : distance === 1 ? 18 : 15;
          const color = selectedRow ? '#1A1A1A' : distance === 1 ? '#8C7A6B' : '#C4B5A8';
          return (
            <button
              key={opt}
              id={`height-${opt}`}
              type="button"
              role="option"
              aria-selected={selectedRow}
              onClick={() => {
                emit(opt);
                scrollToIndex(index, 'smooth');
              }}
              className="w-full snap-center flex items-center justify-center font-semibold transition-colors"
              style={{ height: HEIGHT_WHEEL_ITEM_H, fontSize: size, color }}
            >
              {formatHeightWheelLabel(opt)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
