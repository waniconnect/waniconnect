import { Prisma } from '../prisma/client';

/**
 * Profiles that may appear in discovery/search/home counts.
 * Prefer candidate owner; fall back to creator only when there is no candidate user.
 * Timed pauses expire automatically for discoverability even before settings are re-read.
 */
export function discoverableProfileWhere(now = new Date()): Prisma.ProfileWhereInput {
  const ownerOk: Prisma.UserWhereInput = {
    isActive: true,
    isBanned: false,
    OR: [
      { settings: { is: null } },
      {
        settings: {
          is: {
            profileVisible: true,
            OR: [
              { accountPaused: false },
              { accountPausedUntil: { lte: now } },
            ],
          },
        },
      },
    ],
  };

  return {
    OR: [
      { candidateUser: { is: ownerOk } },
      {
        AND: [
          { candidateUserId: null },
          { createdByUser: { is: ownerOk } },
        ],
      },
    ],
  };
}
