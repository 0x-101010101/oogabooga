# oven/bun images dont work, have to have node underneath to build
FROM node:22.14.0@sha256:f6b9c31ace05502dd98ef777aaa20464362435dcc5e312b0e213121dcf7d8b95 AS build

RUN npm install -g bun@1.2.10
WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile --prefer-offline --ignore-scripts

ARG TURBO_TEAM
ENV TURBO_TEAM=$TURBO_TEAM
ARG TURBO_TOKEN
ENV TURBO_TOKEN=$TURBO_TOKEN
ARG DATABASE_URL
ENV DATABASE_URL=$DATABASE_URL
ARG PORT
ENV PORT=$PORT
ARG PONDER_SCHEMA
ENV PONDER_SCHEMA=$PONDER_SCHEMA
CMD bun turbo start --filter @oogabooga/ponder-mainnet-api -- --port $PORT --schema $PONDER_SCHEMA
