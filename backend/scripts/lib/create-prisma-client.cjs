require('tsx/cjs');

const path = require('path');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');
const { PrismaClient } = require('../../src/generated/prisma/client');

/**
 * Prisma 7 requires a driver adapter. Use this helper in .cjs scripts.
 * Caller must call prisma.$disconnect() and pool.end() in a finally block.
 */
function createPrismaClient() {
  require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  return { prisma, pool };
}

module.exports = { createPrismaClient };
