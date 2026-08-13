/**
 * Signup progress stages used in eyebrows / step labels.
 * Keeps wording consistent across ProfileFor, Account, and biodata gate.
 */
export function getSignupStageMeta({
  showSignupLangPrompt,
  showProfileForPrompt,
  step,
  profileFor,
  mobileAccountPhase,
  accountScreenIndex = 0,
  accountScreenCount = 1,
  gateStage,
}) {
  if (showSignupLangPrompt) {
    return {
      eyebrow: 'Account',
      stepLabel: 'Account · getting started',
      remainingHint: 'About 2 minutes remaining after this',
    };
  }

  if (showProfileForPrompt || (step === 1 && !profileFor)) {
    return {
      eyebrow: 'Account',
      stepLabel: 'Account · getting started',
      remainingHint: 'About 2 minutes remaining after this',
    };
  }

  if (step === 1) {
    const isSelf = profileFor === 'Self';
    const onCandidatePass = !isSelf && mobileAccountPhase === 'candidate';
    const screenPos = Math.min(accountScreenIndex + 1, accountScreenCount);
    if (onCandidatePass) {
      return {
        eyebrow: 'Candidate details',
        stepLabel: `Candidate details · ${screenPos} of ${accountScreenCount}`,
        remainingHint: 'About 2 minutes remaining',
      };
    }
    return {
      eyebrow: 'Account',
      stepLabel: `Account · ${screenPos} of ${accountScreenCount}`,
      remainingHint: isSelf ? 'About 2 minutes remaining' : 'Next: candidate details',
    };
  }

  if (step === 2) {
    if (gateStage === 'selfie' || gateStage === 'aadhaar') {
      return {
        eyebrow: 'Profile essentials',
        stepLabel: 'Profile essentials · verification',
        remainingHint: 'Less than 1 minute remaining',
      };
    }
    if (gateStage === 'confirm') {
      return {
        eyebrow: 'Profile essentials',
        stepLabel: 'Profile essentials · confirm',
        remainingHint: 'Almost done',
      };
    }
    if (gateStage === 'whatsNext') {
      return {
        eyebrow: 'Finish',
        stepLabel: 'Finish · what\'s next',
        remainingHint: 'You can continue later anytime',
      };
    }
    return {
      eyebrow: 'Profile essentials',
      stepLabel: 'Profile essentials · biodata',
      remainingHint: 'A few minutes remaining',
    };
  }

  return {
    eyebrow: 'Finish',
    stepLabel: 'Finish',
    remainingHint: '',
  };
}
