import {
  type ExtractorSupportedChainId,
  ROUTE_PROCESSOR_4_ADDRESS,
  STABLES,
} from 'sushi/config'
import type { Address } from 'viem'

export const CHAIN_ID: ExtractorSupportedChainId = 80085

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
export const PORT = process.env['PORT'] || 83

export const EXTRACTOR_SERVER = process.env['EXTRACTOR_SERVER']!
if (!EXTRACTOR_SERVER) {
  throw new Error('EXTRACTOR_SERVER is not set')
}

export const RPC_URL = process.env['RPC_URL']!
if (!RPC_URL) {
  throw new Error('RPC_URL is not set')
}

if (!Array.isArray(STABLES[CHAIN_ID]) || !STABLES[CHAIN_ID].length) {
  throw new Error(`ChainId ${CHAIN_ID} has no stables configured`)
}

export const ROUTER_ADDRESS: Address = ROUTE_PROCESSOR_4_ADDRESS[CHAIN_ID]

export const DATABASE_URL = process.env['DATABASE_URL']!
if (!DATABASE_URL) {
  throw new Error('DB_URL is not set')
}
