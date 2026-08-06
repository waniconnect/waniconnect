# TWA identity — Phase 1.2 (locked)

| Field | Value | Notes |
|--------|--------|--------|
| Start URL | `https://waniconnect.com/` | Prod HTTPS origin (not staging) |
| Host | `waniconnect.com` | Must match Digital Asset Links later |
| Package name | `com.waniconnect.app` | Android applicationId — hard to change after Play |
| App name | `WaniConnect` | Launcher / Bubblewrap display name |
| Short name | `WaniConnect` | From PWA `short_name` |
| Theme color | `#FBF7F2` | From `manifest.json` |
| Background | `#FBF7F2` | From `manifest.json` |
| Orientation | `portrait` | Matches PWA |

## Explicitly not used for v1 TWA
- `https://staging.waniconnect.com` — QA web only
- Personal GitHub package naming

## Status
**Locked** — user confirmed OK (2026-08-04).

## Phase 1.3
**Done** — Android project generated in `android-twa/` from live `https://waniconnect.com/manifest.json` (icons fetched from prod).

## Phase 1.4
**Done** — `android.keystore` created (alias `android`, RSA 2048, ~27y validity).
- Credentials: `android-twa/.keystore-secrets` (gitignored) — **back up offline; loss blocks Play updates**
- Build env: `BUBBLEWRAP_KEYSTORE_PASSWORD` + `BUBBLEWRAP_KEY_PASSWORD` (same value; PKCS12)
- SHA256 (upload / assetlinks later): `5A:C4:9D:30:63:9F:4B:68:F1:C4:90:9C:40:8E:4E:26:70:59:E6:A3:93:DC:88:2D:CD:91:A6:75:50:3C:DB:84`

## Phase 1.5
**Done** — signed release APK:
- `android-twa/app-release-signed.apk` (~2.7 MB)
- Package `com.waniconnect.app` → `https://waniconnect.com/`
- Note: root `build.gradle` uses `mavenCentral()` (not dead `jcenter()`); Bubblewrap JDK path set to `C:\Java\jdk-17` (junction) so signing quotes correctly on Windows

## Play P1 — AAB (2026-08-05)
**Done** — Play upload bundle built:
- `android-twa/app-release-bundle.aab` (~2.8 MB) — upload this to Play Console
- `android-twa/app-release-signed.apk` refreshed same build
- Next: **P2** Play Console app create + listing

## Play P2.1 — developer identity (2026-08-06)
**Unblocked** — Google Play developer account / identity verification approved.
- Next in Console: Create app → package `com.waniconnect.app` → upload `app-release-bundle.aab`
- After Play App Signing is on: **append** App Signing SHA-256 to `public/.well-known/assetlinks.json` (keep upload-key fingerprint)

## Phase 1.6
**Done** — sideloaded via `adb install -r` onto device `a82b49f7` (Xiaomi M2007J17I). Package `com.waniconnect.app` installed. URL bar expected until Phase 2 (`assetlinks.json`).

## Phase 2
**Done** — Digital Asset Links live at `https://waniconnect.com/.well-known/assetlinks.json`
- Package `com.waniconnect.app` + upload-key SHA256
- Also in repo: `public/.well-known/assetlinks.json` + nginx location in `docker/nginx-spa.conf`
- **Verified on device** (2026-08-04): fullscreen TWA (no URL bar) + login OK on mobile data

## Prod compose cutover (2026-08-04)
- `https://waniconnect.com` → **prod** stack (fresh empty DB)
- `https://staging.waniconnect.com` → staging (previous test data)
- TWA still targets apex/prod; create accounts on prod (or migrate later)
