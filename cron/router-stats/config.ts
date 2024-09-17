import { getBaseConfig } from '@oogabooga/config-manager'
import type { NodeEnv, SupportedChainId } from '@oogabooga/config-manager/types'
import { getEnvOrThrow } from '@oogabooga/utils'
import { ChainId } from 'sushi'

export const NODE_ENV = getEnvOrThrow<NodeEnv>('NODE_ENV')
export const SENTRY_DSN = getEnvOrThrow('SENTRY_DSN')
export const SENTRY_ENVIRONMENT = getEnvOrThrow('SENTRY_ENVIRONMENT')
export const TOKENS_URL = getEnvOrThrow('TOKENS_URL')
export const ROUTER_URL = getEnvOrThrow('ROUTER_URL')
export const DATABASE_URL = getEnvOrThrow('DATABASE_URL')
export const CHAIN_ID = Number(
  getEnvOrThrow<string>('CHAIN_ID'),
) as SupportedChainId

if (CHAIN_ID !== ChainId.BERACHAIN_BARTIO) {
  throw new Error(`Unsupported chain ${CHAIN_ID}`)
}

export const config = getBaseConfig(CHAIN_ID, NODE_ENV)

export const MAX_INSERT = 30000
