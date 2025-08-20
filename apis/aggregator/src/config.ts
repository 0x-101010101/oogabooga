import {
  getCommonConfig,
  getEnvVarsWithBase,
  zPort,
} from '@oogabooga/config-manager'
import { logger } from '@oogabooga/core/logger'
import { z } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph/chain'
import type { Address } from 'viem'

import { ComparisonDatabase } from './services/comparison-db'
import type { AggregatorId } from './types'

export const AGGREGATOR_SUPPORTED_CHAIN_IDS = [
  ChainId.HYPER_EVM,
  ChainId.BERACHAIN,
] as const

export type AggregatorSupportedChainId =
  (typeof AGGREGATOR_SUPPORTED_CHAIN_IDS)[number]

export const isAggregatorSupportedChainId = (
  chainId: number,
): chainId is AggregatorSupportedChainId =>
  AGGREGATOR_SUPPORTED_CHAIN_IDS.includes(chainId as AggregatorSupportedChainId)

export const {
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  CHAIN_ID,
  NODE_ENV,
  PUBLIC_API_URL,
  HYPERBLOOM_API_KEY,
  GLUEX_API_KEY,
  GLUEX_PID,
  TOKEN_LIST_URL,
  GAS_API_URL,
  RPC_URL,
  LIFI_API_KEY,
  ENSO_API_KEY,
  EISEN_API_KEY,
  ALCHEMY_RPC_URL,
} = getEnvVarsWithBase({
  PORT: zPort(80),
  CHAIN_ID: z.coerce.number().refine((x) => isAggregatorSupportedChainId(x)),
  PUBLIC_API_URL: z.string().url(),
  HYPERBLOOM_API_KEY: z.string(),
  GLUEX_API_KEY: z.string(),
  GLUEX_PID: z.string(),
  TOKEN_LIST_URL: z.string().url(),
  GAS_API_URL: z.string().url(),
  RPC_URL: z.string().url(),
  LIFI_API_KEY: z.string(),
  ENSO_API_KEY: z.string(),
  EISEN_API_KEY: z.string(),
  ALCHEMY_RPC_URL: z.string().url(),
})

export const DEFAULT_TIMEOUT = 4_000 // 4 seconds

// Constants for referral codes
export const DEFAULT_REFERRAL_CODE = 3

// Constants for aggregator codes (matching Solidity Codes.sol)
// Do not change these values without updating the OBExecutor.sol contract
export const AGGREGATOR_CODES = {
  HYPERBLOOM: 1,
  KYBER: 2,
  LIQUID: 3,
  OPENOCEAN: 4,
  LIFI: 6,
  OOGABOOGA: 7,
  BEBOP: 8,
  GLUEX: 9,
  ENSO: 10,
  EISEN: 11,
  HYPERFLOW: 12,
} as const

export const AGGREGATOR_TYPE_MAP: Record<AggregatorId, number> = {
  hyperBloom: AGGREGATOR_CODES.HYPERBLOOM,
  kyberSwap: AGGREGATOR_CODES.KYBER,
  liquidSwap: AGGREGATOR_CODES.LIQUID,
  openOcean: AGGREGATOR_CODES.OPENOCEAN,
  lifi: AGGREGATOR_CODES.LIFI,
  oogaBooga: AGGREGATOR_CODES.OOGABOOGA,
  bebop: AGGREGATOR_CODES.BEBOP,
  gluex: AGGREGATOR_CODES.GLUEX,
  enso: AGGREGATOR_CODES.ENSO,
  eisen: AGGREGATOR_CODES.EISEN,
  hyperflow: AGGREGATOR_CODES.HYPERFLOW,
}

// Alias for the aggregator command code
// This is the code for the aggregator command in the OBExecutor.sol contract
// Do not change this value without updating the OBExecutor.sol contract
export const AGGREGATOR_COMMAND_CODE = 5

logger.init('aggregator', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

export const comparisonDb = new ComparisonDatabase()

export const IS_DEV = NODE_ENV === 'development'
export const IS_PROD = NODE_ENV === 'production'

export const FEE_COLLECTOR = getCommonConfig(CHAIN_ID, NODE_ENV).feeCollector

// Percentage, maximum 100
export const GAS_MARGIN = 40n
export const GAS_TXN_CAP = 2_000_000n

export const OOGA_DEPLOYER =
  '0xB009A55E7181fEe7f02BA80b85F0891945262351' satisfies Address
