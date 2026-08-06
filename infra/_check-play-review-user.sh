#!/bin/bash
set -euo pipefail
docker compose -f /opt/waniconnect/infra/docker-compose.prod.yml --env-file /opt/waniconnect/infra/.env.prod exec -T backend node <<'NODE'
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');
const { PrismaClient } = require('./dist/generated/prisma/client');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

(async () => {
  const email = 'play.review@waniconnect.com';
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      isBanned: true,
      emailVerified: true,
      phoneVerified: true,
      passwordHash: true,
      createdAt: true,
      candidateProfile: { select: { id: true, fullName: true, isPublished: true, currentStep: true } },
    },
  });
  const recent = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    take: 8,
    select: { email: true, role: true, createdAt: true, fullName: true },
  });
  console.log(JSON.stringify({
    found: !!user,
    user: user ? {
      ...user,
      passwordHash: user.passwordHash ? `set:${user.passwordHash.slice(0, 10)}...` : null,
    } : null,
    recent,
  }, null, 2));
  await prisma.$disconnect();
  await pool.end();
})().catch(async (e) => {
  console.error(e);
  try { await prisma.$disconnect(); await pool.end(); } catch {}
  process.exit(1);
});
NODE
