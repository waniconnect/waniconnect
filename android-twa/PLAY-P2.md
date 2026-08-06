# Play Console — P2.1 create app + first AAB upload

Use this while logged into [Google Play Console](https://play.google.com/console).

## Locked identity

| Field | Value |
|--------|--------|
| App name | WaniConnect |
| Package name | `com.waniconnect.app` |
| Default language | English (United States) — add Marathi later if desired |
| App / game | **App** |
| Free / paid | **Free** |
| Declarations | Accept Play policies / US export laws as shown |

## Upload artifact

Path (local):

`c:\Users\Atharva\Downloads\waniconnect\android-twa\app-release-bundle.aab`

(~2.7 MB, signed with upload keystore alias `android`)

## Step-by-step (P2.1)

1. Open https://play.google.com/console → **Create app**
2. Fill name / language / app / free → create
3. Dashboard → **Test and release** → **Internal testing** (or Production later)
4. **Create new release** → upload `app-release-bundle.aab`
5. When asked, enable **Play App Signing** (recommended — keep it on)
6. After upload succeeds, open **Setup → App signing** (or Release → App integrity)
7. Copy **App signing key certificate → SHA-256 certificate fingerprint**
8. Paste that SHA-256 here in chat — we will **append** it to `assetlinks.json` (do not remove the upload-key fingerprint already live)

Upload-key SHA-256 already in assetlinks:

`5A:C4:9D:30:63:9F:4B:68:F1:C4:90:9C:40:8E:4E:26:70:59:E6:A3:93:DC:88:2D:CD:91:A6:75:50:3C:DB:84`

## Store listing draft (2.2 — paste when ready)

**Short description** (max 80 chars):

```
Wani community matrimony — biodata, matches, Kundali & private chat.
```

**Full description:**

```
वाणी Connect (WaniConnect) is a matrimony app built for the Wani community — tradition and technology together, with equal respect for every member and every family.

• Create a detailed profile (or invite family to help)
• Upload biodata and review mapped details
• Discover and shortlist compatible matches
• Kundali insights for cultural matching
• Private in-app chat after mutual interest
• Privacy controls, blocks, and verification

Where Traditions Meet True Connections.
Website: https://waniconnect.com
```

**App category:** Lifestyle or Social (Dating/matrimony — pick closest allowed; often **Lifestyle** or **Social**)

**Contact:** use your Play developer email + `https://waniconnect.com` + privacy URL `https://waniconnect.com/privacy`

## Graphics still needed (2.2+)

| Asset | Spec |
|--------|------|
| App icon | 512×512 PNG (use `public/icons/icon-512x512.png` or maskable) |
| Feature graphic | 1024×500 |
| Phone screenshots | min 2, up to 8 (1080×1920 or similar) |

## Privacy / policy (P3 prep)

- Privacy policy URL: `https://waniconnect.com/privacy`
- Data safety form: account, photos, messages, approx location (city), device IDs as applicable — fill carefully when Console asks
