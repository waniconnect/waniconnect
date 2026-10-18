# Meta WhatsApp status webhook (one-time)

Code + local tunnel are ready. Meta still needs the **App Dashboard** callback + `messages` field once (API cannot set this without App Secret).

## 1) Callback URL (pick one)

**After prod deploy (permanent):**

```
https://waniconnect.com/api/whatsapp/webhook
```

**Local tunnel (already running for setup):**

```
https://disturbed-will-treasure-ctrl.trycloudflare.com/webhook
```

Verify token (exact):

```
wani_wa_verify_2026
```

## 2) Meta App Dashboard clicks

1. Open [developers.facebook.com](https://developers.facebook.com) → app **Wani Connect** (`2360367734703454`)
2. **WhatsApp** → **Configuration** (or **Webhooks**)
3. **Callback URL** → paste the URL from step 1  
4. **Verify token** → `wani_wa_verify_2026` → **Verify and save**
5. Under webhook fields, subscribe **`messages`** (required for delivered/read/failed)

## 3) Optional: pin override via API

After step 2 succeeds:

```bash
node register-webhook-override.cjs --url=https://waniconnect.com/api/whatsapp/webhook
```

## 4) Confirm

- Local: events land in `webhook-data/statuses.jsonl`
- Prod: `/app/data/whatsapp-webhooks/statuses.jsonl` (docker volume)
- Summarize: `node summarize-statuses.cjs`

No message sends are required for verification (Meta only GETs the challenge).
