import {
  type SupportedChainId,
  getEnvVarsWithBase,
} from '@oogabooga/config-manager'
import { getEnvOrThrow, getPublicClient } from '@oogabooga/core'
import { edenTreaty } from '@oogabooga/core/edenTreaty'
import { logger } from '@oogabooga/core/logger'
import { z } from '@oogabooga/core/zod'
import { createCoreDb } from '@oogabooga/database'
import type { IndexerAPI } from '@oogabooga/indexer/types'
import type { RouterAPI } from '@oogabooga/router-api/types'

export const {
  NODE_ENV,
  RPC_URL,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  CORE_DATABASE_URL,
  CODEX_API_KEY,
  TOKENS_URL,
  ROUTER_URL,
  INDEXER_URL,
  PONDER_SCHEMA_ID,
} = getEnvVarsWithBase({
  RPC_URL: z.string().url(),
  CORE_DATABASE_URL: z.string(),
  TOKENS_URL: z.string().url(),
  CODEX_API_KEY: z.string(),
  ROUTER_URL: z.string().url(),
  INDEXER_URL: z.string().url(),
  PONDER_SCHEMA_ID: z.string(),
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

export const coreDb = createCoreDb(CORE_DATABASE_URL)
export const publicClient = getPublicClient(CHAIN_ID, RPC_URL)
export const routerAPIClient = edenTreaty<RouterAPI>(ROUTER_URL)
export const indexerAPIClient = edenTreaty<IndexerAPI>(INDEXER_URL)
