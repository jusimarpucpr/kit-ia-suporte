FROM node:24-bookworm-slim
WORKDIR /app
COPY --chmod=0644 package*.json ./
RUN npm ci --fetch-retries=1 --fetch-timeout=20000 --ignore-scripts --omit=dev --no-audit --no-fund
COPY --chmod=0644 bot.js qr.js iniciar.js ./
USER node
CMD ["node", "iniciar.js"]
