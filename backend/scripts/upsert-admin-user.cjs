/**
 * Create or update the platform ADMIN user.
 *
 * Reads ADMIN_EMAIL / ADMIN_PASSWORD from backend/.env (or process env).
 *
 * Usage:
 *   1. Set ADMIN_EMAIL + ADMIN_PASSWORD in backend/.env
 *   2. npm run db:upsert-admin
 *
 * Or one-shot:
 *   ADMIN_PASSWORD='your-strong-password' npm run db:upsert-admin
 *
 * If an older local account admin@waniconnect.com exists and the target email
 * does not, that row is renamed to the new email (password updated).
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const DEFAULT_EMAIL = 'superadmin@waniconnect.com';
const LEGACY_EMAIL = 'admin@waniconnect.com';
const MIN_PASSWORD_LENGTH = 8;

function readPassword() {
  const fromEnv = process.env.ADMIN_PASSWORD?.trim();
  if (fromEnv) return fromEnv;

  const arg = process.argv.find((a) => a.startsWith('--password='));
  if (arg) return arg.slice('--password='.length).trim();

  return '';
}

async function main() {
  const email = (process.env.ADMIN_EMAIL || DEFAULT_EMAIL).trim().toLowerCase();
  const plainPassword = readPassword();

  if (!plainPassword) {
    console.error(
      'ADMIN_PASSWORD is required.\n' +
        'Set it in backend/.env (ADMIN_PASSWORD=...) then run: npm run db:upsert-admin',
    );
    process.exit(1);
  }
  if (plainPassword.length < MIN_PASSWORD_LENGTH) {
    console.error(`ADMIN_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters.`);
    process.exit(1);
  }
  if (plainPassword.toLowerCase() === 'admin') {
    console.error('Refuse weak password "admin". Choose a stronger ADMIN_PASSWORD.');
    process.exit(1);
  }

  const prisma = new PrismaClient();
  try {
    const passwordHash = await bcrypt.hash(plainPassword, 12);
    const existingTarget = await prisma.user.findUnique({ where: { email } });
    const legacy =
      email !== LEGACY_EMAIL
        ? await prisma.user.findUnique({ where: { email: LEGACY_EMAIL } })
        : null;

    let user;
    if (existingTarget) {
      user = await prisma.user.update({
        where: { email },
        data: {
          role: 'ADMIN',
          fullName: existingTarget.fullName || 'Wani Super Admin',
          passwordHash,
          isActive: true,
          isBanned: false,
          emailVerified: true,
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
      console.log('Updated existing admin:', user.email);
    } else if (legacy) {
      user = await prisma.user.update({
        where: { email: LEGACY_EMAIL },
        data: {
          email,
          role: 'ADMIN',
          fullName: legacy.fullName || 'Wani Super Admin',
          passwordHash,
          isActive: true,
          isBanned: false,
          emailVerified: true,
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
      console.log(`Migrated ${LEGACY_EMAIL} → ${user.email}`);
    } else {
      user = await prisma.user.create({
        data: {
          role: 'ADMIN',
          fullName: 'Wani Super Admin',
          email,
          passwordHash,
          isActive: true,
          isBanned: false,
          emailVerified: true,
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
      console.log('Created admin:', user.email);
    }

    console.log('Admin user ready:', user);
    console.log('Login at /admin/login with this email and the password you set.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error('Failed to upsert admin user:', error);
  process.exit(1);
});
