# ---------------------------------------------------------------------------
# WaniConnect backend – multi-stage Docker build
#
# Stage 1 (builder): install all deps, compile TypeScript, generate Prisma
# Stage 2 (runner):  copy only production artifacts → lean final image
# ---------------------------------------------------------------------------

# ── Stage 1: builder ───────────────────────────────────────────────────────
FROM cgr.dev/chainguard/node:24-dev AS builder

WORKDIR /app

# Install build deps and apply OS security updates
RUN apk upgrade --no-cache && apk add --no-cache python3 make g++

# Install all dependencies (including devDeps for the build)
COPY package*.json ./
RUN npm ci

# Copy source and compile
COPY . .
RUN npx prisma generate
RUN npm run build
RUN npm prune --omit=dev


# ── Stage 2: runner ────────────────────────────────────────────────────────
FROM cgr.dev/chainguard/node:24-dev AS runner

WORKDIR /app

ENV NODE_ENV=production

# Apply OS security updates for runtime image
RUN apk upgrade --no-cache

# Bring in production dependencies from the builder stage
COPY --from=builder /app/node_modules ./node_modules

# Prisma schema + config (needed for migrate deploy + client)
COPY prisma ./prisma
COPY prisma.config.ts ./prisma.config.ts

# Compiled NestJS output
COPY --from=builder /app/dist ./dist

# Ops scripts (admin upsert, seeds) + generated Prisma client for tsx scripts
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/src/generated ./src/generated

# Chat attachment storage directory
RUN mkdir -p storage/chat

# Non-root user for security
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
RUN chown -R appuser:appgroup /app
USER appuser

EXPOSE 4000

# Run Prisma migrations then start the server
CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && node dist/main"]
