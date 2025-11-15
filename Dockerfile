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


FROM node:24-alpine AS runtime
WORKDIR /app
COPY --from=builder /app/.output ./
RUN mkdir -p /var/lib/panel && chown -R node:node /var/lib/panel && chmod -R 755 /var/lib/panel
EXPOSE 3000
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000
CMD ["node", "server/index.mjs"]
