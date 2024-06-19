import { getEnv, getEnvOrThrow } from '@oogabooga/utils'
import { type ExtractorSupportedChainId, STABLES } from 'sushi/config'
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

export const ROUTER_ADDRESS: Address =
  '0x51F75d07e94d93eab6d9fEc6768A47153Fd062ff'

export const GASLESS_FORWARDER_ADDRESS: Address =
  '0x994A8e17040D74d1830e3E707850BcFf305c4A38'

export const DATABASE_URL = getEnvOrThrow('DATABASE_URL')

export const BUN_ENV = getEnv('BUN_ENV')

export const OTEL_EXPORTER_OTLP_ENDPOINT = getEnv('OTEL_EXPORTER_OTLP_ENDPOINT')

if (BUN_ENV !== 'development' && !OTEL_EXPORTER_OTLP_ENDPOINT) {
  throw new Error(`Missing environment variable OTEL_EXPORTER_OTLP_ENDPOINT`)
}
