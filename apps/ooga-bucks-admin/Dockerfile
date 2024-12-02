FROM oven/bun:1.1.36

COPY . .
RUN bun install --frozen-lockfile --prefer-offline --ignore-scripts

RUN bun turbo build --filter @oogabooga/ooga-bucks-admin

ARG TURBO_TEAM
ENV TURBO_TEAM=$TURBO_TEAM
ARG TURBO_TOKEN
ENV TURBO_TOKEN=$TURBO_TOKEN
ARG PORT
ENV PORT=$PORT
CMD bun turbo start --filter @oogabooga/ooga-bucks-admin -- -p $PORT