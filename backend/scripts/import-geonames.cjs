/**
 * One-time GeoNames → PostgreSQL import.
 *
 * Downloads (if missing) into backend/data/geonames/:
 *   - countryInfo.txt
 *   - admin1CodesASCII.txt
 *   - admin2Codes.txt
 *   - cities5000.zip → cities5000.txt  (global cities pop ≥ 5k)
 *   - IN.zip → IN.txt                  (all India geonames; we keep populated places)
 *
 * Usage:
 *   cd backend
 *   npm run locations:import
 *
 * Env: DATABASE_URL (required). Optional GEONAMES_DATA_DIR.
 */
const fs = require('fs');
const path = require('path');
const https = require('https');
const { createWriteStream, createReadStream } = require('fs');
const { pipeline } = require('stream/promises');
const { createGunzip } = require('zlib');
const { execFileSync } = require('child_process');
const { randomUUID } = require('crypto');
const { Client } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const DATA_DIR = process.env.GEONAMES_DATA_DIR
  || path.join(__dirname, '..', 'data', 'geonames');
const BASE = 'https://download.geonames.org/export/dump';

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
        fs.unlinkSync(dest);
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
  // Prefer Expand-Archive on Windows; unzip on Unix.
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

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required');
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

  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  try {
    console.log('Clearing existing geo_* tables…');
    await client.query('TRUNCATE TABLE "geo_cities", "geo_states", "geo_countries" CASCADE');

    // ── Countries ──────────────────────────────────────────────────────────
    console.log('Importing countries…');
    const countryByIso = new Map();
    const countryRows = [];
    for (const line of readLines(path.join(DATA_DIR, 'countryInfo.txt'))) {
      const cols = line.split('\t');
      // ISO, ISO3, ISO-Numeric, fips, Country, Capital, Area, Population, Continent, …, geonameid
      if (cols.length < 17) continue;
      const iso = String(cols[0] || '').trim().toUpperCase();
      const name = String(cols[4] || '').trim();
      const geonameId = Number(cols[16]);
      if (!iso || iso.length !== 2 || !name || !Number.isFinite(geonameId)) continue;
      const id = cuidLike();
      countryByIso.set(iso, { id, name, iso, geonameId });
      countryRows.push({ id, geonameId, name, isoCode: iso });
    }
    for (const row of countryRows) {
      await client.query(
        `INSERT INTO "geo_countries" (id, "geonameId", name, "isoCode") VALUES ($1,$2,$3,$4)`,
        [row.id, row.geonameId, row.name, row.isoCode],
      );
    }
    console.log(`  ${countryRows.length} countries`);

    // ── States (admin1) ────────────────────────────────────────────────────
    console.log('Importing states (admin1)…');
    const stateByKey = new Map(); // IN.16 → { id, name }
    let stateCount = 0;
    for (const line of readLines(path.join(DATA_DIR, 'admin1CodesASCII.txt'))) {
      const cols = line.split('\t');
      if (cols.length < 4) continue;
      const code = String(cols[0] || '').trim(); // IN.16
      const name = String(cols[1] || cols[2] || '').trim();
      const geonameId = Number(cols[3]);
      const [iso, admin1Code] = code.split('.');
      if (!iso || !admin1Code || !name) continue;
      const country = countryByIso.get(iso.toUpperCase());
      if (!country) continue;
      const id = cuidLike();
      stateByKey.set(code, { id, name, admin1Code, countryId: country.id });
      await client.query(
        `INSERT INTO "geo_states" (id, "geonameId", name, "admin1Code", "countryId")
         VALUES ($1,$2,$3,$4,$5)`,
        [id, Number.isFinite(geonameId) ? geonameId : null, name, admin1Code, country.id],
      );
      stateCount += 1;
    }
    console.log(`  ${stateCount} states`);

    // ── Districts (admin2 names) ───────────────────────────────────────────
    console.log('Loading district map (admin2)…');
    const districtByKey = new Map(); // IN.16.521 → name
    for (const line of readLines(path.join(DATA_DIR, 'admin2Codes.txt'))) {
      const cols = line.split('\t');
      if (cols.length < 3) continue;
      const code = String(cols[0] || '').trim();
      const name = String(cols[1] || cols[2] || '').trim();
      if (code && name) districtByKey.set(code, name);
    }
    console.log(`  ${districtByKey.size} districts`);

    // ── Cities ─────────────────────────────────────────────────────────────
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
        // Keep Indian towns/villages; skip obscure named spots without feature codes we care about.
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

    console.log('Importing cities5000 (global)…');
    for (const line of readLines(cities5000Txt)) {
      ingestCityLine(line);
    }
    console.log(`  ${cityByGeoname.size} cities after cities5000`);

    console.log('Merging India populated places (IN.txt)…');
    const beforeIn = cityByGeoname.size;
    for (const line of readLines(inTxt)) {
      ingestCityLine(line, { indiaOnlyPopulated: true });
    }
    console.log(`  +${cityByGeoname.size - beforeIn} India places (total ${cityByGeoname.size})`);

    // Re-read committed state ids so we never insert orphan FKs
    // (defensive: in-memory map can drift if a unique conflict skipped a row).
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
    const BATCH = 500;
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
        // Fallback: insert row-by-row so one bad FK cannot abort the catalog.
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
      if ((i / BATCH) % 20 === 0) {
        console.log(`  … ${Math.min(i + BATCH, cities.length)} / ${cities.length}`);
      }
    }

    const counts = await client.query(`
      SELECT
        (SELECT COUNT(*)::int FROM "geo_countries") AS countries,
        (SELECT COUNT(*)::int FROM "geo_states") AS states,
        (SELECT COUNT(*)::int FROM "geo_cities") AS cities
    `);
    console.log('Done:', counts.rows[0]);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
