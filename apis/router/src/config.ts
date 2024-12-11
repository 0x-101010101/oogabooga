import { getEnv, getEnvOrThrow } from '@oogabooga/core'
import type { ChainId } from 'sushi/chain'
import { STABLES, isOBRouterSupportedChainId } from 'sushi/config'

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

export const CHAIN_ID = (() => {
  const chainId = Number(getEnvOrThrow('CHAIN_ID'))
  if (!isOBRouterSupportedChainId(chainId)) {
    throw new Error('CHAIN_ID is invalid')
  }

  return chainId
})()

export const RPC_URL = getEnvOrThrow('RPC_URL')

export const EXTRACTOR_SERVER = getEnvOrThrow(
  'EXTRACTOR_SERVER',
  `http://extractor-${CHAIN_ID}-service`,
)

export const SENTRY_DSN = getEnvOrThrow<string>('SENTRY_DSN')
export const SENTRY_ENVIRONMENT = getEnvOrThrow<string>('SENTRY_ENVIRONMENT')

if (!Array.isArray(STABLES[CHAIN_ID]) || !STABLES[CHAIN_ID].length) {
  throw new Error(`ChainId ${CHAIN_ID} has no stables configured`)
}

export const ROUTER_CONFIG: Record<number, Record<string, any>> = {
  // [ChainId.BSC]: {
  //   experimantalPriceIncrementalMode: true, // Only prices of changed pools are recalculated
  //   checkPricesIncrementalModeCorrectness: true, // if experimantalPriceIncrementalMode then make correctness check (resourcefull)
  // },
}
