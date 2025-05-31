# oven/bun images dont work, have to have node underneath to build
FROM oven/bun:1.2.15@sha256:8b5e8d3b6a734ae438c7c6f1bdc23e54eb9c35a0e2e3099ea2ca0ef781aca23b as build

WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile --prefer-offline --ignore-scripts

ARG TURBO_TEAM
ENV TURBO_TEAM=$TURBO_TEAM
ARG TURBO_TOKEN
ENV TURBO_TOKEN=$TURBO_TOKEN
RUN bun turbo build:bin --filter @oogabooga/trading-competition-api

FROM gcr.io/distroless/base-debian11
WORKDIR /app
COPY --from=build /app/apis/trading-competition/bin /app/bin

CMD [ "/app/bin" ]
