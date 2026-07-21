const bcrypt = require('bcryptjs');
const { createPrismaClient } = require('./lib/create-prisma-client');

async function main() {
  const { prisma, pool } = createPrismaClient();
  try {
    const email = 'cm@waniconnect.com';
    const plainPassword = 'community';
    const passwordHash = await bcrypt.hash(plainPassword, 10);

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.upsert({
        where: { email },
        update: {
          role: 'COMMUNITY_MANAGER',
          fullName: 'VivaahSanskruti Manager',
          passwordHash,
          isActive: true,
          isBanned: false,
        },
        create: {
          role: 'COMMUNITY_MANAGER',
          fullName: 'VivaahSanskruti Manager',
          email,
          passwordHash,
          isActive: true,
          isBanned: false,
        },
      });

      const cm = await tx.communityManager.upsert({
        where: { userId: user.id },
        update: {
          groupName: 'VivaahSanskruti',
          slug: 'vivaahsanskruti',
          description: 'Wani community matrimonial group on WhatsApp',
          isActive: true,
        },
        create: {
          userId: user.id,
          groupName: 'VivaahSanskruti',
          slug: 'vivaahsanskruti',
          description: 'Wani community matrimonial group on WhatsApp',
          isActive: true,
        },
      });

      return { user, cm };
    });

    console.log('Community Manager ready:', {
      userId: result.user.id,
      email: result.user.email,
      fullName: result.user.fullName,
      role: result.user.role,
      groupName: result.cm.groupName,
      slug: result.cm.slug,
      referralLink: `http://localhost:3000/join/${result.cm.slug}`,
    });
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((error) => {
  console.error('Failed to upsert community manager:', error);
  process.exit(1);
});
