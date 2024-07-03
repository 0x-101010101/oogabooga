import { getEnv, getEnvOrThrow } from '@oogabooga/utils'
import { ChainId } from 'sushi/chain'
import { type ExtractorSupportedChainId, STABLES } from 'sushi/config'

// If token is unknown - how much ms to wait it's pools from the extractor
export const POOL_FETCH_TIMEOUT = 3_000

// If extractor is not available - stop to provide routing after this time (ms)
export const MAX_TIME_WITHOUT_NETWORK_UPDATE = 120_000

// How often to update pools from extractor
export const POOL_UPDATE_INTERVAL = (_chainId: ChainId) => 6_000

// How often to update gas prices from public client
export const GAS_PRICE_UPDATE_INTERVAL = 6_000

// How often to update requested pairs from extractor
export const REQUESTED_PAIRS_UPDATE_INTERVAL = (_chainId: ChainId) => 120_000

// What port to listen
export const PORT = getEnv('PORT', '80')

export const CHAIN_ID = Number.parseInt(
  getEnvOrThrow('CHAIN_ID'),
) as ExtractorSupportedChainId

export const RPC_URL = getEnvOrThrow('RPC_URL')

export const EXTRACTOR_SERVER = getEnvOrThrow(
  'EXTRACTOR_SERVER',
  `http://extractor-${CHAIN_ID}-service`,
)

export const RELAYER_SERVER = getEnvOrThrow(
  'RELAYER_SERVER',
  `http://relayer-${CHAIN_ID}-service`,
)

export const SENTRY_DSN = getEnvOrThrow<string>('SENTRY_DSN')
export const SENTRY_ENVIRONMENT = getEnvOrThrow<string>('SENTRY_ENVIRONMENT')

if (!Array.isArray(STABLES[CHAIN_ID]) || !STABLES[CHAIN_ID].length) {
  throw new Error(`ChainId ${CHAIN_ID} has no stables configured`)
}

export const ROUTER_CONFIG: Record<number, Record<string, any>> = {
  [ChainId.BSC]: {
    experimantalPriceIncrementalMode: true, // Only prices of changed pools are recalculated
    checkPricesIncrementalModeCorrectness: true, // if experimantalPriceIncrementalMode then make correctness check (resourcefull)
  },
}
