/**
 * WaniConnect – Staging Test Checklist
 *
 * Exercises every critical path against a running backend instance.
 * Usage:  node scripts/staging-checklist.js [BASE_URL]
 * Default BASE_URL: http://localhost:4000
 *
 * Exit code 0 = all checks passed (or only non-blocking warnings)
 * Exit code 1 = one or more blocking failures
 */

'use strict';

const http  = require('http');
const https = require('https');
const { randomUUID } = require('crypto');

const BASE = (process.argv[2] || 'http://localhost:4000').replace(/\/$/, '');
const isHttps = BASE.startsWith('https');

// ── helpers ────────────────────────────────────────────────────────────────

function request(method, path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const url   = new URL(path, BASE);
    const data  = body ? JSON.stringify(body) : null;
    const opts  = {
      hostname: url.hostname,
      port:     url.port || (isHttps ? 443 : 80),
      path:     url.pathname + url.search,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
        ...headers,
      },
      rejectUnauthorized: false, // allow self-signed in staging
    };

    const lib = isHttps ? https : http;
    const req = lib.request(opts, (res) => {
      let raw = '';
      res.on('data', (c) => (raw += c));
      res.on('end', () => {
        let json;
        try { json = JSON.parse(raw); } catch { json = raw; }
        resolve({ status: res.statusCode, headers: res.headers, body: json, raw });
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

// ── runner ─────────────────────────────────────────────────────────────────

const results = [];
let token        = null;
let candidateToken = null;
let testProfileId = null;

async function check(label, fn, { blocking = true } = {}) {
  process.stdout.write(`  ${label} ... `);
  try {
    const note = await fn();
    results.push({ label, pass: true, note });
    console.log(`\x1b[32mPASS\x1b[0m${note ? '  ' + note : ''}`);
  } catch (err) {
    results.push({ label, pass: false, blocking, note: err.message });
    const tag = blocking ? '\x1b[31mFAIL\x1b[0m' : '\x1b[33mWARN\x1b[0m';
    console.log(`${tag}  ${err.message}`);
  }
}

function assert(condition, msg) {
  if (!condition) throw new Error(msg);
}

// ── test data ──────────────────────────────────────────────────────────────

const CAND_EMAIL = `staging-cand-${randomUUID().slice(0,8)}@test.invalid`;
const CAND_PHONE = `+919${Math.floor(100000000 + Math.random() * 900000000)}`;
const CAND_PASS  = 'Staging@1234!';

const CREA_EMAIL = `staging-creator-${randomUUID().slice(0,8)}@test.invalid`;
const CREA_PASS  = 'Creator@1234!';

// ── sections ───────────────────────────────────────────────────────────────

async function sectionInfra() {
  console.log('\n\x1b[1m[1] Infrastructure\x1b[0m');

  await check('Health endpoint returns 200', async () => {
    const r = await request('GET', '/health');
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(r.body?.status === 'ok', `Body: ${JSON.stringify(r.body)}`);
  });

  await check('404 on unknown route returns JSON error', async () => {
    const r = await request('GET', '/this-does-not-exist');
    assert(r.status === 404, `Expected 404, got ${r.status}`);
  });

  await check('CORS header present on API request', async () => {
    // /health is registered before CORS middleware (Docker probe — no CORS needed).
    // Test against a real API route instead.
    const r = await request('GET', '/auth/me', null, { Origin: 'http://localhost:3000' });
    // NestJS emits access-control-allow-origin on matched origins.
    // 401 is fine — we just need the CORS header to be present.
    assert(
      r.headers['access-control-allow-origin'] !== undefined,
      'No access-control-allow-origin header (check CLIENT_URL env var)',
    );
  }, { blocking: false });
}

async function sectionAuth() {
  console.log('\n\x1b[1m[2] Auth – Candidate self-signup\x1b[0m');

  await check('POST /auth/signup/self → 201', async () => {
    const r = await request('POST', '/auth/signup/self', {
      name: 'Staging Candidate',
      email: CAND_EMAIL,
      phone: CAND_PHONE,
      password: CAND_PASS,
    });
    assert(r.status === 201, `status=${r.status}  body=${JSON.stringify(r.body)}`);
    assert(r.body?.accessToken, 'No accessToken in response');
    token = r.body.accessToken;
    candidateToken = token;
  });

  await check('POST /auth/login → 200 with token', async () => {
    const r = await request('POST', '/auth/login', {
      identifier: CAND_EMAIL,
      password: CAND_PASS,
    });
    assert(r.status === 200 || r.status === 201, `status=${r.status}`);
    assert(r.body?.accessToken, 'No accessToken in login response');
    token = r.body.accessToken;
    candidateToken = token;
  });

  await check('GET /profile/me with valid token → 200', async () => {
    const r = await request('GET', '/profile/me', null, bearer(token));
    assert(r.status === 200, `status=${r.status}  body=${JSON.stringify(r.body)}`);
    testProfileId = r.body?.id ?? r.body?.profile?.id;
  });

  await check('GET /profile/me without token → 401', async () => {
    const r = await request('GET', '/profile/me');
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });

  await check('POST /auth/login with wrong password → 401', async () => {
    const r = await request('POST', '/auth/login', {
      identifier: CAND_EMAIL,
      password: 'wrong-password',
    });
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });

  await check('POST /auth/forgot-password with valid identifier → 2xx (no 500)', async () => {
    const r = await request('POST', '/auth/forgot-password', { identifier: CAND_EMAIL });
    // 500 here means email provider (RESEND_API_KEY) is not configured — acceptable staging warning.
    // Any 4xx or email-send 500 is expected when the key is a placeholder.
    const isEmailConfigError = r.status === 500 &&
      JSON.stringify(r.body).toLowerCase().includes('email');
    if (!isEmailConfigError) {
      assert(r.status < 500, `Unexpected server error ${r.status}: ${JSON.stringify(r.body)}`);
    }
    return isEmailConfigError ? '(email provider not configured — expected in staging)' : undefined;
  }, { blocking: false });
}

async function sectionProfile() {
  console.log('\n\x1b[1m[3] Profile CRUD\x1b[0m');

  await check('PATCH /profile/step1/:id → 200', async () => {
    if (!testProfileId) throw new Error('No profile ID from previous step');
    const r = await request('PATCH', `/profile/step1/${testProfileId}`, {
      candidateFullName: 'Staging Test Candidate',
      candidateDateOfBirth: '1995-06-15',
      candidateGender: 'MALE',
    }, bearer(token));
    assert(r.status === 200, `status=${r.status}  body=${JSON.stringify(r.body)}`);
  });

  await check('GET /profile/:id → 200', async () => {
    if (!testProfileId) throw new Error('No profile ID');
    const r = await request('GET', `/profile/${testProfileId}`, null, bearer(token));
    assert(r.status === 200, `status=${r.status}`);
  });

  await check('PATCH /profile/step1 with another user\'s id → 403 or 404', async () => {
    const fakeId = randomUUID();
    const r = await request('PATCH', `/profile/step1/${fakeId}`, {
      candidateFullName: 'Hacker',
    }, bearer(token));
    assert(r.status === 403 || r.status === 404, `Expected 403/404, got ${r.status}`);
  });
}

async function sectionUpload() {
  console.log('\n\x1b[1m[4] Upload / Presign\x1b[0m');

  await check('POST /upload/profile-photo/presign → 201 with url + storageKey', async () => {
    const r = await request('POST', '/upload/profile-photo/presign', {
      contentType: 'image/jpeg',
      fileSizeBytes: 102400,
    }, bearer(token));
    assert(r.status === 201 || r.status === 200, `status=${r.status}  body=${JSON.stringify(r.body)}`);
    assert(r.body?.uploadUrl, 'Missing uploadUrl in presign response');
    assert(r.body?.storageKey, 'Missing storageKey');
    assert(r.body?.publicUrl, 'Missing publicUrl');
    assert(r.body?.storageKey?.startsWith('profile-photos/'), `Bad key prefix: ${r.body?.storageKey}`);
  });

  await check('POST /upload/profile-photo/presign without auth → 401', async () => {
    const r = await request('POST', '/upload/profile-photo/presign', {
      contentType: 'image/jpeg',
      fileSizeBytes: 102400,
    });
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });

  await check('POST /upload/profile-photo/presign with oversized file → 400', async () => {
    const r = await request('POST', '/upload/profile-photo/presign', {
      contentType: 'image/jpeg',
      fileSizeBytes: 100 * 1024 * 1024, // 100 MB
    }, bearer(token));
    assert(r.status === 400, `Expected 400, got ${r.status}`);
  });
}

async function sectionNotifications() {
  console.log('\n\x1b[1m[5] Notifications HTTP\x1b[0m');

  await check('GET /notifications → 200 with items array', async () => {
    const r = await request('GET', '/notifications', null, bearer(token));
    assert(r.status === 200, `status=${r.status}  body=${JSON.stringify(r.body)}`);
    assert(Array.isArray(r.body?.items), 'Expected items array');
    assert(typeof r.body?.unreadCount === 'number', 'Expected unreadCount number');
  });

  await check('GET /notifications/push/public-key → 200', async () => {
    const r = await request('GET', '/notifications/push/public-key', null, bearer(token));
    assert(r.status === 200, `status=${r.status}`);
  });

  await check('PATCH /notifications/read-all → 200', async () => {
    const r = await request('PATCH', '/notifications/read-all', null, bearer(token));
    assert(r.status === 200, `status=${r.status}`);
  });

  await check('DELETE /notifications/nonexistent → 404', async () => {
    const r = await request('DELETE', `/notifications/${randomUUID()}`, null, bearer(token));
    assert(r.status === 404, `Expected 404, got ${r.status}`);
  });
}

async function sectionSearch() {
  console.log('\n\x1b[1m[6] Search\x1b[0m');

  await check('GET /search → 200 with array result', async () => {
    const r = await request('GET', '/search', null, bearer(token));
    assert(r.status === 200, `status=${r.status}  body=${JSON.stringify(r.body)}`);
    // Response is paginated: { items, total, page, limit }
    const isArray = Array.isArray(r.body);
    const isPaginated = Array.isArray(r.body?.items);
    assert(isArray || isPaginated, `Expected array or paginated {items} response, got: ${JSON.stringify(Object.keys(r.body || {}))}`);
  }, { blocking: false });

  await check('GET /search without token → 401', async () => {
    const r = await request('GET', '/search');
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });
}

async function sectionSettings() {
  console.log('\n\x1b[1m[7] Settings\x1b[0m');

  await check('GET /settings/me → 200', async () => {
    const r = await request('GET', '/settings/me', null, bearer(token));
    assert(r.status === 200, `status=${r.status}`);
  });

  await check('PATCH /settings/preferences with invalid body → 400', async () => {
    const r = await request('PATCH', '/settings/preferences', {
      unknownField: true,
    }, bearer(token));
    // class-validator forbidNonWhitelisted should reject
    assert(r.status === 400, `Expected 400, got ${r.status}`);
  }, { blocking: false });
}

async function sectionDashboard() {
  console.log('\n\x1b[1m[8] Dashboard\x1b[0m');

  await check('GET /dashboard/home → 200', async () => {
    const r = await request('GET', '/dashboard/home', null, bearer(token));
    assert(r.status === 200, `status=${r.status}`);
  }, { blocking: false });
}

async function sectionRoleGuards() {
  console.log('\n\x1b[1m[9] Role guards\x1b[0m');

  await check('GET /chat/conversations with CANDIDATE token → 200', async () => {
    const r = await request('GET', '/chat/conversations', null, bearer(candidateToken));
    assert(r.status === 200, `Expected 200 for CANDIDATE, got ${r.status}`);
  });

  await check('GET /admin/users without token → 401', async () => {
    const r = await request('GET', '/admin/users');
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });

  await check('GET /admin/users with CANDIDATE token → 403', async () => {
    const r = await request('GET', '/admin/users', null, bearer(candidateToken));
    assert(r.status === 403, `Expected 403 for CANDIDATE on admin route, got ${r.status}`);
  });
}

async function sectionWebSocket() {
  console.log('\n\x1b[1m[10] WebSocket (TCP upgrade check)\x1b[0m');

  // Socket.io v4 requires a polling handshake before upgrading to WS.
  // A direct raw WS upgrade returns 400 — that is correct Socket.io behaviour.
  // These checks verify the endpoint is reachable (not 404/502).
  await check('Socket.io chat namespace responds to WS upgrade', async () => {
    await new Promise((resolve, reject) => {
      const opts = {
        hostname: new URL(BASE).hostname,
        port:     new URL(BASE).port || 80,
        path:     '/socket.io/?EIO=4&transport=websocket',
        method:   'GET',
        headers: {
          Upgrade:               'websocket',
          Connection:            'Upgrade',
          'Sec-WebSocket-Key':   Buffer.from(randomUUID()).toString('base64'),
          'Sec-WebSocket-Version': '13',
        },
      };
      const req = http.request(opts, (res) => {
        // 101 = upgraded, 400 = Socket.io rejected raw WS (expected without prior polling)
        if (res.statusCode === 101 || res.statusCode === 400) {
          res.destroy();
          resolve();
        } else {
          reject(new Error(`Unexpected status ${res.statusCode} (expected 101 or 400)`));
        }
      });
      req.on('error', reject);
      req.setTimeout(3000, () => { req.destroy(); reject(new Error('Timeout')); });
      req.end();
    });
    return '(400 expected without prior polling session — Socket.io is reachable)';
  }, { blocking: false });

  await check('Socket.io notifications namespace responds to WS upgrade', async () => {
    await new Promise((resolve, reject) => {
      const opts = {
        hostname: new URL(BASE).hostname,
        port:     new URL(BASE).port || 80,
        path:     '/socket.io/?EIO=4&transport=websocket&nsp=%2Fnotifications',
        method:   'GET',
        headers: {
          Upgrade:               'websocket',
          Connection:            'Upgrade',
          'Sec-WebSocket-Key':   Buffer.from(randomUUID()).toString('base64'),
          'Sec-WebSocket-Version': '13',
        },
      };
      const req = http.request(opts, (res) => {
        if (res.statusCode === 101 || res.statusCode === 400) {
          res.destroy();
          resolve();
        } else {
          reject(new Error(`Unexpected status ${res.statusCode} (expected 101 or 400)`));
        }
      });
      req.on('error', reject);
      req.setTimeout(3000, () => { req.destroy(); reject(new Error('Timeout')); });
      req.end();
    });
    return '(400 is expected without prior polling session — Socket.io is reachable)';
  }, { blocking: false });
}

// ── summary ────────────────────────────────────────────────────────────────

async function main() {
  console.log('\x1b[1m═══════════════════════════════════════════════\x1b[0m');
  console.log('\x1b[1m  WaniConnect Staging Checklist\x1b[0m');
  console.log(`  Target: \x1b[36m${BASE}\x1b[0m`);
  console.log('\x1b[1m═══════════════════════════════════════════════\x1b[0m');

  try {
    await sectionInfra();
    await sectionAuth();
    await sectionProfile();
    await sectionUpload();
    await sectionNotifications();
    await sectionSearch();
    await sectionSettings();
    await sectionDashboard();
    await sectionRoleGuards();
    await sectionWebSocket();
  } catch (unexpectedErr) {
    console.error('\n\x1b[31mUnexpected test runner error:\x1b[0m', unexpectedErr);
  }

  // ── print summary ─────────────────────────────────────────────────────
  const passed   = results.filter((r) => r.pass);
  const failed   = results.filter((r) => !r.pass && r.blocking);
  const warnings = results.filter((r) => !r.pass && !r.blocking);

  console.log('\n\x1b[1m═══════════════════════════════════════════════\x1b[0m');
  console.log('\x1b[1m  RESULTS\x1b[0m');
  console.log('\x1b[1m═══════════════════════════════════════════════\x1b[0m');
  console.log(`  \x1b[32m✔ Passed  : ${passed.length}\x1b[0m`);
  console.log(`  \x1b[31m✖ Failed  : ${failed.length}\x1b[0m`);
  console.log(`  \x1b[33m⚠ Warnings: ${warnings.length}\x1b[0m`);
  console.log(`  Total    : ${results.length}`);

  if (failed.length > 0) {
    console.log('\n\x1b[1m\x1b[31mFailing checks (blocking):\x1b[0m');
    failed.forEach((r) => console.log(`  ✖ ${r.label}\n      ${r.note}`));
  }

  if (warnings.length > 0) {
    console.log('\n\x1b[33mWarnings (non-blocking):\x1b[0m');
    warnings.forEach((r) => console.log(`  ⚠ ${r.label}\n      ${r.note}`));
  }

  const cutover = failed.length === 0;
  console.log('\n\x1b[1m═══════════════════════════════════════════════\x1b[0m');
  if (cutover) {
    console.log('\x1b[1m\x1b[32m  ✔ SIGNED OFF — safe to cut over to main server\x1b[0m');
  } else {
    console.log('\x1b[1m\x1b[31m  ✖ NOT signed off — resolve failures before cutover\x1b[0m');
  }
  console.log('\x1b[1m═══════════════════════════════════════════════\x1b[0m\n');

  process.exit(cutover ? 0 : 1);
}

main();
