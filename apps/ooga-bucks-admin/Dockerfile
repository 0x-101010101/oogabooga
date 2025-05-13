FROM oven/bun:1.2.13@sha256:a02c6162266611419fd84c8f96dbdbf3029532e2491314dee5172a27223e5428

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
