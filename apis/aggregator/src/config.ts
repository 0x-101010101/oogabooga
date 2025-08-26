import {
  BebopConnector,
  EisenConnector,
  EnsoConnector,
  GlueXConnector,
  HyperbloomConnector,
  HyperflowConnector,
  KyberSwapConnector,
  LiFiConnector,
  LiquidSwapConnector,
  OBRouterConnector,
  OpenOceanConnector,
  QuoteFetcher,
  QuoteProcessor,
  QuoteSimulator,
  TokenDecimalsCache,
  TokenPriceCache,
} from '@oogabooga/aggregator'
import type {
  AggregatorConnector,
  ChainAggregators,
} from '@oogabooga/aggregator/types'
import {
  getCommonConfig,
  getEnvVarsWithBase,
  zPort,
} from '@oogabooga/config-manager'
import { getPublicClient } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { z } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph/chain'
import { OB_EXECUTOR_ADDRESS, OB_ROUTER_ADDRESS } from '@oogabooga/graph/config'
import type { Address } from 'viem'
import { ComparisonDatabase } from './services/comparison-db'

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

logger.init('aggregator', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

export const comparisonDb = new ComparisonDatabase()

export const IS_DEV = NODE_ENV === 'development'
export const IS_PROD = NODE_ENV === 'production'

export const FEE_COLLECTOR = getCommonConfig(CHAIN_ID, NODE_ENV).feeCollector

export const OOGA_DEPLOYER =
  '0xB009A55E7181fEe7f02BA80b85F0891945262351' satisfies Address

export function getConnector(
  chainId: AggregatorSupportedChainId,
  name: ChainAggregators<AggregatorSupportedChainId>,
): AggregatorConnector | undefined {
  return CONNECTORS[chainId]?.[name]
}

const publicClient = getPublicClient(CHAIN_ID, RPC_URL)
const tokenPriceCache = new TokenPriceCache({
  chainId: CHAIN_ID,
  publicApiUrl: PUBLIC_API_URL,
})

const tokenDecimalsCache = new TokenDecimalsCache({
  chainId: CHAIN_ID,
  tokenListUrl: TOKEN_LIST_URL,
  publicClient,
})

export const quoteSimulator = new QuoteSimulator({
  chainId: CHAIN_ID,
  rpcUrl: RPC_URL,
  alchemyRpcUrl: ALCHEMY_RPC_URL,
  isDev: IS_DEV,
})

export const quoteProcessor = new QuoteProcessor({
  tokenPriceCache,
  tokenDecimalsCache,
  quoteSimulator,
  executor: OB_EXECUTOR_ADDRESS[CHAIN_ID],
  router: OB_ROUTER_ADDRESS[CHAIN_ID],
})

export const quoteFetcher = new QuoteFetcher({
  chainId: CHAIN_ID,
  oogaDeployer: OOGA_DEPLOYER,
  obExecutorAddress: OB_EXECUTOR_ADDRESS[CHAIN_ID],
})

tokenDecimalsCache.preloadTokens().catch((error) => {
  logger.error('Failed to preload token decimals', error)
})

tokenPriceCache.preloadTokens().catch((error) => {
  logger.error('Failed to preload prices', error)
})

export const CONNECTORS: Record<
  AggregatorSupportedChainId,
  Partial<
    Record<ChainAggregators<AggregatorSupportedChainId>, AggregatorConnector>
  >
> = {
  [ChainId.BERACHAIN]: {
    oogaBooga: new OBRouterConnector(ChainId.BERACHAIN, PUBLIC_API_URL),
  },
  [ChainId.HYPER_EVM]: {
    oogaBooga: new OBRouterConnector(ChainId.HYPER_EVM, PUBLIC_API_URL),
    hyperBloom: new HyperbloomConnector(HYPERBLOOM_API_KEY),
    liquidSwap: new LiquidSwapConnector(
      ChainId.HYPER_EVM,
      tokenDecimalsCache,
      FEE_COLLECTOR,
    ),
    openOcean: new OpenOceanConnector(
      ChainId.HYPER_EVM,
      GAS_API_URL,
      tokenDecimalsCache,
    ),
    kyberSwap: new KyberSwapConnector(ChainId.HYPER_EVM),
    gluex: new GlueXConnector(GLUEX_API_KEY, GLUEX_PID, ChainId.HYPER_EVM),
    lifi: new LiFiConnector(ChainId.HYPER_EVM, LIFI_API_KEY),
    bebop: new BebopConnector(ChainId.HYPER_EVM),
    enso: new EnsoConnector(ChainId.HYPER_EVM, ENSO_API_KEY),
    eisen: new EisenConnector(ChainId.HYPER_EVM, EISEN_API_KEY),
    hyperflow: new HyperflowConnector(),
  },
}
