# Ooga Booga Public API reverse proxy

## General information

This caddy server instance acts as a reverse proxy for the public-api.

## Local development

Every step presented in the following section is done at the root level of the repository

### Prerequisites
- Docker

### Building the caddy docker image

```sh
docker build -t public_api_caddy -f infra/public-api/Dockerfile .
```

### Creating a docker container

```sh
docker run --env-file infra/public-api/.env.caddy -p 8080:8080 public_api_caddy
```
