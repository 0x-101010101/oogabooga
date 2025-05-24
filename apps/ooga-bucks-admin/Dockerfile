FROM oven/bun:1.2.14@sha256:5a4b539bfd3d93bb61e7c18321e0d8726eee930ef8076ffd06930ac7baa24c15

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
