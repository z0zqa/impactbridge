# ImpactBridge – obraz produkcyjny (jeden proces: API + zbudowana aplikacja).
# Budowanie:   docker build -t impactbridge .
# Uruchomienie: docker run -p 8787:8787 -v impactbridge-data:/app/data --env-file .env impactbridge

FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim
ENV NODE_ENV=production PORT=8787 IMPACTBRIDGE_DB=/app/data/impactbridge.sqlite
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/server ./server
COPY --from=build /app/public/knowledge ./public/knowledge
COPY --from=build /app/src/lib/network/vocab.json ./src/lib/network/vocab.json
COPY --from=build /app/src/lib/live/concepts-ml.json ./src/lib/live/concepts-ml.json
RUN mkdir -p /app/data && chown -R node:node /app/data
USER node
EXPOSE 8787
VOLUME ["/app/data"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8787)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "--experimental-sqlite", "--disable-warning=ExperimentalWarning", "server/index.mjs"]
