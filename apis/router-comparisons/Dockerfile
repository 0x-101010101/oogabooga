FROM oven/bun:1.2.22@sha256:66ba69deede44e3af5dc542def218fdb3bcad2205900ea761dc5623bf973d2df as build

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
    