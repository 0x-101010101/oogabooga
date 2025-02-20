import type { NodeEnv, SupportedChainId } from '@oogabooga/config-manager'
import { getEnvOrThrow } from '@oogabooga/core'
import { ChainId } from '@oogabooga/graph'

export const RPC_URL = getEnvOrThrow('RPC_URL')
export const NODE_ENV = getEnvOrThrow<NodeEnv>('NODE_ENV')
export const SENTRY_DSN = getEnvOrThrow('SENTRY_DSN')
export const SENTRY_ENVIRONMENT = getEnvOrThrow('SENTRY_ENVIRONMENT')
export const DATABASE_URL = getEnvOrThrow('DATABASE_URL')
export const CHAIN_ID = Number(
  getEnvOrThrow<string>('CHAIN_ID'),
) as SupportedChainId

export const FIRST_CYCLE_TIMESTAMP = 1724079328

if (CHAIN_ID !== ChainId.BERACHAIN_BARTIO) {
  throw new Error(`Unsupported chain ${CHAIN_ID}`)
}
