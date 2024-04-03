# Higher version of bun fail. Can verify once bun fixes this
FROM oven/bun:1.0.11 as build
WORKDIR /app
COPY . .
RUN bun install
RUN bun turbo build --filter extractor-api

FROM ubuntu:latest
WORKDIR /app
COPY --from=build /app/apis/extractor/bin /app/bin

CMD [ "/app/bin" ]