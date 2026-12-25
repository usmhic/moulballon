# syntax=docker/dockerfile:1
#
# Image: moulballon-web. Build it from the repository root with
#   docker build -t moulballon-web:local web
# or build the whole stack with `docker compose build`.

# The app is built once, on the machine running the build, because its output is
# plain JavaScript. Only the production dependencies are installed for the
# target platform, which keeps multi-platform builds fast.
FROM --platform=$BUILDPLATFORM node:24-alpine AS build
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH CI=true
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml .npmrc ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

# Production dependencies only, for the runtime image.
FROM node:24-alpine AS prod-deps
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH CI=true
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml .npmrc ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile --prod --ignore-scripts

FROM node:24-alpine
LABEL org.opencontainers.image.title="moulballon-web" \
      org.opencontainers.image.description="Moul Ballon web app (SvelteKit, Node.js)" \
      org.opencontainers.image.source="https://github.com/usmhic/moulballon" \
      org.opencontainers.image.licenses="AGPL-3.0-or-later"
WORKDIR /app
# Photos can be up to 5 MB (checked by the app with a clear message), so allow
# request bodies a little larger than adapter-node's 512 kB default.
ENV NODE_ENV=production PORT=3000 BODY_SIZE_LIMIT=10M
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/build ./build
COPY --chown=node:node package.json ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=3 \
    CMD ["node", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/healthz').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "build"]
