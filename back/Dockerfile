# Backend image — Node/Express API (server.js)
# Build:  docker build -t mehdino123/back-photo:latest11 .
# Context: back/
FROM node:20-slim

WORKDIR /app

# Install deps (bcrypt + sharp ship prebuilt binaries for linux/x64 glibc)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# App source (server.js is the single entrypoint; backend calls clip.py over HTTP)
COPY server.js ./

# Uploads dir is mounted from PVC at runtime; ensure it exists for local runs
RUN mkdir -p /app/uploads

EXPOSE 3232

CMD ["node", "server.js"]
