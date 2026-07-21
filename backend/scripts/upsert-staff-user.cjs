require('tsx/cjs');
const bcrypt = require('bcryptjs');
const { Role } = require('../src/generated/prisma/client');
const { createPrismaClient } = require('./lib/create-prisma-client');

async function main() {
  const { prisma, pool } = createPrismaClient();
  try {
    const email = 'staff@waniconnect.com';
    const plainPassword = 'staff';
    const passwordHash = await bcrypt.hash(plainPassword, 10);

    const user = await prisma.user.upsert({
      where: { email },
      update: {
        role: Role.STAFF,
        fullName: 'Wani Staff',
        passwordHash,
        isActive: true,
        isBanned: false,
      },
      create: {
        role: Role.STAFF,
        fullName: 'Wani Staff',
        email,
        passwordHash,
        isActive: true,
        isBanned: false,
      },
      select: {
        id: true,
        role: true,
        email: true,
        fullName: true,
        isActive: true,
        isBanned: true,
      },
    });

    console.log('Staff user ready:', user);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((error) => {
  console.error('Failed to upsert staff user:', error);
  process.exit(1);
});
