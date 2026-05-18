const { PrismaClient, Role } = require('@prisma/client');
const bcrypt = require('bcryptjs');

async function main() {
  const prisma = new PrismaClient();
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
  }
}

main().catch((error) => {
  console.error('Failed to upsert staff user:', error);
  process.exit(1);
});
