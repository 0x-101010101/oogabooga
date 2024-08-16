import { getEnv, getEnvOrThrow } from '@oogabooga/utils'
import {
  type ExtractorSupportedChainId,
  OB_EXECUTOR_ADDRESS,
  OB_ROUTER_ADDRESS,
  STABLES,
} from 'sushi/config'
import type { Address } from 'viem'

export const CHAIN_ID: ExtractorSupportedChainId = Number(
  getEnvOrThrow('CHAIN_ID'),
) as ExtractorSupportedChainId

// If token is unknown - how much ms to wait it's pools from the extractor
export const POOL_FETCH_TIMEOUT = 3_000

// If extractor is not available - stop to provide routing after this time (ms)
export const MAX_TIME_WITHOUT_NETWORK_UPDATE = 120_000

// How often to update pools from extractor
export const POOL_UPDATE_INTERVAL = 6_000

// How often to update gas prices from public client
export const GAS_PRICE_UPDATE_INTERVAL = 6_000

// How often to update requested pairs from extractor
export const REQUESTED_PAIRS_UPDATE_INTERVAL = 120_000

/// What port to listen
export const PORT = getEnv<number>('PORT', 83)

export const EXTRACTOR_SERVER = getEnvOrThrow('EXTRACTOR_SERVER')
export const RPC_URL = getEnvOrThrow('RPC_URL')

export const SENTRY_DSN = getEnv('SENTRY_DSN') as string
export const SENTRY_ENVIRONMENT = getEnv('SENTRY_ENVIRONMENT') as string

if (!Array.isArray(STABLES[CHAIN_ID]) || !STABLES[CHAIN_ID].length) {
  throw new Error(`ChainId ${CHAIN_ID} has no stables configured`)
}

if (CHAIN_ID !== 80084) {
  throw new Error(`ChainId ${CHAIN_ID} has no OB_ROUTER_ADDRESS configured`)
}

export const ROUTER_ADDRESS: Address = OB_ROUTER_ADDRESS[CHAIN_ID]
export const EXECUTOR_ADDRESS: Address = OB_EXECUTOR_ADDRESS[CHAIN_ID]

// TODO: remove references to gasless forwarder
export const GASLESS_FORWARDER_ADDRESS: Address =
  '0x994A8e17040D74d1830e3E707850BcFf305c4A38'

export const BUN_ENV = getEnv('BUN_ENV')
