# indexer-server

To install dependencies:

```bash
bun install
```

To run:

```bash
bun run index.ts
```

This project was created using `bun init` in bun v1.1.1. [Bun](https://bun.sh) is a fast all-in-one JavaScript runtime.

## Managin goldsky instances

### Pipelines
A goldsky pipeline involves multiples steps that currently have to be done/tracked manually. In order to add the goldsky pipeline to a database a developer has to:
1. Create the database role and permission

```sql
CREATE ROLE goldsky_writer WITH LOGIN PASSWORD 'GOLDSKY_WRITER_PASSWORD';
GRANT CREATE ON DATABASE postgres TO goldsky_writer;
GRANT USAGE, CREATE ON SCHEMA public TO goldsky_writer;
```
2. Create the goldsky secret

```bash
goldsky secret create --name DATABASE_SECRET --value '{           
  "type": "jdbc",
  "protocol": "postgresql",
  "host": "db-host",
  "port": 5432,
  "databaseName": "oogabooga_analytics",
  "user": "goldsky_writer",
  "password": "GOLDSKY_WRITER_PASSWORD"
}'
```

Finding out what pipelines are deployed:
```bash
goldsky pipeline list
```
Finding out created secrets:
```bash
goldsky secret list
```
Creating a pipeline:
```bash
goldsky pipeline apply ./apis/indexer/pipelines/analytics-pipeline.yaml
```