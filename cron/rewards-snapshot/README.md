# ooga-rewards-snapshot

This cron job is designed to save snapshot data at least once daily to provide the indexer service with the necessary data for calculating the estimated APY.

To install dependencies:

```bash
bun install
```

To run:

```bash
bun run index.ts
```

This project was created using `bun init` in bun v1.1.24. [Bun](https://bun.sh) is a fast all-in-one JavaScript runtime.
