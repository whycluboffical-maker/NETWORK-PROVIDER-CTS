# syntax=docker/dockerfile:1
#
# NestJS backend — production image.
#
# Multi-stage so the runtime image carries only production dependencies and
# compiled output, not the TypeScript toolchain.

# ---------- build ----------
FROM node:20-alpine AS build

WORKDIR /app

# Install dependencies first so this layer caches across source changes.
COPY package.json package-lock.json ./
RUN npm ci

# Prisma's client is generated from the schema, so it must be present before
# the build step even though queries are executed with `pg` at runtime.
COPY prisma ./prisma
COPY prisma.config.ts ./
COPY tsconfig*.json nest-cli.json ./
COPY src ./src

RUN npm run build


# ---------- production dependencies ----------
FROM node:20-alpine AS deps

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force


# ---------- runtime ----------
FROM node:20-alpine AS runtime

# dumb-init gives us correct PID 1 signal handling, so SIGTERM reaches Node and
# Nest's shutdown hooks actually run instead of the container being killed.
RUN apk add --no-cache dumb-init

ENV NODE_ENV=production
WORKDIR /app

# Run as a non-root user.
RUN addgroup -g 1001 -S nodejs && adduser -S nestjs -u 1001

COPY --from=deps --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=build --chown=nestjs:nodejs /app/dist ./dist
COPY --chown=nestjs:nodejs package.json ./

USER nestjs

EXPOSE 3000

# Liveness probe. Matches GET /health in app.controller.ts.
HEALTHCHECK --interval=30s --timeout=3s --start-period=15s --retries=3 \
  CMD node -e "require('http').get('http://127.0.0.1:'+(process.env.PORT||3000)+'/health',r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/main.js"]
