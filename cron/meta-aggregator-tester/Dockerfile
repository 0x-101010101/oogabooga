# oven/bun images dont work, have to have node underneath to build
FROM oven/bun:1.2.21@sha256:5a2011bf09364b9af658ac1e66f60d08092f4291aeefbff448d58b027734fdd0 as build

WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile --prefer-offline --ignore-scripts

ARG TURBO_TEAM
ENV TURBO_TEAM=$TURBO_TEAM
ARG TURBO_TOKEN
ENV TURBO_TOKEN=$TURBO_TOKEN
RUN bun turbo build:bin --filter @cron/meta-aggregator-tester

FROM gcr.io/distroless/base-debian11
WORKDIR /app
COPY --from=build /app/cron/meta-aggregator-tester/bin /app/bin

CMD [ "/app/bin" ]
