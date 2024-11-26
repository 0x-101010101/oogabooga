# oven/bun images dont work, have to have node underneath to build
FROM node:20.12.2 AS build

RUN npm install -g bun@1.1.36
WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile --prefer-offline --ignore-scripts

ARG TURBO_TEAM
ENV TURBO_TEAM=$TURBO_TEAM
ARG TURBO_TOKEN
ENV TURBO_TOKEN=$TURBO_TOKEN
ARG DATABASE_URL
ENV DATABASE_URL=$DATABASE_URL
ARG PONDER_RPC_URL_42161
ENV PONDER_RPC_URL_42161=$PONDER_RPC_URL_42161
ARG PORT
ENV PORT=$PORT
CMD bun turbo start --filter @oogabooga/ponder-api -- --port $PORT