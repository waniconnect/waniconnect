import { ProfileFor } from '../prisma/client';

const PROFILE_FOR_RELATION_FALLBACK: Record<string, string> = {
  SON: 'Parent',
  DAUGHTER: 'Parent',
  BROTHER: 'Sibling',
  SISTER: 'Sibling',
  OTHER: 'Family',
};

export const CREATOR_IAM_RELATIONS = ['Mother', 'Father', 'Brother', 'Sister'] as const;
export type CreatorIamRelation = (typeof CREATOR_IAM_RELATIONS)[number];

export function cleanRelationText(value: string | null | undefined): string {
  return String(value || '').trim();
}

/** Silent fallback for legacy creators without an explicit "I am". */
export function resolveCreatorChatRelation(input: {
  creatorRelation?: string | null;
  profileFor?: ProfileFor | string | null;
  profileForOther?: string | null;
}): string {
  const explicit = cleanRelationText(input.creatorRelation);
  if (explicit) return explicit;

  const profileForKey = String(input.profileFor || '').trim().toUpperCase();
  if (profileForKey === 'OTHER') {
    const other = cleanRelationText(input.profileForOther);
    if (other) return other;
  }
  return PROFILE_FOR_RELATION_FALLBACK[profileForKey] || 'Family';
}

/** Messages list / thread title for creator↔creator: `Pooja Amrutkar (Mother)`. */
export function formatCreatorChatDisplayName(
  candidateName: string | null | undefined,
  relation: string | null | undefined,
): string {
  const name = cleanRelationText(candidateName) || 'Candidate';
  const rel = cleanRelationText(relation);
  return rel ? `${name} (${rel})` : name;
}
