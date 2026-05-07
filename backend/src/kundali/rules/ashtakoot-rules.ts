export const KUNDALI_RULE_VERSION = 'v1.2.0';

export type GunaArea =
  | 'Aptitude'
  | 'Amenability'
  | 'Compassion'
  | 'Chemistry'
  | 'Affection'
  | 'Temperament'
  | 'Love'
  | 'Progeny';

export type GunaRow = {
  id: number;
  guna: string;
  girl: string;
  boy: string;
  obtainedPoint: number;
  maximumPoint: number;
  areaOfLife: GunaArea;
};

export const NAKSHATRAS = [
  'Ashwini',
  'Bharani',
  'Krittika',
  'Rohini',
  'Mrigashira',
  'Ardra',
  'Punarvasu',
  'Pushya',
  'Ashlesha',
  'Magha',
  'Purva Phalguni',
  'Uttara Phalguni',
  'Hasta',
  'Chitra',
  'Swati',
  'Vishakha',
  'Anuradha',
  'Jyeshtha',
  'Mula',
  'Purva Ashadha',
  'Uttara Ashadha',
  'Shravana',
  'Dhanishta',
  'Shatabhisha',
  'Purva Bhadrapada',
  'Uttara Bhadrapada',
  'Revati',
] as const;

export const RASHIS = [
  'Mesha',
  'Vrishabha',
  'Mithuna',
  'Karka',
  'Simha',
  'Kanya',
  'Tula',
  'Vrischika',
  'Dhanu',
  'Makara',
  'Kumbha',
  'Meena',
] as const;

const YONI_BY_NAKSHATRA = [
  'Ashwa',
  'Gaja',
  'Mesha',
  'Sarpa',
  'Sarpa',
  'Shwana',
  'Marjara',
  'Mesha',
  'Marjara',
  'Mushaka',
  'Mushaka',
  'Gau',
  'Mahisha',
  'Vyaghra',
  'Mahisha',
  'Vyaghra',
  'Mriga',
  'Mriga',
  'Shwana',
  'Vanara',
  'Nakula',
  'Vanara',
  'Simha',
  'Ashwa',
  'Simha',
  'Gau',
  'Gaja',
] as const;

type MatrixScore = Record<string, number>;

const PLANET_FRIENDS: Record<string, string[]> = {
  Sun: ['Moon', 'Mars', 'Jupiter'],
  Moon: ['Sun', 'Mercury'],
  Mars: ['Sun', 'Moon', 'Jupiter'],
  Mercury: ['Sun', 'Venus'],
  Jupiter: ['Sun', 'Moon', 'Mars'],
  Venus: ['Mercury', 'Saturn'],
  Saturn: ['Mercury', 'Venus'],
};

const PLANET_ENEMIES: Record<string, string[]> = {
  Sun: ['Venus', 'Saturn'],
  Moon: [],
  Mars: ['Mercury'],
  Mercury: ['Moon'],
  Jupiter: ['Mercury', 'Venus'],
  Venus: ['Sun', 'Moon'],
  Saturn: ['Sun', 'Moon'],
};

const RASHI_LORD: Record<string, string> = {
  Mesha: 'Mars',
  Vrishabha: 'Venus',
  Mithuna: 'Mercury',
  Karka: 'Moon',
  Simha: 'Sun',
  Kanya: 'Mercury',
  Tula: 'Venus',
  Vrischika: 'Mars',
  Dhanu: 'Jupiter',
  Makara: 'Saturn',
  Kumbha: 'Saturn',
  Meena: 'Jupiter',
};

const YONI_SCORE_MATRIX: MatrixScore = {
  'Ashwa:Ashwa': 4,
  'Gaja:Gaja': 4,
  'Mesha:Mesha': 4,
  'Sarpa:Sarpa': 4,
  'Shwana:Shwana': 4,
  'Marjara:Marjara': 4,
  'Mushaka:Mushaka': 4,
  'Gau:Gau': 4,
  'Mahisha:Mahisha': 4,
  'Vyaghra:Vyaghra': 4,
  'Mriga:Mriga': 4,
  'Vanara:Vanara': 4,
  'Nakula:Nakula': 4,
  'Simha:Simha': 4,
  'Ashwa:Gaja': 3,
  'Mesha:Gau': 3,
  'Sarpa:Mriga': 2,
  'Shwana:Vanara': 2,
};

const VASYA_SCORE_MATRIX: MatrixScore = {
  'Chatushpada:Chatushpada': 2,
  'Jalachara:Jalachara': 2,
  'Manava:Manava': 2,
  'Vanachara:Vanachara': 2,
  'Keeta:Keeta': 2,
  'Chatushpada:Vanachara': 1,
  'Chatushpada:Manava': 1,
  'Jalachara:Manava': 1,
  'Jalachara:Keeta': 1,
};

const BHAKOOT_INAUSPICIOUS_DISTANCES = new Set([2, 5, 6, 8, 9, 12]);

const RASHI_VARNA: Record<string, string> = {
  Karka: 'Brahmin',
  Vrischika: 'Brahmin',
  Meena: 'Brahmin',
  Mesha: 'Kshatriya',
  Simha: 'Kshatriya',
  Dhanu: 'Kshatriya',
  Vrishabha: 'Vaishya',
  Kanya: 'Vaishya',
  Makara: 'Vaishya',
  Mithuna: 'Shudra',
  Tula: 'Shudra',
  Kumbha: 'Shudra',
};

const RASHI_VASYA: Record<string, string> = {
  Mesha: 'Chatushpada',
  Vrishabha: 'Chatushpada',
  Mithuna: 'Manava',
  Karka: 'Jalachara',
  Simha: 'Vanachara',
  Kanya: 'Manava',
  Tula: 'Manava',
  Vrischika: 'Keeta',
  Dhanu: 'Chatushpada',
  Makara: 'Chatushpada',
  Kumbha: 'Manava',
  Meena: 'Jalachara',
};

const GANA_BY_NAKSHATRA: string[] = [
  'Devata', 'Manushya', 'Rakshasa', 'Manushya', 'Devata', 'Manushya', 'Devata', 'Devata', 'Rakshasa',
  'Rakshasa', 'Manushya', 'Manushya', 'Devata', 'Rakshasa', 'Devata', 'Rakshasa', 'Devata', 'Rakshasa',
  'Rakshasa', 'Manushya', 'Manushya', 'Devata', 'Rakshasa', 'Rakshasa', 'Manushya', 'Manushya', 'Devata',
];

const VARNA_RANK: Record<string, number> = {
  Shudra: 1,
  Vaishya: 2,
  Kshatriya: 3,
  Brahmin: 4,
};

const YONI_ENEMIES = new Set([
  'Ashwa:Mahisha',
  'Gaja:Simha',
  'Mesha:Vanara',
  'Nakula:Sarpa',
  'Mriga:Shwana',
  'Marjara:Mushaka',
]);

function pairKey(a: string, b: string) {
  return [a, b].sort().join(':');
}

function directionalKey(a: string, b: string) {
  return `${a}:${b}`;
}

function isPlanetFriend(a: string, b: string) {
  return PLANET_FRIENDS[a]?.includes(b) ?? false;
}

function isPlanetEnemy(a: string, b: string) {
  return PLANET_ENEMIES[a]?.includes(b) ?? false;
}

export function normalizeFromList(value: string | null | undefined, list: readonly string[]) {
  if (!value) return null;
  const normalized = value.trim().toLowerCase().replace(/\s+/g, ' ');
  return list.find((item) => item.toLowerCase() === normalized) ?? null;
}

export function deriveNadi(nakshatraIndex: number) {
  const mod = nakshatraIndex % 3;
  if (mod === 0) return 'Adi';
  if (mod === 1) return 'Madhya';
  return 'Antya';
}

export function deriveYoni(nakshatraIndex: number) {
  return YONI_BY_NAKSHATRA[nakshatraIndex] ?? 'Ashwa';
}

export function deriveGana(nakshatraIndex: number) {
  return GANA_BY_NAKSHATRA[nakshatraIndex];
}

export function deriveVarna(rashi: string) {
  return RASHI_VARNA[rashi] ?? 'Shudra';
}

export function deriveVasya(rashi: string) {
  return RASHI_VASYA[rashi] ?? 'Manava';
}

export function rashiLord(rashi: string) {
  return RASHI_LORD[rashi] ?? 'Moon';
}

export function scoreVarna(girlVarna: string, boyVarna: string) {
  const girlRank = VARNA_RANK[girlVarna] ?? 1;
  const boyRank = VARNA_RANK[boyVarna] ?? 1;
  return boyRank >= girlRank ? 1 : 0;
}

export function scoreVasya(girlVasya: string, boyVasya: string) {
  return (
    VASYA_SCORE_MATRIX[directionalKey(girlVasya, boyVasya)] ??
    VASYA_SCORE_MATRIX[pairKey(girlVasya, boyVasya)] ??
    0
  );
}

export function scoreTara(girlNakshatraIndex: number, boyNakshatraIndex: number) {
  const distanceGirlToBoy = ((boyNakshatraIndex - girlNakshatraIndex + 27) % 27) + 1;
  const distanceBoyToGirl = ((girlNakshatraIndex - boyNakshatraIndex + 27) % 27) + 1;
  const badRemainders = new Set([3, 5, 7]);

  const girlGood = !badRemainders.has(distanceGirlToBoy % 9 || 9);
  const boyGood = !badRemainders.has(distanceBoyToGirl % 9 || 9);

  if (girlGood && boyGood) return 3;
  if (girlGood || boyGood) return 1.5;
  return 0;
}

export function scoreYoni(girlYoni: string, boyYoni: string) {
  if (YONI_ENEMIES.has(pairKey(girlYoni, boyYoni))) return 0;
  return YONI_SCORE_MATRIX[pairKey(girlYoni, boyYoni)] ?? 2;
}

export function scoreGrahaMaitri(girlRashi: string, boyRashi: string) {
  const girlLord = rashiLord(girlRashi);
  const boyLord = rashiLord(boyRashi);

  if (girlLord === boyLord) return 5;

  const girlFriendBoy = isPlanetFriend(girlLord, boyLord);
  const boyFriendGirl = isPlanetFriend(boyLord, girlLord);
  const girlEnemyBoy = isPlanetEnemy(girlLord, boyLord);
  const boyEnemyGirl = isPlanetEnemy(boyLord, girlLord);

  if (girlFriendBoy && boyFriendGirl) return 5;
  if ((girlFriendBoy && !boyEnemyGirl) || (boyFriendGirl && !girlEnemyBoy)) return 4;
  if (!girlEnemyBoy && !boyEnemyGirl) return 3;
  if (girlEnemyBoy && boyEnemyGirl) return 0;
  return 1;
}

export function scoreGana(girlGana: string, boyGana: string) {
  const key = `${girlGana}:${boyGana}`;
  const table: Record<string, number> = {
    'Devata:Devata': 6,
    'Devata:Manushya': 5,
    'Devata:Rakshasa': 1,
    'Manushya:Devata': 6,
    'Manushya:Manushya': 6,
    'Manushya:Rakshasa': 3,
    'Rakshasa:Devata': 1,
    'Rakshasa:Manushya': 3,
    'Rakshasa:Rakshasa': 6,
  };
  return table[key] ?? 0;
}

export function scoreBhakoot(girlRashiIndex: number, boyRashiIndex: number) {
  const distance = ((boyRashiIndex - girlRashiIndex + 12) % 12) + 1;
  return BHAKOOT_INAUSPICIOUS_DISTANCES.has(distance) ? 0 : 7;
}

export function scoreNadi(girlNadi: string, boyNadi: string) {
  return girlNadi === boyNadi ? 0 : 8;
}
