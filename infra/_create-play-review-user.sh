#!/bin/bash
set -euo pipefail
docker compose -f /opt/waniconnect/infra/docker-compose.prod.yml --env-file /opt/waniconnect/infra/.env.prod exec -T backend node <<'NODE'
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const { PrismaClient, Role } = require('./dist/generated/prisma/client');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

const EMAIL = 'play.review@waniconnect.com';
const PASSWORD = 'PlayReview!2026';
const PHONE = '9999900001';

(async () => {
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
  await prisma.$disconnect();
  await pool.end();
})().catch(async (e) => {
  console.error(e);
  try { await prisma.$disconnect(); await pool.end(); } catch {}
  process.exit(1);
});
NODE
