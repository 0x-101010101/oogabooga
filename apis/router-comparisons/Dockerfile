FROM oven/bun:1.2.23@sha256:6ebf306367da43ad75c4d5119563e24de9b66372929ad4fa31546be053a16f74 as build

WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile --prefer-offline --ignore-scripts
    
ARG TURBO_TEAM
ENV TURBO_TEAM=$TURBO_TEAM
ARG TURBO_TOKEN
ENV TURBO_TOKEN=$TURBO_TOKEN
ENV DB_FILE_PATH=/data/router-comparisons.sqlite
RUN bun turbo build:bin --filter @oogabooga/router-comparisons-api
RUN mkdir -p /data && chmod 0777 /data
    
FROM gcr.io/distroless/base-debian11
WORKDIR /app
    
COPY --from=build /data /data
COPY --from=build /app/apis/router-comparisons/bin /app/bin
    
CMD ["/app/bin"]
    