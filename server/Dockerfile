FROM node:22.23.4-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY relay.js ./
USER node
EXPOSE 8980
CMD ["node", "relay.js"]
