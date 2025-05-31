FROM oven/bun:1.2.15@sha256:8b5e8d3b6a734ae438c7c6f1bdc23e54eb9c35a0e2e3099ea2ca0ef781aca23b

COPY . .
RUN bun install --frozen-lockfile --prefer-offline --ignore-scripts

ARG TURBO_TEAM
ENV TURBO_TEAM=$TURBO_TEAM
ARG TURBO_TOKEN
ENV TURBO_TOKEN=$TURBO_TOKEN
ARG PORT
ENV PORT=$PORT
ARG NEXT_PUBLIC_ENV_VARIANT
ENV NEXT_PUBLIC_ENV_VARIANT=$NEXT_PUBLIC_ENV_VARIANT

RUN printenv > .env

RUN bun turbo build --filter @oogabooga/ooga-bucks-admin

CMD bun turbo start --filter @oogabooga/ooga-bucks-admin -- -p $PORT
