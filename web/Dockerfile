# CoffeePOS web — image chạy trên VPS (build ở máy dev/GitHub Actions, KHÔNG build trên VPS 1GB RAM)
# Build (từ gốc repo): docker build --build-context migrations=db/migrations -t coffeepos-web:latest web
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# db.ts tạo Pool khi nạp module; Pool chưa kết nối nên URL giả đủ cho bước build
ARG NEXT_DEPLOYMENT_ID
ENV NEXT_DEPLOYMENT_ID=$NEXT_DEPLOYMENT_ID
RUN DATABASE_URL=postgresql://build:build@127.0.0.1:1/build SESSION_SECRET=build-only-secret-not-used-at-runtime-000 npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --from=build --chown=app:app /app/public ./public
# REQ-012: bộ chạy migration + file migration (build context "migrations" = db/migrations) — deploy.sh chạy trước khi đổi bản
COPY --from=build --chown=app:app /app/scripts/migrate.mjs ./scripts/migrate.mjs
COPY --from=migrations --chown=app:app . ./migrations
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health >/dev/null || exit 1
CMD ["node", "server.js"]
