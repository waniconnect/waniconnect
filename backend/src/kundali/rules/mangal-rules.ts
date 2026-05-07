export type MangalResult = {
  hasMangalDosha: boolean;
  hasException: boolean;
  mangalDoshaType: 'NONE' | 'ANSHIK' | 'PURNA';
  description: string;
  housesTriggered: number[];
};

const MANGLIK_HOUSES = new Set([1, 2, 4, 7, 8, 12]);

export function parseManglik(value: string | null | undefined): boolean | null {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  if (['yes', 'true', 'manglik', 'has', '1'].includes(normalized)) return true;
  if (['no', 'false', 'non-manglik', 'none', '0'].includes(normalized)) return false;
  return null;
}

export function computeMangalFromDeclaration(declaredManglik: boolean | null): MangalResult {
  if (declaredManglik == null) {
    return {
      hasMangalDosha: false,
      hasException: false,
      mangalDoshaType: 'NONE',
      description: 'Mangal status was not provided in profile data. House-level Mangal calculation is unavailable in the current engine.',
      housesTriggered: [],
    };
  }

  if (!declaredManglik) {
    return {
      hasMangalDosha: false,
      hasException: false,
      mangalDoshaType: 'NONE',
      description: 'Profile indicates non-manglik.',
      housesTriggered: [],
    };
  }

  return {
    hasMangalDosha: true,
    hasException: false,
    mangalDoshaType: 'ANSHIK',
    description: 'Profile indicates manglik. House-level Mangal intensity requires full chart computation.',
    housesTriggered: [],
  };
}

export function computeMangalFromHouse(marsHouseFromLagna: number | null, declaredManglik: boolean | null): MangalResult {
  if (!marsHouseFromLagna || !Number.isFinite(marsHouseFromLagna)) {
    return computeMangalFromDeclaration(declaredManglik);
  }

  const normalizedHouse = Math.max(1, Math.min(12, Math.floor(marsHouseFromLagna)));
  const hasDosha = MANGLIK_HOUSES.has(normalizedHouse);

  return {
    hasMangalDosha: hasDosha,
    hasException: false,
    mangalDoshaType: hasDosha ? 'PURNA' : 'NONE',
    description: hasDosha
      ? `Mars is in house ${normalizedHouse} from Lagna, which indicates Mangal dosha in standard Ashtakoot practice.`
      : `Mars is in house ${normalizedHouse} from Lagna, which is typically treated as non-manglik.`,
    housesTriggered: hasDosha ? [normalizedHouse] : [],
  };
}

export function applyPairMangalException(boy: MangalResult, girl: MangalResult) {
  if (boy.hasMangalDosha && girl.hasMangalDosha) {
    return {
      boy: {
        ...boy,
        hasException: true,
        description: 'Both profiles indicate Mangal dosha; classic cancellation rule applied.',
      },
      girl: {
        ...girl,
        hasException: true,
        description: 'Both profiles indicate Mangal dosha; classic cancellation rule applied.',
      },
    };
  }

  return { boy, girl };
}
