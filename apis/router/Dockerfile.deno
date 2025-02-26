FROM oven/bun:1.2.3@sha256:1ab5cdebde9995e8221290c13c89a473840b53131170951c63c2359b980208d0

COPY . .
RUN bun install -g deno
RUN bun install --frozen-lockfile --prefer-offline --ignore-scripts

RUN bun turbo build --filter @oogabooga/router-api

CMD deno serve --no-check --unstable-sloppy-imports --allow-all --port $PORT --host "[::]" apis/router/src/index.ts
