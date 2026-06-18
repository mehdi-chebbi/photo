# Frontend image — Vite production build served by nginx.
# Build:  docker build -t mehdino123/front-photo:latest11 .
# Context: front/
#
# VITE_API_BASE_URL is baked at BUILD time. Set it as a build arg:
#   docker build --build-arg VITE_API_BASE_URL=http://<BACKEND_LB_IP>:3232 \
#                -t mehdino123/front-photo:latest11 .

# ---------- build stage ----------
FROM node:20-slim AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

# Bake the backend URL into the build (falls back to localhost:3000 if unset)
ARG VITE_API_BASE_URL=http://localhost:3000
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
RUN npm run build

# ---------- runtime stage ----------
FROM nginx:alpine

# Custom nginx config (SPA fallback + static caching)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Static assets from builder
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
