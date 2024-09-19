# oven/bun images dont work, have to have node underneath to build
FROM node:20.12.2 AS build

RUN npm install -g bun@1.1.27
WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile --prefer-offline

ARG TURBO_TEAM
ENV TURBO_TEAM=$TURBO_TEAM
ARG TURBO_TOKEN
ENV TURBO_TOKEN=$TURBO_TOKEN
RUN bun turbo build:bin --filter @oogabooga/gasless-tx-relayer

FROM gcr.io/distroless/base-debian11
WORKDIR /app
COPY --from=build /app/apis/gasless-tx-relayer/bin /app/bin

CMD [ "/app/bin" ]