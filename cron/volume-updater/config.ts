import type { NodeEnv, SupportedChainId } from '@oogabooga/config-manager'
import { getEnvOrThrow, getPublicClient } from '@oogabooga/core'
import { edenTreaty } from '@oogabooga/core/edenTreaty'
import { logger } from '@oogabooga/core/logger'
import { createCoreDb } from '@oogabooga/database'
import { createPonderDb } from '@oogabooga/ponder'
import type { TokenListAPI } from '@oogabooga/token-list-api/types'

export const RPC_URL = getEnvOrThrow('RPC_URL')
export const NODE_ENV = getEnvOrThrow<NodeEnv>('NODE_ENV')
export const SENTRY_DSN = getEnvOrThrow('SENTRY_DSN')
export const SENTRY_ENVIRONMENT = getEnvOrThrow('SENTRY_ENVIRONMENT')
export const DATABASE_URL = getEnvOrThrow('DATABASE_URL')
export const CORE_DATABASE_URL = getEnvOrThrow('CORE_DATABASE_URL')
export const TOKENS_URL = getEnvOrThrow('TOKENS_URL')
export const CODEX_API_KEY = getEnvOrThrow('CODEX_API_KEY')

export const CHAIN_ID = Number(
  getEnvOrThrow<string>('CHAIN_ID'),
) as SupportedChainId

logger.init(
  'update-daily-volume-info-cron',
  CHAIN_ID.toString(),
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
)

export const ponderDb = createPonderDb(DATABASE_URL)
export const coreDb = createCoreDb(CORE_DATABASE_URL)
export const publicClient = getPublicClient(CHAIN_ID, RPC_URL)
export const tokenListAPIClient = edenTreaty<TokenListAPI>(TOKENS_URL)

export async function getTokenList() {
  const { data, error } = await tokenListAPIClient['token-list'].tokens.get({
    $query: { chainId: CHAIN_ID.toString() },
  })
  if (error) {
    logger.error('Error encountered while fetching token list', error)
    return null
  }
  return data
}
