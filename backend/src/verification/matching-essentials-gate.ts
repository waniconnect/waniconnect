import { ProfileFor } from '../prisma/client';
import { relationPossessiveLabel } from './aadhaar-browse-gate';

export const MATCHING_ESSENTIALS_CODE = 'MATCHING_PROFILE_INCOMPLETE';

export const MATCHING_FIELD_LABELS: Record<string, string> = {
  community: 'Community',
  currentResidence: 'Current residence',
  birthName: 'Birth name',
  birthPlace: 'Birth place (with map pin)',
  birthTime: 'Birth time',
  photo: 'Profile photo',
};

export type MatchingEssentialsProfile = {
  community: string | null;
  currentCountry: string | null;
  currentCountryOther: string | null;
  currentCity: string | null;
  currentCityOther: string | null;
  birthName: string | null;
  birthPlace: string | null;
  birthLatitude: unknown;
  birthLongitude: unknown;
  birthTime: string | null;
  photos?: Array<{ id: string }> | null;
  profileFor?: ProfileFor | string | null;
  profileForOther?: string | null;
};

export function isMatchingEssentialsGateEnabled(): boolean {
  // Profile-essentials matching lock is retired. Always allow Search/Chat/Matches/Kundali.
  return false;
}

/**
 * Fields needed for Discover / Matches / Chat / Kundali quality.
 * Photo + culture + birth chart inputs; same checklist for Self and Creator-managed profiles.
 */
export function getMatchingEssentialsGaps(
  profile: MatchingEssentialsProfile | null | undefined,
): string[] {
  if (!profile) {
    return ['community', 'currentResidence', 'birthName', 'birthPlace', 'birthTime', 'photo'];
  }

  const missing: string[] = [];
  if (!profile.community) missing.push('community');
  if (
    !profile.currentCountry
    || (profile.currentCountry === 'Other' && !String(profile.currentCountryOther || '').trim())
  ) {
    missing.push('currentResidence');
  } else if (
    !profile.currentCity
    || (profile.currentCity === 'Other' && !String(profile.currentCityOther || '').trim())
  ) {
    missing.push('currentResidence');
  }
  if (!String(profile.birthName || '').trim()) missing.push('birthName');
  if (
    !String(profile.birthPlace || '').trim()
    || profile.birthLatitude == null
    || profile.birthLongitude == null
    || !Number.isFinite(Number(profile.birthLatitude))
    || !Number.isFinite(Number(profile.birthLongitude))
  ) {
    missing.push('birthPlace');
  }
  if (!/^(0[1-9]|1[0-2]):[0-5]\d (AM|PM)$/.test(String(profile.birthTime || ''))) {
    missing.push('birthTime');
  }
  if (!Array.isArray(profile.photos) || profile.photos.length === 0) {
    missing.push('photo');
  }
  return missing;
}

export function matchingEssentialsNextRoute(missingFields: string[]): string {
  if (missingFields.includes('photo') && missingFields.length === 1) {
    return '/profile/me/edit?step=2';
  }
  return '/profile/me/edit?step=1';
}

export function matchingEssentialsCopy(input: {
  missingFields: string[];
  profileFor?: ProfileFor | string | null;
  profileForOther?: string | null;
  surface?: 'search' | 'chat' | 'matches' | 'matching' | 'kundali';
}) {
  const missing = input.missingFields || [];
  const photoOnly = missing.length === 1 && missing[0] === 'photo';
  const isSelf = String(input.profileFor || 'SELF').toUpperCase() === 'SELF';
  const relation = relationPossessiveLabel(input.profileFor, input.profileForOther);
  const whose = isSelf ? 'your' : relation;
  const surface = input.surface || 'matching';

  const surfaceLine = {
    search: 'unlock search',
    chat: 'use chat',
    matches: 'see matches and interests',
    kundali: 'run Kundali Milan',
    matching: 'unlock matching',
  }[surface];

  if (photoOnly) {
    return {
      title: isSelf ? 'Add a profile photo' : `Add ${relation} profile photo`,
      body: `Add at least one clear photo to ${surfaceLine}. Photos help families recognize genuine profiles.`,
      cta: isSelf ? 'Add photo' : `Add ${relation} photo`,
    };
  }

  const labels = missing
    .map((key) => MATCHING_FIELD_LABELS[key] || key)
    .filter(Boolean);
  const list = labels.length <= 2
    ? labels.join(' and ')
    : `${labels.slice(0, -1).join(', ')}, and ${labels[labels.length - 1]}`;

  return {
    title: isSelf ? 'Finish your profile essentials' : `Finish ${relation} profile essentials`,
    body: `Add ${list} on ${whose} profile to ${surfaceLine}. These details power Discover, Kundali Milan, and trustworthy matches.`,
    cta: 'Complete profile',
  };
}
