# Build from the repository root: docker build -f apps/web/Dockerfile .
FROM node:22-alpine AS build
WORKDIR /repo
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm turbo run build --filter=@cpsdesk/web...

# Caddy 2.11.9 was released with x/net and compress versions that have known high-severity
# holes, so it is rebuilt with fixed ones. Go back to the plain caddy image once a release
# includes them.
FROM caddy:2.11.9-builder-alpine AS caddy
RUN xcaddy build v2.11.9 \
  --replace golang.org/x/net=golang.org/x/net@v0.64.0 \
  --replace github.com/klauspost/compress=github.com/klauspost/compress@v1.20.3

FROM caddy:2.11.9-alpine
COPY --from=caddy /usr/bin/caddy /usr/bin/caddy
RUN apk upgrade --no-cache
COPY apps/web/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /repo/apps/web/dist /srv
EXPOSE 8080
