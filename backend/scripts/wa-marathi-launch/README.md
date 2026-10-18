# WhatsApp Marathi launch blast

## Swap template + header (before any send)

1. Approve the **new** template in Meta (Marketing).
2. Edit [`campaign.config.json`](campaign.config.json):
   - `template_name` → exact Meta name
   - `language_code` → e.g. `mr`
   - `header.local_file` → new image filename in this folder (or keep URL)
   - `header.s3_key` / `header.public_url` → unique CDN path for the new image
3. Drop the new header image next to this README (e.g. `header-v2.jpg`) and point `local_file` at it.
4. Recipients Excel: `recipients-1000.xlsx` (phones only; `send`/`opt_in` already yes).

**Current sender assumes:** IMAGE header + **static** body + **static** URL button (no body/button params).  
If the new template has `{{1}}` body vars or a **dynamic** URL button, tell the agent before blasting — payload must match Meta.

## Commands (do not run until you say so)

```bash
cd backend
# dry-run (upload image only, no messages)
node scripts/wa-marathi-launch/send-marathi-launch.cjs --dry-run --limit=1

# wave 1
node scripts/wa-marathi-launch/send-marathi-launch.cjs --limit=50 --xlsx=recipients-1000.xlsx
```

Config file can be overridden: `--config=campaign.config.json`

## Status webhook (delivery / read / failed) — before any blast

Production Nest endpoint (after deploy):

`https://waniconnect.com/api/whatsapp/webhook`

Local (for immediate Meta registration / blast tooling):

```bash
# terminal 1
node scripts/wa-marathi-launch/status-webhook-server.cjs

# terminal 2 — public HTTPS tunnel to local :8799
cloudflared tunnel --url http://127.0.0.1:8799

# register Meta WABA override (no message sends)
node scripts/wa-marathi-launch/register-webhook-override.cjs --url=https://<tunnel-host>/webhook

# after prod deploy, point Meta at Nest permanently:
node scripts/wa-marathi-launch/register-webhook-override.cjs --url=https://waniconnect.com/api/whatsapp/webhook
```

Statuses land in `webhook-data/statuses.jsonl` (local) or `/app/data/whatsapp-webhooks/statuses.jsonl` (prod volume). Join with Excel:

```bash
node scripts/wa-marathi-launch/summarize-statuses.cjs
```

Verify token default: `wani_wa_verify_2026` (`WHATSAPP_WEBHOOK_VERIFY_TOKEN`).
