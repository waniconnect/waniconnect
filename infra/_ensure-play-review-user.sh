#!/bin/bash
set -euo pipefail
docker compose -f /opt/waniconnect/infra/docker-compose.prod.yml --env-file /opt/waniconnect/infra/.env.prod exec -T backend node <<'NODE'
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const { PrismaClient, Role, ProfileFor } = require('./dist/generated/prisma/client');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
const EMAIL = 'play.review@waniconnect.com';
const PASSWORD = 'PlayReview!2026';
(async () => {
  const user = await prisma.user.findUnique({ where: { email: EMAIL } });
  if (!user) throw new Error('USER_MISSING');
  const passwordOk = await bcrypt.compare(PASSWORD, user.passwordHash);
  let profile = await prisma.profile.findFirst({ where: { candidateUserId: user.id } });
  if (!profile) {
    profile = await prisma.profile.create({
      data: {
        createdByUserId: user.id,
        candidateUserId: user.id,
        profileFor: ProfileFor.SELF,
        candidateFirstName: 'Play',
        candidateLastName: 'Reviewer',
        candidateFullName: 'Play Reviewer',
        candidateEmail: EMAIL,
        candidatePhone: user.phone,
        candidatePhoneCountryCode: '91',
        candidateEmailVerified: true,
        candidatePhoneVerified: true,
        candidateGender: 'FEMALE',
        candidateDateOfBirth: new Date('1998-06-15T00:00:00.000Z'),
        community: 'Wani',
        maritalStatus: 'Never Married',
        motherTongue: 'Marathi',
        currentCity: 'Pune',
        currentState: 'Maharashtra',
        currentCountry: 'India',
        about: 'Google Play review account for Wani Connect.',
        isClaimed: true,
      },
    });
  }
  const totalUsers = await prisma.user.count();
  console.log(JSON.stringify({
    verdict: 'EXISTS_IN_PROD',
    passwordOk,
    totalUsers,
    email: EMAIL,
    password: PASSWORD,
    userId: user.id,
    profileId: profile.id,
    createdAt: user.createdAt,
    role: user.role,
    isActive: user.isActive,
    isBanned: user.isBanned,
  }));
  await prisma.$disconnect();
  await pool.end();
})().catch(async (e) => { console.error(String(e)); try { await prisma.$disconnect(); await pool.end(); } catch {} process.exit(1); });
NODE
