FROM oven/bun:1.2.23@sha256:6ebf306367da43ad75c4d5119563e24de9b66372929ad4fa31546be053a16f74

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

RUN bun turbo build --filter @oogabooga/admin

CMD bun turbo start --filter @oogabooga/admin -- -p $PORT
