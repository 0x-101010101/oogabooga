FROM oven/bun:1.2.17@sha256:2cd6a1d9e3d505725243c9564cca08465fc6ffb12c065a09261992e650995ee6 as build

WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile --prefer-offline --ignore-scripts

ARG TURBO_TEAM
ENV TURBO_TEAM=$TURBO_TEAM
ARG TURBO_TOKEN
ENV TURBO_TOKEN=$TURBO_TOKEN
RUN bun turbo build:bin --filter @oogabooga/swap-checker-api

FROM gcr.io/distroless/base-debian11
WORKDIR /app
COPY --from=build /app/apis/swap-checker/bin /app/bin

CMD [ "/app/bin" ]
