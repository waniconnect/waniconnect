import { useState } from 'react';
import { degreeDisplayLabel } from '../../config/educationOptions';
import { MATCHING_FIELD_LABELS } from '../profile/matchingRequiredFields';
import { partnerPreferencesDone } from './partnerExpectations';
import { isSelfieVerificationEnabled } from '../../config/aadhaarFeature';
import { isParentDetailsComplete } from '../profile/familyComplete';

export {
  PARTNER_PREF_OPTIONS,
  partnerPreferencesDone,
} from './partnerExpectations';

/** Creators never edit/view Lifestyle & Interests (same idea as hiding chat). */
export function canAccessLifestyleInterests(user) {
  return Boolean(user) && user.role !== 'CREATOR';
}

export function usePersistedTab(storageKey, defaultTab) {
  const [activeTab, setActiveTabState] = useState(() => {
    try {
      return localStorage.getItem(storageKey) || defaultTab;
    } catch {
      return defaultTab;
    }
  });
  const setActiveTab = (tab) => {
    setActiveTabState(tab);
    try {
      localStorage.setItem(storageKey, tab);
    } catch {
      /* ignore */
    }
  };
  return [activeTab, setActiveTab];
}

export function getSectionMissingLabels(stepId, ctx) {
  const { f, photos, hobbies, educations, siblings, sectionDone } = ctx;
  const missing = [];
  if (stepId === 1) {
    if (!f.about?.trim()) missing.push('Bio');
    if (!f.maritalStatus) missing.push('Marital status');
    if (!f.community) missing.push('Community');
    if (!f.gotra) missing.push('Gotra');
    if (!f.candidateDateOfBirth && !f.dob) missing.push('Birth date');
    if (!f.birthPlace && !f.birthTime) missing.push('Birth details');
    if (!f.height) missing.push('Height');
  } else if (stepId === 2) {
    if (!photos?.length) missing.push('Photos');
    else if (photos.length < 2) missing.push('More photos');
  } else if (stepId === 3) {
    if (!f.employmentStatus) missing.push('Employment');
    if (!educations?.some((e) => e.level || e.degreeType)) missing.push('Education');
    if (!f.annualIncome && !ctx.incomeSources?.length) missing.push('Income');
  } else if (stepId === 4) {
    const fatherOk = isParentDetailsComplete({
      name: f.fatherName,
      mobile: f.fatherMobile,
      isDeceased: f.fatherIsDeceased,
    });
    const motherOk = isParentDetailsComplete({
      name: f.motherName,
      mobile: f.motherMobile,
      isDeceased: f.motherIsDeceased,
    });
    if (!fatherOk) missing.push(f.fatherIsDeceased ? "Father's name" : "Father's name & mobile");
    if (!motherOk) missing.push(f.motherIsDeceased ? "Mother's name" : "Mother's name & mobile");
  }
  if (missing.length === 0) return '';
  return missing.slice(0, 2).join(', ');
}

export function buildWhatsLeftItems(ctx) {
  const {
    f, photos, hobbies, educations, siblings, sectionDone,
    contactInfo, verificationStatus, noSiblings,
    allowLifestyleInterests = true,
  } = ctx;
  const items = [];

  if ((photos?.length || 0) < 2) {
    const need = Math.max(0, 2 - (photos?.length || 0));
    items.push({
      id: 'photos',
      label: need === 1 ? 'Add 1 more photo' : `Add ${need} more photos`,
      minutes: 1,
      action: { view: 'section', step: 2, tab: 'photos' },
    });
  }
  if (!f.about?.trim()) {
    items.push({ id: 'bio', label: 'Write your bio', minutes: 2, action: { view: 'section', step: 1, tab: 'basic' } });
  }
  if (allowLifestyleInterests && !hobbies?.length) {
    items.push({ id: 'hobbies', label: 'Add hobbies', minutes: 1, action: { view: 'lifestyle', tab: 'hobbies' } });
  }
  if (!partnerPreferencesDone(f)) {
    items.push({ id: 'partner', label: 'Set partner preferences', minutes: 2, action: { view: 'partner' } });
  }
  if (!f.community || !f.gotra) {
    items.push({ id: 'community', label: 'Add community & gotra', minutes: 2, action: { view: 'section', step: 1, tab: 'community' } });
  }
  if (!f.candidateDateOfBirth && !f.dob) {
    items.push({ id: 'birth-date', label: 'Add birth date', minutes: 1, action: { view: 'section', step: 1, tab: 'kundali' } });
  }
  if (!f.birthPlace || !f.birthTime) {
    items.push({ id: 'horoscope', label: 'Add birth details', minutes: 2, action: { view: 'section', step: 1, tab: 'kundali' } });
  }
  if (allowLifestyleInterests && !f.diet) {
    items.push({ id: 'diet', label: 'Add diet preference', minutes: 1, action: { view: 'lifestyle', tab: 'lifestyle' } });
  }
  if (allowLifestyleInterests && (!f.exercise || !f.smoking || !f.drinking)) {
    items.push({ id: 'lifestyle', label: 'Add lifestyle habits', minutes: 1, action: { view: 'lifestyle', tab: 'lifestyle' } });
  }
  if (!f.height) {
    items.push({ id: 'height', label: 'Add height', minutes: 1, action: { view: 'section', step: 1, tab: 'community' } });
  }
  if (!sectionDone?.careerDone) {
    items.push({ id: 'career', label: 'Complete career & education', minutes: 4, action: { view: 'section', step: 3, tab: 'education' } });
  }
  if (!sectionDone?.familyDone && !noSiblings) {
    items.push({ id: 'family', label: 'Add family details', minutes: 3, action: { view: 'section', step: 4, tab: 'overview' } });
  }
  if (contactInfo?.email && !contactInfo.emailVerified) {
    items.push({ id: 'email', label: 'Verify email', minutes: 2, action: { view: 'menu', scroll: 'contact' } });
  }
  if (contactInfo?.phone && !contactInfo.phoneVerified) {
    items.push({ id: 'phone', label: 'Verify WhatsApp', minutes: 2, action: { view: 'menu', scroll: 'contact' } });
  }
  if (
    isSelfieVerificationEnabled()
    && ['DOCUMENT_PENDING', 'REJECTED', 'ON_HOLD'].includes(verificationStatus)
  ) {
    items.push({ id: 'selfie', label: 'Verify with selfie', minutes: 3, action: { view: 'menu', scroll: 'verification' } });
  }

  return items.slice(0, 6);
}

export function estimateWhatsLeftMinutes(items) {
  return items.reduce((sum, item) => sum + (item.minutes || 1), 0);
}

export function educationSummary(edu) {
  const degree = degreeDisplayLabel(edu.degreeType, edu.degreeTypeOther);
  const field = edu.fieldOfStudy === 'Other' && edu.fieldOfStudyOther
    ? edu.fieldOfStudyOther
    : edu.fieldOfStudy;
  const bits = [edu.level, degree || field, edu.collegeName].filter(Boolean);
  return bits.length ? bits.join(' · ') : 'Tap to add education';
}

export function employmentSummary(emp) {
  const bits = [emp.designation, emp.companyName].filter(Boolean);
  return bits.length ? bits.join(' · ') : 'Tap to add employment';
}

export function incomeSourceSummary(src) {
  if (!src?.source && !src?.amount && !src?.sourceOther) return 'Tap to add income source';
  const label = src.source === 'Other'
    ? (src.sourceOther || 'Other')
    : (src.source || 'Income');
  const desc = src.source !== 'Other' && src.sourceOther ? src.sourceOther : null;
  return desc ? `${label} · ${desc}` : label;
}

export function parseEditProfileSearch(search) {
  const params = new URLSearchParams(search);
  return {
    step: Number(params.get('step')) || null,
    tab: params.get('tab') || null,
    sub: params.get('sub') || null,
    view: params.get('view') || null,
  };
}

export function matchingGapLabelList(gaps) {
  return gaps.map((key) => MATCHING_FIELD_LABELS[key] || key).join(', ');
}
