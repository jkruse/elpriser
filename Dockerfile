FROM node:26-alpine AS deps
# canvas has no prebuilt binary for this image, so it is compiled from source
RUN apk add --no-cache python3 g++ make pkgconfig pixman-dev cairo-dev pango-dev
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

FROM node:26-alpine
RUN apk add --no-cache cairo pango ttf-liberation tzdata
# The cron schedule in config/cronjobs is in Danish time
ENV TZ=Europe/Copenhagen
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY config/cronjobs /etc/crontabs/root
COPY src ./
CMD ["crond", "-f", "-d", "8"]
