# Notifications & Web Push — smoke checklist

**Safety:** Do not run `prisma migrate reset`, drop the database, or truncate user tables. Schema changes are additive only.

## 0. Config

- [ ] Local `backend/.env` has `PUSH_VAPID_PUBLIC_KEY` / `PUSH_VAPID_PRIVATE_KEY` / `PUSH_VAPID_SUBJECT`
- [ ] Staging/prod merge overlays from `infra/.vapid-staging.env` / `infra/.vapid-prod.env` (or `infra/.vapid-keys.env`) into the real env files on the VPS — **do not commit private keys**
- [ ] Restart backend after env changes
- [ ] `GET /api/notifications/push/public-key` → `{ "enabled": true, "publicKey": "..." }`

## 1. Opt-in (installed PWA / TWA / HTTPS)

- [ ] Log in as a **candidate**
- [ ] Home soft prompt **Enable alerts** (or Settings → Notifications → Enable)
- [ ] Browser/OS grants notification permission
- [ ] Settings shows “Enabled for this device”
- [ ] Log out / log back in: quiet re-subscribe (no second permission prompt if already granted)

Local CRA note: set `REACT_APP_ENABLE_SW_DEV=true` so the service worker stays registered for push testing.

## 2. Candidate catalog

| Trigger | Expect inbox | Expect OS push (if subscribed + pref on) |
|---------|--------------|------------------------------------------|
| Someone sends INTEREST | Interest row | yes (`notifInterests`) |
| Someone declines your interest | Declined (`INTEREST_DECLINED`) | yes |
| Mutual INTEREST | “It's a match” → Matches | yes (`notifMatches`) |
| Chat while not viewing thread | Message preview | yes (`notifMessages`) |
| Other candidate views your profile | Profile viewed | only if `notifProfileViews` on |
| Admin approves Aadhaar | Verification approved | yes (`notifVerification`) |
| Admin rejects Aadhaar | Verification needs changes | yes |
| You shortlist someone | **Nothing** | never |

Privacy checks:

- [ ] Settings → Privacy → **Who viewed your profile** OFF → your visits leave no footprint; visitors list empty; no view alerts
- [ ] Turn ON again → visits resume; inbox can show views

## 3. Creator catalog

| Trigger | Expect |
|---------|--------|
| Interest on managed profile | Inbox (+ push if prefs allow) |
| Decline / mutual on managed profile | Inbox |
| Candidate accepts invite | “Candidate joined” |
| Chat message | **No** chat body / no chat surface |
| Aadhaar decision | **No** creator notify |
| Who viewed | **No** Viewed tab / empty visitors API |
| Community adopt/intro | Candidate parties only (not family creator spam) |

## 4. Pref / mute

- [ ] Toggle Mutual matches / Interests / Messages / Verification / Profile views and confirm push respects each key
- [ ] Sounds off → push payload `silent` / no sound where supported

## 5. Click paths

- [ ] OS notification click opens the deep link (chat / matches / verification / notifications)
- [ ] In-app bell → Notifications page → row opens correct destination

## 6. Staging (after keys deployed)

- [ ] Public-key endpoint enabled on staging host
- [ ] Interest from account A → OS tray on account B with app backgrounded / killed (TWA)

## Pass criteria

Push enabled end-to-end for at least **interest** and **chat** on one staging or local HTTPS session; locked catalog events create inbox rows with correct role gates; shortlist never notifies; DB untouched beyond additive migrate.
