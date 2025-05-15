import {
  type SupportedChainId,
  getEnvVarsWithBase,
} from '@oogabooga/config-manager'
import { getEnvOrThrow, getPublicClient } from '@oogabooga/core'
import { edenTreaty } from '@oogabooga/core/edenTreaty'
import { logger } from '@oogabooga/core/logger'
import { z } from '@oogabooga/core/zod'
import { createCoreDb } from '@oogabooga/database'
import { createPonderDb } from '@oogabooga/ponder'
import type { RouterAPI } from '@oogabooga/router-api/types'

export const {
  NODE_ENV,
  RPC_URL,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  DATABASE_URL,
  CORE_DATABASE_URL,
  CODEX_API_KEY,
  TOKENS_URL,
  ROUTER_URL,
  PONDER_SCHEMA_ID,
} = getEnvVarsWithBase({
  RPC_URL: z.string().url(),
  DATABASE_URL: z.string(),
  CORE_DATABASE_URL: z.string(),
  TOKENS_URL: z.string().url(),
  CODEX_API_KEY: z.string(),
  ROUTER_URL: z.string().url(),
  PONDER_SCHEMA_ID: z.string().url(),
})

export const isLocalRun = NODE_ENV === 'local'

export const CHAIN_ID = Number(
  getEnvOrThrow<string>('CHAIN_ID'),
) as SupportedChainId

logger.init(
  'update-daily-volume-info-cron',
  CHAIN_ID.toString(),
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
)

export const ponderDb = createPonderDb(DATABASE_URL, PONDER_SCHEMA_ID)
export const coreDb = createCoreDb(CORE_DATABASE_URL)
export const publicClient = getPublicClient(CHAIN_ID, RPC_URL)
export const routerAPIClient = edenTreaty<RouterAPI>(ROUTER_URL)
