FROM oven/bun:1.2.22@sha256:66ba69deede44e3af5dc542def218fdb3bcad2205900ea761dc5623bf973d2df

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
