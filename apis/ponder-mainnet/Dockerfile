# oven/bun images dont work, have to have node underneath to build
FROM node:22.15.0@sha256:012715bdfd7227cc531be9c1190daf48eaff8d33431e9a46762adbde8ce9764b AS build

RUN npm install -g bun@1.2.13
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
ARG PONDER_VIEW
ENV PONDER_VIEW=$PONDER_VIEW
CMD bun turbo start --filter @oogabooga/ponder-mainnet-api -- --port $PORT --schema $PONDER_SCHEMA --views-schema $PONDER_VIEW
