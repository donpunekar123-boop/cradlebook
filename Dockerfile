# Cradlebook production image: a standalone Next.js server, no build tools, runs as
# an unprivileged user. Secrets come from the environment at run time, never
# from the image. See docs/DEPLOY.md.

FROM node:22-bookworm-slim AS deps
WORKDIR /app
# Prisma's migration engine links against OpenSSL.
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
# postinstall runs `prisma generate` into src/generated/prisma.
RUN npm ci --no-audit --no-fund

FROM deps AS builder
# The app's name is baked in at build time (see src/lib/brand.ts and .env.example).
ARG NEXT_PUBLIC_APP_NAME=""
ARG NEXT_PUBLIC_APP_NAME_NATIVE=""
ARG NEXT_PUBLIC_APP_NAME_NATIVE_LANG=""
ARG NEXT_PUBLIC_APP_NAME_MEANING=""
ENV NEXT_PUBLIC_APP_NAME=$NEXT_PUBLIC_APP_NAME \
    NEXT_PUBLIC_APP_NAME_NATIVE=$NEXT_PUBLIC_APP_NAME_NATIVE \
    NEXT_PUBLIC_APP_NAME_NATIVE_LANG=$NEXT_PUBLIC_APP_NAME_NATIVE_LANG \
    NEXT_PUBLIC_APP_NAME_MEANING=$NEXT_PUBLIC_APP_NAME_MEANING
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# The one-shot `migrate` service: Prisma CLI, migrations and the admin scripts
# (e.g. `npm run pin:reset`). Never serves traffic.
FROM builder AS migrate
CMD ["npx", "prisma", "migrate", "deploy"]

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    UPLOAD_DIR=/data/uploads
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
# Private media lives on a volume, outside the app and never under /public.
RUN mkdir -p /data/uploads && chown -R node:node /data && chmod 700 /data/uploads
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/login').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
