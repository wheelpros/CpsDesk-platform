# Build from the repository root: docker build -f apps/login/Dockerfile .
FROM node:22-alpine AS build
WORKDIR /repo
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm turbo run build --filter=@cpsdesk/login...
RUN pnpm --filter=@cpsdesk/login deploy --prod --legacy /out

FROM node:22-alpine
ENV NODE_ENV=production
# The runtime needs node only; npm and corepack bring their own vulnerable dependencies.
RUN rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
 && apk upgrade --no-cache
WORKDIR /app
COPY --from=build --chown=node:node /out/dist ./dist
COPY --from=build --chown=node:node /out/node_modules ./node_modules
COPY --from=build --chown=node:node /out/package.json ./package.json
USER node
EXPOSE 3300
HEALTHCHECK --interval=15s --timeout=3s CMD wget -qO- http://127.0.0.1:3300/health || exit 1
CMD ["node", "dist/main.js"]
