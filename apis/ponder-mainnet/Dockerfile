# oven/bun images dont work, have to have node underneath to build
FROM node:22.17.1@sha256:9e6918e8e32a47a58ed5fb9bd235bbc1d18a8c272e37f15d502b9db9e36821ee AS build

RUN npm install -g bun@1.2.18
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
