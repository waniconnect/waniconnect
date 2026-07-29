/**
 * Repair candidate profiles that fail MatchingEssentialsGuard
 * (birthTime must be "hh:mm AM/PM", and at least one photo is required).
 *
 * Usage: node scripts/repair-matching-essentials.cjs
 */
require('dotenv').config();
const { createPrismaClient } = require('./lib/create-prisma-client.cjs');

function toMatchingBirthTime(raw) {
  const value = String(raw || '').trim();
  if (/^(0[1-9]|1[0-2]):[0-5]\d (AM|PM)$/.test(value)) {
    return value;
  }

  const match = value.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
  if (!match) {
    return '10:00 AM';
  }

  let hour = Number(match[1]);
  const minutes = match[2];
  const period = hour >= 12 ? 'PM' : 'AM';
  hour %= 12;
  if (hour === 0) hour = 12;
  return `${String(hour).padStart(2, '0')}:${minutes} ${period}`;
}

(async () => {
  const { prisma, pool } = createPrismaClient();
  const profiles = await prisma.profile.findMany({
    where: { candidateUserId: { not: null } },
    select: {
      id: true,
      candidateFullName: true,
      birthTime: true,
      photos: { select: { id: true }, take: 1 },
    },
  });

  let birthFixed = 0;
  let photosAdded = 0;

  for (const profile of profiles) {
    const nextBirthTime = toMatchingBirthTime(profile.birthTime);
    if (nextBirthTime !== String(profile.birthTime || '').trim()) {
      await prisma.profile.update({
        where: { id: profile.id },
        data: { birthTime: nextBirthTime },
      });
      birthFixed += 1;
    }

    if (!profile.photos?.length) {
      const label = encodeURIComponent(String(profile.candidateFullName || 'Profile').split(' ')[0] || 'Profile');
      await prisma.profilePhoto.create({
        data: {
          profileId: profile.id,
          url: `https://placehold.co/600x800/F8F1E8/6B1428?text=${label}`,
          caption: 'Auto-added placeholder for matching essentials',
          sortOrder: 0,
          isPrimary: true,
          watermarkRequired: false,
        },
      });
      photosAdded += 1;
    }
  }

  console.log(`Repaired birthTime on ${birthFixed} profiles`);
  console.log(`Added placeholder photos to ${photosAdded} profiles`);
  await prisma.$disconnect();
  await pool.end();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
