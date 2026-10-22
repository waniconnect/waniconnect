# WaniConnect frontend (CRA) — multi-stage build → nginx SPA
# Build args bake REACT_APP_* into the static bundle (must match backend secrets per env).

# Pinned for Oct 2026 Node security release (CVE-2026-111497 et al.) — do not float to unpatched 22.x.
FROM node:22.23.4-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps

COPY public ./public
COPY scripts ./scripts
COPY src ./src
COPY tailwind.config.js ./tailwind.config.js
COPY postcss.config.js ./postcss.config.js

ARG REACT_APP_WANI_DEVICE_GATE_SECRET=
ENV REACT_APP_WANI_DEVICE_GATE_SECRET=$REACT_APP_WANI_DEVICE_GATE_SECRET
# dual|cookie = REST uses HttpOnly cookie + CSRF (no Bearer). off = Bearer as before.
ARG REACT_APP_AUTH_COOKIE_MODE=cookie
ENV REACT_APP_AUTH_COOKIE_MODE=$REACT_APP_AUTH_COOKIE_MODE
ENV GENERATE_SOURCEMAP=false

RUN CI=false npm run build

FROM nginx:1.27-alpine AS runner
COPY docker/nginx-spa.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/build /usr/share/nginx/html

EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --retries=8 --start-period=20s \
  CMD wget -qO- http://127.0.0.1:3000/ >/dev/null || exit 1

CMD ["nginx", "-g", "daemon off;"]
