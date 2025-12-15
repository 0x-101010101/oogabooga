import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { z } from '@oogabooga/core/zod'
import { createCoreDb } from '@oogabooga/database'
import { TokenService } from '@oogabooga/tokens'
import { berachain } from 'viem/chains'

export const {
  NODE_ENV,
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  CORE_DB_URL,
  OTEL_EXPORTER_OTLP_ENDPOINT,
} = getEnvVarsWithBase({
  CORE_DB_URL: z.url(),
  OTEL_EXPORTER_OTLP_ENDPOINT: z.url().optional(),
  PORT: zPort(82),
})

export const DEFAULT_CHAIN_ID = berachain.id

export const db = createCoreDb(CORE_DB_URL)

export const tokenService = new TokenService(db)
