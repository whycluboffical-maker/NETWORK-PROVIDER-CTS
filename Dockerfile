# =============================================================================
# Stage 1: builder
# Install all deps (including devDependencies) and compile TypeScript.
# =============================================================================
FROM node:22-alpine AS builder

WORKDIR /app

# Copy package manifests first so Docker layer-caches the install step.
COPY package.json package-lock.json ./

# Install ALL dependencies (dev deps required for `nest build` / tsc).
RUN npm ci

# Copy the rest of the source.
COPY nest-cli.json tsconfig.json tsconfig.build.json ./
COPY src/ ./src/

# Compile TypeScript → dist/
RUN npm run build

# =============================================================================
# Stage 2: production image
# Only copies compiled output and production deps — no source, no dev tools.
# =============================================================================
FROM node:22-alpine AS production

# Add dumb-init so Node receives signals correctly (graceful shutdown).
RUN apk add --no-cache dumb-init

WORKDIR /app

# Copy package manifests.
COPY package.json package-lock.json ./

# Install production dependencies only.
RUN npm ci --omit=dev

# Copy compiled output from builder stage.
COPY --from=builder /app/dist ./dist

# App binds to 0.0.0.0 via process.env.PORT (default 3000).
EXPOSE 3000

# Run as non-root user for security.
USER node

# Use dumb-init as PID 1 so SIGTERM propagates correctly to Node.
# NestJS has app.enableShutdownHooks() — this ensures it fires.
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/main"]
