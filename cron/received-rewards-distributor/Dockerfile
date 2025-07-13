# oven/bun images dont work, have to have node underneath to build
FROM oven/bun:1.2.18@sha256:2cdd9c93006af1b433c214016d72a3c60d7aa2c75691cb44dfd5250aa379986b as build

WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile --prefer-offline --ignore-scripts

ARG TURBO_TEAM
ENV TURBO_TEAM=$TURBO_TEAM
ARG TURBO_TOKEN
ENV TURBO_TOKEN=$TURBO_TOKEN
RUN bun turbo build:bin --filter @cron/received-rewards-distributor

FROM gcr.io/distroless/base-debian11
WORKDIR /app
COPY --from=build /app/cron/received-rewards-distributor/bin /app/bin

CMD [ "/app/bin" ]
