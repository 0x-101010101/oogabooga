# oven/bun images dont work, have to have node underneath to build
FROM node:22.20.0@sha256:915acd9e9b885ead0c620e27e37c81b74c226e0e1c8177f37a60217b6eabb0d7 AS build

RUN npm install -g bun@1.2.19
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
ARG RAILWAY_DEPLOYMENT_ID
ENV RAILWAY_DEPLOYMENT_ID=$RAILWAY_DEPLOYMENT_ID
CMD bun turbo start --filter @oogabooga/ponder-mainnet-api -- --port $PORT --schema $RAILWAY_DEPLOYMENT_ID --views-schema ob-prod
