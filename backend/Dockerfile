# backend/Dockerfile
FROM node:20-alpine

WORKDIR /app

# Installer les dépendances en premier (cache Docker).
COPY package*.json ./
RUN npm ci --omit=dev

# Copier le reste du code.
COPY . .

ENV NODE_ENV=production
EXPOSE 5000

# Healthcheck applicatif.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:5000/health || exit 1

CMD ["node", "server.js"]
