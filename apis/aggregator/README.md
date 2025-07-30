# Aggregator API

...

## Copy aggregator 1 cache from remote to local

```bash 
# Building docker locally, from root
docker build -t aggregator -f apis/aggregator/Dockerfile .
```

```bash
# Running image locally
docker run --env-file ./apis/aggregator/.env extractor
```

