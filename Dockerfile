# Build stage
FROM node:24-alpine AS builder
RUN corepack enable && corepack prepare pnpm --activate
WORKDIR /app

# Copy dependency files
COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --frozen-lockfile

# Copy only necessary application files
COPY nuxt.config.ts tsconfig.json ./
COPY app ./app
COPY server ./server
COPY shared ./shared
COPY public ./public

RUN pnpm build
RUN rm -rf .output/server/node_modules/@libsql
RUN cp -rL node_modules/@libsql .output/server/node_modules/@libsql
RUN cp -r server/database .output/server/database

# Runtime stage
FROM node:24-alpine AS runtime

# Install dumb-init for proper signal handling, curl for healthchecks, and docker-cli along with docker-compose for container management
# Docker CLI is needed to execute docker compose commands (socket is mounted from host)
RUN apk add --no-cache dumb-init curl docker-cli docker-compose

# Create docker group with GID 999 (common default, can be overridden via build arg)
# This allows the node user to access the Docker socket mounted from the host
# If the specified GID is already in use, create the group without specifying GID
ARG DOCKER_GID=999
RUN if ! getent group docker >/dev/null 2>&1; then \
      if ! addgroup -g ${DOCKER_GID} docker 2>/dev/null; then \
        addgroup docker; \
      fi; \
    fi && \
    addgroup node docker

# Create app directory and set ownership
WORKDIR /app

# Create data directory with proper permissions
RUN mkdir -p /var/lib/dc-panel && \
    chown -R node:node /var/lib/dc-panel && \
    chmod -R 755 /var/lib/dc-panel

# Copy application files from builder
COPY --from=builder --chown=node:node /app/.output ./

# Switch to non-root user
USER node

# Expose port
EXPOSE 3000

# Set environment variables
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "server/index.mjs"]
