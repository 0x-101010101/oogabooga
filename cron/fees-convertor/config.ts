import type { NodeEnv, SupportedChainId } from '@oogabooga/config-manager'
import { getEnv, getEnvOrThrow } from '@oogabooga/core'
import { ChainId } from '@oogabooga/graph'
import type { Hex } from 'viem'

export const ROUTER_API_URL = getEnvOrThrow('ROUTER_API_URL')
export const TOKEN_LIST_API_URL = getEnvOrThrow('TOKEN_LIST_API_URL')
export const PRIVATE_KEY = getEnvOrThrow<Hex>('PRIVATE_KEY')
export const RPC_URL = getEnvOrThrow('RPC_URL')
export const NODE_ENV = getEnvOrThrow<NodeEnv>('NODE_ENV')
export const SENTRY_DSN = getEnvOrThrow('SENTRY_DSN')
export const SENTRY_ENVIRONMENT = getEnvOrThrow('SENTRY_ENVIRONMENT')
export const PONDER_DATABASE_URL = getEnvOrThrow('PONDER_DATABASE_URL')
export const DATABASE_URL = getEnvOrThrow('DATABASE_URL')
export const DRY_RUN = getEnv<string>('DRY_RUN', 'false') === 'true'
export const ONLY_STABLE = getEnv<string>('ONLY_STABLE', 'false') === 'true'
export const CHAIN_ID = Number(
  getEnvOrThrow<string>('CHAIN_ID'),
) as SupportedChainId
export const MINIMUM_VALUE_FOR_TOKEN_EXCHANGE = 0.5
export const MAXIMUM_VALUE_FOR_TOKEN_EXCHANGE = 500
export const PRICE_IMPACT_THRESHOLD = -0.01
export const OOGA_PERCENTAGE_SPLIT = 70n
export const STABLE_PERCENTAGE_SPLIT = 100n - OOGA_PERCENTAGE_SPLIT
export const MAX_SLIPPAGE = 0.01
if (NODE_ENV !== 'production') {
  throw new Error('Fee conversion can only run for production')
}
if (CHAIN_ID === ChainId.BERACHAIN && !ONLY_STABLE) {
  throw new Error('Only stable fee conversion is allowed only for mainnet')
}
