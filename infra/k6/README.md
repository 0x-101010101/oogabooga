# infra-k6

Single scenario:

```bash
k6 run --env SCENARIO=<SCENARIO> infra/k6/index.js
```

All scenarios:

```bash
k6 run --env SCENARIO=all infra/k6/index.js
```