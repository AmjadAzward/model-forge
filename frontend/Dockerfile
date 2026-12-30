FROM node:24-bookworm-slim
WORKDIR /srv
COPY package*.json ./
RUN npm ci
COPY app ./app
COPY tsconfig.json next.config.js ./
ARG NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api/v1
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL NEXT_TELEMETRY_DISABLED=1
RUN npm run build && chown -R node .next
USER node
CMD ["npm","start"]
