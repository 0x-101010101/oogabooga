import { getEnv, getEnvOrThrow } from '@oogabooga/core'
import {
  type ExtractorSupportedChainId,
  OB_EXECUTOR_ADDRESS,
  OB_ROUTER_ADDRESS,
  STABLES,
  isOBRouterSupportedChainId,
} from 'sushi/config'
import type { Address } from 'viem'

export const CHAIN_ID: ExtractorSupportedChainId = Number(
  getEnvOrThrow('CHAIN_ID'),
) as ExtractorSupportedChainId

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

if (!isOBRouterSupportedChainId(CHAIN_ID)) {
  throw new Error(`ChainId ${CHAIN_ID} has no OB_ROUTER_ADDRESS configured`)
}

export const ROUTER_ADDRESS: Address = OB_ROUTER_ADDRESS[CHAIN_ID]
export const EXECUTOR_ADDRESS: Address = OB_EXECUTOR_ADDRESS[CHAIN_ID]

export const IS_PROD = getEnvOrThrow('NODE_ENV') === 'production'

export const BARTIO_PROD_DOMAIN = 'https://bartio.api.oogabooga.io'
export const CARTIO_PROD_DOMAIN = 'https://bootnet.api.oogabooga.io'
