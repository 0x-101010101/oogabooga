# private-beta-server

To install dependencies:

```bash
bun install
```

To run:

```bash
bun run index.ts
```

This project was created using `bun init` in bun v1.1.1. [Bun](https://bun.sh) is a fast all-in-one JavaScript runtime.

### Starting DB locally steps

1. Start Docker Daemon
2. Start Postgres Container Locally
    ```sh
    bun run db:dev
    ```
3. Carry out database migrations
    ```sh
    bun run db:migrate
    ```
Then begin using