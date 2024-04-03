# Higher version of bun fail. Can verify once bun fixes this
FROM oven/bun:1.0.11 as build
WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile
RUN bun turbo build --filter public-api

FROM ubuntu:latest
WORKDIR /app
COPY --from=build /app/apis/public-api/bin /app/bin

CMD [ "/app/bin" ]