# Higher version of bun fail. Can verify once bun fixes this
FROM oven/bun:1.0.11 as build
WORKDIR /app
COPY . .
RUN bun install
RUN bun turbo build --filter token-list-api

FROM ubuntu:latest
WORKDIR /app
COPY --from=build /app/apis/token-list/bin /app/bin

CMD [ "/app/bin" ]