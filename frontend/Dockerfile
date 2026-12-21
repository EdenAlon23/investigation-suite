# syntax=docker/dockerfile:1
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY . .
RUN npm run build

# Plain Alpine + distro nginx instead of a prebuilt nginx image: `apk upgrade` at build time picks up
# security fixes the day Alpine ships them, instead of waiting for an upstream image rebuild.
FROM alpine:3.24 AS runtime
RUN apk upgrade --no-cache && apk add --no-cache nginx
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/dist /srv/www
# Non-root: nginx listens on 8080 (no privileged port needed) and writes only to /tmp.
USER nginx
EXPOSE 8080
CMD ["nginx", "-e", "/dev/stderr", "-g", "daemon off;"]
