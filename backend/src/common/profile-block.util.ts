/**
 * Profile IDs hidden from Discover / Home / Matches due to blocks in either direction:
 * - profiles the actor blocked
 * - profiles owned by users who blocked any of the actor's profiles
 */
export async function getBlockedRelationshipProfileIds(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  prisma: { profileBlock: { findMany: (...args: any[]) => Promise<any[]> }; profile: { findMany: (...args: any[]) => Promise<any[]> } },
  actorUserId: string,
): Promise<string[]> {
  const hidden = new Set<string>();

  const [iBlocked, myProfiles] = await Promise.all([
    prisma.profileBlock.findMany({
      where: { blockerUserId: actorUserId },
      select: { blockedProfileId: true },
    }) as Promise<Array<{ blockedProfileId: string }>>,
    prisma.profile.findMany({
      where: {
        OR: [
          { candidateUserId: actorUserId },
          { createdByUserId: actorUserId },
        ],
      },
      select: { id: true },
    }) as Promise<Array<{ id: string }>>,
  ]);

  for (const row of iBlocked) {
    hidden.add(row.blockedProfileId);
  }

  const myProfileIds = myProfiles.map((p) => p.id);
  if (myProfileIds.length === 0) {
    return [...hidden];
  }

  const blockedMe = await prisma.profileBlock.findMany({
    where: { blockedProfileId: { in: myProfileIds } },
    select: { blockerUserId: true },
  }) as Array<{ blockerUserId: string }>;

  const blockerUserIds = Array.from(new Set(blockedMe.map((row) => row.blockerUserId)));
  if (blockerUserIds.length === 0) {
    return [...hidden];
  }

  const theirProfiles = await prisma.profile.findMany({
    where: {
      OR: [
        { candidateUserId: { in: blockerUserIds } },
        { createdByUserId: { in: blockerUserIds } },
      ],
    },
    select: { id: true },
  }) as Array<{ id: string }>;

  for (const profile of theirProfiles) {
    hidden.add(profile.id);
  }

  return [...hidden];
}
