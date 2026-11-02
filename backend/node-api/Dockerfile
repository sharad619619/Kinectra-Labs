# ===============================================================================
# Kinectra Node-API Backend Dockerfile
# Node 20 LTS Alpine Multi-Stage Production Build
# ===============================================================================
FROM node:20-alpine AS builder

WORKDIR /app

RUN npm install -g pnpm

COPY package.json pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile || pnpm install

COPY . .
RUN node ./build.mjs

# --- Production Runner ---
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production \
    PORT=8085

COPY --from=builder /app/package.json ./
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules

EXPOSE 8085

CMD ["node", "--enable-source-maps", "./dist/index.mjs"]
