/**
 * GeoNames → PostgreSQL import (safe for deploys).
 *
 * Downloads (if missing) into backend/data/geonames/:
 *   - countryInfo.txt
 *   - admin1CodesASCII.txt
 *   - admin2Codes.txt
 *   - cities5000.zip → cities5000.txt  (global cities pop ≥ 5k)
 *   - IN.zip → IN.txt                  (all India geonames; we keep populated places)
 *
 * Default behaviour: if geo_* already looks healthy, EXIT 0 immediately
 * (no truncate, no download work beyond an optional existence check).
 * Deploys can always run `npm run locations:import` safely.
 *
 * Usage:
 *   cd backend
 *   npm run locations:import              # skip if catalog ready
 *   npm run locations:import:force        # wipe + full reimport
 *   node scripts/import-geonames.cjs --force
 *
 * Env:
 *   DATABASE_URL          (required)
 *   GEONAMES_DATA_DIR     optional dump cache dir
 *   GEONAMES_FORCE=1      same as --force
 *   GEONAMES_MIN_CITIES   ready threshold (default 500000; India merge included)
 */
const fs = require('fs');
const path = require('path');
const https = require('https');
const { createWriteStream } = require('fs');
const { execFileSync } = require('child_process');
const { randomUUID } = require('crypto');
const { Client } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const DATA_DIR = process.env.GEONAMES_DATA_DIR
  || path.join(__dirname, '..', 'data', 'geonames');
const BASE = 'https://download.geonames.org/export/dump';
const FORCE = process.argv.includes('--force') || process.env.GEONAMES_FORCE === '1';
const MIN_CITIES = Number(process.env.GEONAMES_MIN_CITIES || 500000);
/** Postgres advisory lock key — prevents concurrent imports wiping each other. */
const ADVISORY_LOCK_KEY = 74630192;

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function download(url, dest) {
  return new Promise((resolve, reject) => {
    if (fs.existsSync(dest) && fs.statSync(dest).size > 0) {
      console.log(`  skip (exists): ${path.basename(dest)}`);
      resolve();
      return;
    }
    console.log(`  downloading ${url}`);
    const file = createWriteStream(dest);
    https.get(url, (res) => {
      if (res.statusCode === 302 || res.statusCode === 301) {
        file.close();
        try { fs.unlinkSync(dest); } catch { /* ignore */ }
        download(res.headers.location, dest).then(resolve).catch(reject);
        return;
      }
      if (res.statusCode !== 200) {
        reject(new Error(`HTTP ${res.statusCode} for ${url}`));
        return;
      }
      res.pipe(file);
      file.on('finish', () => file.close(() => resolve()));
    }).on('error', (err) => {
      try { fs.unlinkSync(dest); } catch { /* ignore */ }
      reject(err);
    });
  });
}

function unzipWithPowerShell(zipPath, outDir) {
  if (process.platform === 'win32') {
    execFileSync(
      'powershell.exe',
      ['-NoProfile', '-Command', `Expand-Archive -Force -Path '${zipPath.replace(/'/g, "''")}' -DestinationPath '${outDir.replace(/'/g, "''")}'`],
      { stdio: 'inherit' },
    );
    return;
  }
  execFileSync('unzip', ['-o', zipPath, '-d', outDir], { stdio: 'inherit' });
}

function readLines(filePath) {
  const text = fs.readFileSync(filePath, 'utf8');
  return text.split(/\r?\n/).filter((line) => line && !line.startsWith('#'));
}

function cuidLike() {
  return randomUUID().replace(/-/g, '');
}

async function catalogStatus(client) {
  const r = await client.query(`
    SELECT
      (SELECT COUNT(*)::int FROM "geo_countries") AS countries,
      (SELECT COUNT(*)::int FROM "geo_states") AS states,
      (SELECT COUNT(*)::int FROM "geo_cities") AS cities
  `);
  const row = r.rows[0];
  const ready = row.cities >= MIN_CITIES && row.countries > 0 && row.states > 0;
  return { ...row, ready, minCities: MIN_CITIES };
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required');
  }

  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  try {
    let status;
    try {
      status = await catalogStatus(client);
    } catch (err) {
      // Tables may not exist yet (migrate not applied). Fail clearly.
      throw new Error(
        `Cannot read geo_* tables (${err.message}). Run prisma migrate deploy first.`,
      );
    }

    console.log(
      `Catalog status: cities=${status.cities} countries=${status.countries} ` +
      `states=${status.states} ready=${status.ready} (min=${status.minCities})`,
    );

    if (!FORCE && status.ready) {
      console.log(
        'SKIP: GeoNames catalog already ready. No truncate / reimport.\n' +
        '      Use npm run locations:import:force (or --force / GEONAMES_FORCE=1) to rebuild.',
      );
      return;
    }

    if (!FORCE && status.cities > 0 && !status.ready) {
      console.log(
        `Catalog present but below threshold (${status.cities} < ${MIN_CITIES}); ` +
        'reimporting to repair…',
      );
    } else if (FORCE) {
      console.log('FORCE: wiping geo_* and reimporting…');
    } else {
      console.log('Catalog empty/incomplete; importing…');
    }

    // Serialize imports across concurrent deploys.
    const lock = await client.query(
      'SELECT pg_try_advisory_lock($1) AS ok',
      [ADVISORY_LOCK_KEY],
    );
    if (!lock.rows[0].ok) {
      console.log(
        'SKIP: another locations import holds the advisory lock. ' +
        'Waiting is safer than double-truncate — exit 0.',
      );
      return;
    }

    try {
      // Re-check under lock (another process may have finished).
      status = await catalogStatus(client);
      if (!FORCE && status.ready) {
        console.log('SKIP: catalog became ready while waiting for lock.');
        return;
      }

      ensureDir(DATA_DIR);

      console.log('Fetching GeoNames dumps…');
      await download(`${BASE}/countryInfo.txt`, path.join(DATA_DIR, 'countryInfo.txt'));
      await download(`${BASE}/admin1CodesASCII.txt`, path.join(DATA_DIR, 'admin1CodesASCII.txt'));
      await download(`${BASE}/admin2Codes.txt`, path.join(DATA_DIR, 'admin2Codes.txt'));
      await download(`${BASE}/cities5000.zip`, path.join(DATA_DIR, 'cities5000.zip'));
      await download(`${BASE}/IN.zip`, path.join(DATA_DIR, 'IN.zip'));

      const cities5000Txt = path.join(DATA_DIR, 'cities5000.txt');
      if (!fs.existsSync(cities5000Txt)) {
        console.log('Extracting cities5000.zip…');
        unzipWithPowerShell(path.join(DATA_DIR, 'cities5000.zip'), DATA_DIR);
      }
      const inTxt = path.join(DATA_DIR, 'IN.txt');
      if (!fs.existsSync(inTxt)) {
        console.log('Extracting IN.zip…');
        unzipWithPowerShell(path.join(DATA_DIR, 'IN.zip'), DATA_DIR);
      }

      // ── Parse everything into memory BEFORE truncate (short empty window) ──
      console.log('Parsing countries…');
      const countryByIso = new Map();
      const countryRows = [];
      for (const line of readLines(path.join(DATA_DIR, 'countryInfo.txt'))) {
        const cols = line.split('\t');
        if (cols.length < 17) continue;
        const iso = String(cols[0] || '').trim().toUpperCase();
        const name = String(cols[4] || '').trim();
        const geonameId = Number(cols[16]);
        if (!iso || iso.length !== 2 || !name || !Number.isFinite(geonameId)) continue;
        const id = cuidLike();
        countryByIso.set(iso, { id, name, iso, geonameId });
        countryRows.push({ id, geonameId, name, isoCode: iso });
      }
      console.log(`  ${countryRows.length} countries`);

      console.log('Parsing states (admin1)…');
      const stateByKey = new Map();
      const stateRows = [];
      for (const line of readLines(path.join(DATA_DIR, 'admin1CodesASCII.txt'))) {
        const cols = line.split('\t');
        if (cols.length < 4) continue;
        const code = String(cols[0] || '').trim();
        const name = String(cols[1] || cols[2] || '').trim();
        const geonameId = Number(cols[3]);
        const [iso, admin1Code] = code.split('.');
        if (!iso || !admin1Code || !name) continue;
        const country = countryByIso.get(iso.toUpperCase());
        if (!country) continue;
        const id = cuidLike();
        stateByKey.set(code, { id, name, admin1Code, countryId: country.id });
        stateRows.push({
          id,
          geonameId: Number.isFinite(geonameId) ? geonameId : null,
          name,
          admin1Code,
          countryId: country.id,
        });
      }
      console.log(`  ${stateRows.length} states`);

      console.log('Loading district map (admin2)…');
      const districtByKey = new Map();
      for (const line of readLines(path.join(DATA_DIR, 'admin2Codes.txt'))) {
        const cols = line.split('\t');
        if (cols.length < 3) continue;
        const code = String(cols[0] || '').trim();
        const name = String(cols[1] || cols[2] || '').trim();
        if (code && name) districtByKey.set(code, name);
      }
      console.log(`  ${districtByKey.size} districts`);

      const cityByGeoname = new Map();

      function ingestCityLine(line, { indiaOnlyPopulated = false } = {}) {
        const cols = line.split('\t');
        if (cols.length < 15) return;
        const geonameId = Number(cols[0]);
        const name = String(cols[1] || '').trim();
        const asciiName = String(cols[2] || name).trim();
        const lat = Number(cols[4]);
        const lng = Number(cols[5]);
        const featureClass = String(cols[6] || '');
        const featureCode = String(cols[7] || '');
        const iso = String(cols[8] || '').trim().toUpperCase();
        const admin1 = String(cols[10] || '').trim();
        const admin2 = String(cols[11] || '').trim();
        const population = Number(cols[14]) || 0;

        if (!Number.isFinite(geonameId) || !name || !iso) return;
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
        if (featureClass !== 'P') return;
        if (indiaOnlyPopulated) {
          if (!featureCode.startsWith('PPL')) return;
        }

        const country = countryByIso.get(iso);
        if (!country) return;
        if (cityByGeoname.has(geonameId)) return;

        const stateKey = admin1 ? `${iso}.${admin1}` : '';
        const state = stateKey ? stateByKey.get(stateKey) : null;
        const districtKey = admin1 && admin2 ? `${iso}.${admin1}.${admin2}` : '';
        const district = districtKey ? (districtByKey.get(districtKey) || null) : null;
        const searchName = asciiName.toLowerCase();

        cityByGeoname.set(geonameId, {
          id: cuidLike(),
          geonameId,
          name,
          asciiName,
          district,
          stateId: state?.id || null,
          countryId: country.id,
          latitude: lat,
          longitude: lng,
          population,
          featureCode: featureCode || null,
          searchName,
        });
      }

      console.log('Parsing cities5000 (global)…');
      for (const line of readLines(cities5000Txt)) {
        ingestCityLine(line);
      }
      console.log(`  ${cityByGeoname.size} cities after cities5000`);

      console.log('Parsing India populated places (IN.txt)…');
      const beforeIn = cityByGeoname.size;
      for (const line of readLines(inTxt)) {
        ingestCityLine(line, { indiaOnlyPopulated: true });
      }
      console.log(`  +${cityByGeoname.size - beforeIn} India places (total ${cityByGeoname.size})`);

      if (cityByGeoname.size < MIN_CITIES) {
        throw new Error(
          `Parsed only ${cityByGeoname.size} cities (expected ≥ ${MIN_CITIES}). ` +
          'Refusing to truncate a healthy-looking DB with bad dumps.',
        );
      }

      // ── Short write window: truncate then insert ─────────────────────────
      console.log('Clearing existing geo_* tables…');
      await client.query('TRUNCATE TABLE "geo_cities", "geo_states", "geo_countries" CASCADE');

      console.log('Inserting countries…');
      {
        const BATCH = 200;
        for (let i = 0; i < countryRows.length; i += BATCH) {
          const chunk = countryRows.slice(i, i + BATCH);
          const values = [];
          const params = [];
          let p = 1;
          for (const row of chunk) {
            values.push(`($${p++},$${p++},$${p++},$${p++})`);
            params.push(row.id, row.geonameId, row.name, row.isoCode);
          }
          await client.query(
            `INSERT INTO "geo_countries" (id, "geonameId", name, "isoCode") VALUES ${values.join(',')}`,
            params,
          );
        }
      }

      console.log('Inserting states…');
      {
        const BATCH = 500;
        for (let i = 0; i < stateRows.length; i += BATCH) {
          const chunk = stateRows.slice(i, i + BATCH);
          const values = [];
          const params = [];
          let p = 1;
          for (const row of chunk) {
            values.push(`($${p++},$${p++},$${p++},$${p++},$${p++})`);
            params.push(row.id, row.geonameId, row.name, row.admin1Code, row.countryId);
          }
          await client.query(
            `INSERT INTO "geo_states" (id, "geonameId", name, "admin1Code", "countryId")
             VALUES ${values.join(',')}`,
            params,
          );
        }
      }

      const dbStates = await client.query(`SELECT id FROM "geo_states"`);
      const validStateIds = new Set(dbStates.rows.map((r) => r.id));
      let nulledState = 0;
      for (const c of cityByGeoname.values()) {
        if (c.stateId && !validStateIds.has(c.stateId)) {
          c.stateId = null;
          nulledState += 1;
        }
      }
      if (nulledState) {
        console.log(`  nulled ${nulledState} city stateId(s) missing from geo_states`);
      }

      console.log('Inserting cities (batched)…');
      const cities = [...cityByGeoname.values()];
      const BATCH = 1000;
      for (let i = 0; i < cities.length; i += BATCH) {
        const chunk = cities.slice(i, i + BATCH);
        const values = [];
        const params = [];
        let p = 1;
        for (const c of chunk) {
          values.push(
            `($${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++})`,
          );
          params.push(
            c.id,
            c.geonameId,
            c.name,
            c.asciiName,
            c.district,
            c.stateId,
            c.countryId,
            c.latitude,
            c.longitude,
            c.population,
            c.featureCode,
            c.searchName,
          );
        }
        try {
          await client.query(
            `INSERT INTO "geo_cities"
              (id, "geonameId", name, "asciiName", district, "stateId", "countryId",
               latitude, longitude, population, "featureCode", "searchName")
             VALUES ${values.join(',')}`,
            params,
          );
        } catch (err) {
          console.warn(`  batch ${i} failed (${err.message}); retrying row-by-row`);
          for (const c of chunk) {
            try {
              await client.query(
                `INSERT INTO "geo_cities"
                  (id, "geonameId", name, "asciiName", district, "stateId", "countryId",
                   latitude, longitude, population, "featureCode", "searchName")
                 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
                 ON CONFLICT ("geonameId") DO NOTHING`,
                [
                  c.id,
                  c.geonameId,
                  c.name,
                  c.asciiName,
                  c.district,
                  c.stateId && validStateIds.has(c.stateId) ? c.stateId : null,
                  c.countryId,
                  c.latitude,
                  c.longitude,
                  c.population,
                  c.featureCode,
                  c.searchName,
                ],
              );
            } catch (rowErr) {
              console.warn(`  skip geonameId=${c.geonameId}: ${rowErr.message}`);
            }
          }
        }
        if ((i / BATCH) % 10 === 0) {
          console.log(`  … ${Math.min(i + BATCH, cities.length)} / ${cities.length}`);
        }
      }

      const counts = await catalogStatus(client);
      console.log('Done:', {
        countries: counts.countries,
        states: counts.states,
        cities: counts.cities,
        ready: counts.ready,
      });
      if (!counts.ready) {
        throw new Error(
          `Import finished but catalog not ready (cities=${counts.cities}, min=${MIN_CITIES})`,
        );
      }
    } finally {
      await client.query('SELECT pg_advisory_unlock($1)', [ADVISORY_LOCK_KEY]).catch(() => {});
    }
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
