# Portable image for Render / Railway / Fly.io / any Docker host.
FROM node:22-bookworm-slim

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080
ENV DATA_DIR=/data

COPY package.json package-lock.json ./
RUN npm ci --include=dev

COPY . .
RUN npm run build

VOLUME ["/data"]
EXPOSE 8080

CMD ["npm", "run", "start"]
