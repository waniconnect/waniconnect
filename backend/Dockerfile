# ---------------------------------------------------------------------------
# WaniConnect backend – multi-stage Docker build
#
# Stage 1 (builder): install all deps, compile TypeScript, generate Prisma
# Stage 2 (runner):  copy only production artifacts → lean final image
# ---------------------------------------------------------------------------

# ── Stage 1: builder ───────────────────────────────────────────────────────
# Pinned for Oct 2026 Node security release (CVE-2026-111497 et al.) — do not float to unpatched 22.x.
FROM node:22.23.4-alpine AS builder

WORKDIR /app

RUN apk upgrade --no-cache && apk add --no-cache python3 make g++

COPY package*.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./prisma.config.ts
RUN npm ci --ignore-scripts
# sharp needs its install script for the alpine native binary (ignore-scripts skips it).
RUN npm rebuild sharp

COPY . .
ENV DATABASE_URL="postgresql://build:build@127.0.0.1:5432/build?schema=public"
RUN npx prisma generate
RUN npm run build
RUN npm prune --omit=dev


# ── Stage 2: runner ────────────────────────────────────────────────────────
FROM node:22.23.4-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

RUN apk upgrade --no-cache

COPY --from=builder /app/node_modules ./node_modules

COPY prisma ./prisma
COPY prisma.config.ts ./prisma.config.ts

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/src/generated ./src/generated

RUN mkdir -p storage/chat

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
RUN chown -R appuser:appgroup /app
USER appuser

EXPOSE 4000

CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && node dist/main"]
