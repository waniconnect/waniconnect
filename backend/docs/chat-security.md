# Chat security model (server-side)

WaniConnect chat is **not** WhatsApp/Signal end-to-end encryption.  
It is **authenticated, membership-gated messaging** with **AES-256-GCM encryption at rest** on the server.

## Threat model (what we protect)

| Threat | Mitigated? |
|---|---|
| Network eavesdropper (with TLS) | Yes — HTTPS/WSS in production |
| Stolen DB without app secrets | Mostly — message bodies are ciphertext; previews are type labels only |
| Stolen DB + `CHAT_ENCRYPTION_SECRET` | No — server can decrypt (by design) |
| Compromised app / admin / moderation | No — operators can decrypt for safety review |
| User A reading User B’s thread via API | Yes — JWT + RBAC + `assertConversationMember` |
| XSS via message HTML | Yes — React text rendering |

## What is encrypted

- Message bodies: AES-256-GCM (`ciphertext`, `iv`, `authTag`, `keyVersion`)
- AAD: `chat:{conversationId}` (binds ciphertext to that conversation)
- New file attachments: encrypted on disk (`WCENC1…` envelope under `storage/chat`)

## What is not encrypted / not private from the server

- `previewText` stores only safe labels: `Message`, `Photo`, `Document`, `This message was deleted`
- Push/notification bodies use those labels (not message content)
- The running server decrypts on read for authorized participants and admin moderation
- `sessionStorage` may hold decrypted messages **while logged in**; cleared on logout; cleared when the tab/session ends

## Keys and rotation

- Current key: `CHAT_ENCRYPTION_SECRET` (≥32 chars, must ≠ `JWT_SECRET`)
- Version label: `CHAT_ENCRYPTION_KEY_VERSION` (default `v1`)
- Previous key (optional): `CHAT_ENCRYPTION_SECRET_PREVIOUS` + `CHAT_ENCRYPTION_KEY_VERSION_PREVIOUS`
- Encrypt with current version; decrypt by stored `keyVersion`
- Key material is `SHA-256(secret)` → AES-256 key

## AuthN / AuthZ

- REST: `JwtAuthGuard` + `RolesGuard` (CANDIDATE) + `ChatAccessGuard` (verified email/phone + profile `APPROVED`)
- WebSocket connect: JWT in `handshake.auth.token`, same eligibility + `tokenVersion`
- Conversation access: `assertConversationMember` on list/read/send/react/delete/attachments
- `chat:activate`: membership check + session still active/not banned

## IDs

Message IDs use Prisma `cuid()` (non-sequential, unique). Not UUID format; acceptable for this model.

## Rate limits

- App: max 12 messages / user / minute (`assertMessagingRateLimit`)
- WS connect: ~20 attempts / IP / minute
- Global Nest throttler also applies to HTTP

## Delete for everyone

Within 15 minutes, sender can delete for everyone: ciphertext replaced with empty encrypted payload; attachment file bytes wiped; preview set to deleted label.

## CSRF

Chat APIs use `Authorization: Bearer <JWT>` (not cookie session for API auth). Classic CSRF against cookie-authenticated form posts does not apply to these endpoints.

## Replay

Socket.IO / HTTPS do not implement cryptographic message replay tokens. Replaying a captured WS frame without a valid live session is not useful; REST mutating calls require a valid JWT. Documented as accepted for this threat model.

## HTTPS / WSS

Enforced at reverse proxy / CDN. Application code assumes TLS in production (`ALLOWED_ORIGINS` / `CLIENT_URL` required when `NODE_ENV=production`).

## Operational checklist (outside this module)

- Independent pen-test or review by someone who did not write the chat code
- Dependency vulnerability scan
- TLS redirect, security headers (CSP, HSTS), secret management, backups
- Monitoring for abuse signals (`ChatAbuseSignal`, moderation events)
