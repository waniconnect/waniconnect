/**
 * Upsert a Play Console review test user.
 * Usage: node scripts/_play-review-user.cjs
 */
require('tsx/cjs');
const bcrypt = require('bcryptjs');
const { Role } = require('../src/generated/prisma/client');
const { createPrismaClient } = require('./lib/create-prisma-client');

const EMAIL = 'play.review@waniconnect.com';
const PASSWORD = 'PlayReview!2026';
const PHONE = '9999900001';

async function main() {
  const { prisma, pool } = createPrismaClient();
  try {
    const passwordHash = await bcrypt.hash(PASSWORD, 10);
    const user = await prisma.user.upsert({
      where: { email: EMAIL },
      update: {
        role: Role.CANDIDATE,
        fullName: 'Play Reviewer',
        firstName: 'Play',
        lastName: 'Reviewer',
        passwordHash,
        phone: PHONE,
        phoneCountryCode: '91',
        emailVerified: true,
        phoneVerified: true,
        emailVerifiedAt: new Date(),
        isActive: true,
        isBanned: false,
      },
      create: {
        role: Role.CANDIDATE,
        fullName: 'Play Reviewer',
        firstName: 'Play',
        lastName: 'Reviewer',
        email: EMAIL,
        phone: PHONE,
        phoneCountryCode: '91',
        passwordHash,
        emailVerified: true,
        phoneVerified: true,
        emailVerifiedAt: new Date(),
        isActive: true,
        isBanned: false,
      },
      select: { id: true, email: true, role: true },
    });
    console.log(JSON.stringify({ ok: true, user, password: PASSWORD }));
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
