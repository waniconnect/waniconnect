const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const { createPrismaClient } = require('./lib/create-prisma-client');

function toTimestamp() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    '_',
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
  ].join('');
}

function replacer(_key, value) {
  if (typeof value === 'bigint') {
    return value.toString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Buffer.isBuffer(value)) {
    return {
      __type: 'Buffer',
      base64: value.toString('base64'),
    };
  }

  if (
    value &&
    typeof value === 'object' &&
    value.constructor &&
    value.constructor.name === 'Decimal' &&
    typeof value.toString === 'function'
  ) {
    return value.toString();
  }

  return value;
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, replacer, 2));
}

function redactDatabaseUrl(url) {
  try {
    const parsed = new URL(url);
    if (parsed.password) {
      parsed.password = '***';
    }
    return parsed.toString();
  } catch {
    return 'unparseable DATABASE_URL';
  }
}

async function main() {
  const envPath = path.resolve(__dirname, '..', '.env');
  dotenv.config({ path: envPath });

  if (!process.env.DATABASE_URL) {
    throw new Error(`DATABASE_URL is missing. Checked env file: ${envPath}`);
  }

  const { prisma, pool } = createPrismaClient();
  const timestamp = toTimestamp();
  const snapshotDir = path.resolve(__dirname, '..', 'backups', 'db-snapshots', timestamp);
  fs.mkdirSync(snapshotDir, { recursive: true });

  try {
    const tables = await prisma.$queryRawUnsafe(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
       ORDER BY table_name ASC`,
    );

    const tableNames = tables.map((t) => t.table_name);
    const allData = {};
    const counts = {};

    for (const tableName of tableNames) {
      const rows = await prisma.$queryRawUnsafe(`SELECT * FROM "${tableName}"`);
      allData[tableName] = rows;
      counts[tableName] = rows.length;
      writeJson(path.join(snapshotDir, `${tableName}.json`), rows);
    }

    const manifest = {
      generatedAt: new Date().toISOString(),
      database: redactDatabaseUrl(process.env.DATABASE_URL),
      tableCount: tableNames.length,
      rowCounts: counts,
    };

    writeJson(path.join(snapshotDir, 'manifest.json'), manifest);
    writeJson(path.join(snapshotDir, 'all-tables.json'), allData);

    console.log(`Snapshot created at: ${snapshotDir}`);
    console.log(`Tables exported: ${tableNames.length}`);
    console.log('Row counts by table:');
    for (const tableName of tableNames) {
      console.log(`- ${tableName}: ${counts[tableName]}`);
    }
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
