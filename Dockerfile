FROM node:22-alpine AS dependencies
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
FROM n8nio/n8n:2.43.7
USER root
WORKDIR /app
COPY --from=dependencies /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
COPY public ./public
COPY workflows ./workflows
COPY hosting ./hosting
RUN chown -R node:node /app
USER node
EXPOSE 10000
ENTRYPOINT ["node", "/app/hosting/start.mjs"]
