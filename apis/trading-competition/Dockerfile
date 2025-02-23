# oven/bun images dont work, have to have node underneath to build
FROM oven/bun:1.2.3@sha256:1ab5cdebde9995e8221290c13c89a473840b53131170951c63c2359b980208d0 as build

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
