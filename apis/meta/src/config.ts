import {
  getCommonConfig,
  getEnvVarsWithBase,
  isCommonConfigSupportedChainId,
  zPort,
} from '@oogabooga/config-manager'
import { getPublicClient } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { z } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph/chain'
import { OB_EXECUTOR_ADDRESS, OB_ROUTER_ADDRESS } from '@oogabooga/graph/config'
import {
  BebopConnector,
  EisenConnector,
  EnsoConnector,
  FibrousConnector,
  GasWatcher,
  GlueXConnector,
  HyperbloomConnector,
  HyperflowConnector,
  KyberSwapConnector,
  LiFiConnector,
  // LiquidSwapConnector,
  NordsternConnector,
  OBRouterConnector,
  OpenOceanConnector,
  QuoteFetcher,
  QuoteProcessor,
  QuoteSimulator,
  ResponseCache,
  TokenDecimalsCache,
  TokenPriceWatcher,
} from '@oogabooga/meta'
import type {
  AggregatorConnector,
  ChainAggregators,
} from '@oogabooga/meta/types'
import { redis } from 'bun'
import type { Address } from 'viem'
import { ComparisonDatabase } from './services/comparison-db'

export const zAggregatorSupportedChainIds = z
  .enum(ChainId)
  .extract(['HYPER_EVM', 'BERACHAIN', 'MONAD'])

export type AggregatorSupportedChainId = z.infer<
  typeof zAggregatorSupportedChainIds
>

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
  FIBROUS_API_KEY,
  ALCHEMY_RPC_URL,
  REDIS_URL,
} = getEnvVarsWithBase({
  PORT: zPort(80),
  CHAIN_ID: z.coerce.number().pipe(zAggregatorSupportedChainIds),
  PUBLIC_API_URL: z.url(),
  HYPERBLOOM_API_KEY: z.string(),
  GLUEX_API_KEY: z.string(),
  GLUEX_PID: z.string(),
  TOKEN_LIST_URL: z.url(),
  GAS_API_URL: z.url(),
  RPC_URL: z.url(),
  LIFI_API_KEY: z.string(),
  ENSO_API_KEY: z.string(),
  EISEN_API_KEY: z.string(),
  FIBROUS_API_KEY: z.string(),
  ALCHEMY_RPC_URL: z.url(),
  REDIS_URL: z.url(),
})

export const DEFAULT_TIMEOUT = 4_000 // 4 seconds

// Constants for referral codes
export const DEFAULT_REFERRAL_CODE = 3

// Chains that don't support simulation
export const SIMULATION_BLACKLIST: readonly AggregatorSupportedChainId[] = [
  ChainId.MONAD,
] as const

logger.init('aggregator', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

export const comparisonDb = new ComparisonDatabase()

export const IS_DEV = NODE_ENV === 'development'
export const IS_PROD = NODE_ENV === 'production'

export const FEE_COLLECTOR = isCommonConfigSupportedChainId(CHAIN_ID)
  ? getCommonConfig(CHAIN_ID, NODE_ENV).feeCollector
  : undefined

export const OOGA_DEPLOYER =
  '0xB009A55E7181fEe7f02BA80b85F0891945262351' satisfies Address

export function getConnector(
  chainId: AggregatorSupportedChainId,
  name: ChainAggregators<AggregatorSupportedChainId>,
): AggregatorConnector | undefined {
  return CONNECTORS[chainId]?.[name]
}

const publicClient = getPublicClient(CHAIN_ID, RPC_URL)
const tokenPriceWatcher = new TokenPriceWatcher({
  chainId: CHAIN_ID,
  publicApiUrl: PUBLIC_API_URL,
})

const tokenDecimalsCache = new TokenDecimalsCache({
  chainId: CHAIN_ID,
  tokenListUrl: TOKEN_LIST_URL,
  publicClient,
})

const gasWatcher = new GasWatcher({
  chainId: CHAIN_ID,
  gasApiUrl: GAS_API_URL,
})

export const responseCache = new ResponseCache({
  chainId: CHAIN_ID,
  redis,
})

export const quoteSimulator = new QuoteSimulator({
  chainId: CHAIN_ID,
  rpcUrl: RPC_URL,
  alchemyRpcUrl: ALCHEMY_RPC_URL,
  isDev: IS_DEV,
})

export const quoteProcessor = new QuoteProcessor({
  tokenPriceWatcher,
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

tokenPriceWatcher.refreshTokenPrices().catch((error) => {
  logger.error('Failed to refresh token prices', error)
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
  [ChainId.MONAD]: {
    oogaBooga: new OBRouterConnector(ChainId.MONAD, PUBLIC_API_URL),
  },
  [ChainId.HYPER_EVM]: {
    oogaBooga: new OBRouterConnector(ChainId.HYPER_EVM, PUBLIC_API_URL),
    hyperBloom: new HyperbloomConnector(HYPERBLOOM_API_KEY),
    // liquidSwap: new LiquidSwapConnector(
    //   ChainId.HYPER_EVM,
    //   tokenDecimalsCache,
    //   // HYPER_EVM is always supported by getCommonConfig, so FEE_COLLECTOR is always defined here
    //   FEE_COLLECTOR!,
    // ),
    openOcean: new OpenOceanConnector(
      ChainId.HYPER_EVM,
      tokenDecimalsCache,
      gasWatcher,
    ),
    kyberSwap: new KyberSwapConnector(ChainId.HYPER_EVM),
    gluex: new GlueXConnector(GLUEX_API_KEY, GLUEX_PID, ChainId.HYPER_EVM),
    lifi: new LiFiConnector(ChainId.HYPER_EVM, LIFI_API_KEY),
    bebop: new BebopConnector(ChainId.HYPER_EVM),
    enso: new EnsoConnector(ChainId.HYPER_EVM, ENSO_API_KEY),
    eisen: new EisenConnector(ChainId.HYPER_EVM, EISEN_API_KEY),
    hyperflow: new HyperflowConnector(),
    fibrous: new FibrousConnector(ChainId.HYPER_EVM, FIBROUS_API_KEY),
    nordstern: new NordsternConnector(ChainId.HYPER_EVM),
  },
}
