FROM oven/bun:1.2.16@sha256:ffd754d1d771513d7b21fb013b60bfc1e22e862d310e9727726d25d1827b6a06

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
