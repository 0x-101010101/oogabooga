import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { getDebugClient, TokenSlotTracer } from '@oogabooga/core'
import { treaty } from '@oogabooga/core/edenTreaty'
import { z } from '@oogabooga/core/zod'
import type { ExtractorAPI } from '@oogabooga/extractor-api/types'
import {
  ChainId,
  HONEY_ADDRESS,
  USDC_ADDRESS,
  USDT0_ADDRESS,
  WNATIVE_ADDRESS,
} from '@oogabooga/graph'
import { publicClientConfig } from '@oogabooga/graph/config'
import type { PublicAPI } from '@oogabooga/public-api/types'
import {
  type Address,
  createPublicClient,
  http,
  type PublicClient,
  parseEther,
  parseUnits,
} from 'viem'

export const {
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  PUBLIC_API_KEY,

  RPC_URL_MAINNET,
  EXTRACTOR_URL_MAINNET_PROD,
  EXTRACTOR_URL_MAINNET_DEV,
  PUBLIC_ROUTER_MAINNET_DEV,
  PUBLIC_ROUTER_MAINNET_PROD,

  RPC_URL_HYPE,
  EXTRACTOR_URL_HYPE_DEV,
  EXTRACTOR_URL_HYPE_PROD,
  PUBLIC_ROUTER_HYPE_DEV,
  PUBLIC_ROUTER_HYPE_PROD,

  RPC_URL_BOTANIX,
  EXTRACTOR_URL_BOTANIX_DEV,
  EXTRACTOR_URL_BOTANIX_PROD,
  PUBLIC_ROUTER_BOTANIX_DEV,
  PUBLIC_ROUTER_BOTANIX_PROD,

  RPC_URL_MONAD,
  EXTRACTOR_URL_MONAD_DEV,
  EXTRACTOR_URL_MONAD_PROD,
  PUBLIC_ROUTER_MONAD_DEV,
  PUBLIC_ROUTER_MONAD_PROD,
} = getEnvVarsWithBase({
  PORT: zPort(95),

  EXTRACTOR_URL_MAINNET_PROD: z.url(),
  EXTRACTOR_URL_MAINNET_DEV: z.url(),
  PUBLIC_ROUTER_MAINNET_DEV: z.url(),
  PUBLIC_ROUTER_MAINNET_PROD: z.url(),

  EXTRACTOR_URL_HYPE_PROD: z.url(),
  EXTRACTOR_URL_HYPE_DEV: z.url(),
  PUBLIC_ROUTER_HYPE_DEV: z.url(),
  PUBLIC_ROUTER_HYPE_PROD: z.url(),

  EXTRACTOR_URL_BOTANIX_PROD: z.url(),
  EXTRACTOR_URL_BOTANIX_DEV: z.url(),
  PUBLIC_ROUTER_BOTANIX_DEV: z.url(),
  PUBLIC_ROUTER_BOTANIX_PROD: z.url(),

  EXTRACTOR_URL_MONAD_PROD: z.url(),
  EXTRACTOR_URL_MONAD_DEV: z.url(),
  PUBLIC_ROUTER_MONAD_DEV: z.url(),
  PUBLIC_ROUTER_MONAD_PROD: z.url(),

  RPC_URL_MAINNET: z.url(),
  RPC_URL_HYPE: z.url(),
  RPC_URL_BOTANIX: z.url(),
  RPC_URL_MONAD: z.url(),
  PUBLIC_API_KEY: z.string(),
})

// FO NOT CHANGE THIS. ITS NEEDED FOR STHYPE OVERRIDES ON HYPER-EVM FOR VALANTIS POOL STAATE OVERIDES
export const ACCOUNT = '0x009aB009A009Ab009A009aB009a009ab009A009a'

// LiquidCore RPC override for HyperEVM
export const LIQUIDCORE_RPC_URL_HYPE = 'https://rpc.hyperliquid-testnet.xyz/evm'

export const LIQUIDCORE_CLIENT_HYPE = createPublicClient({
  transport: http(LIQUIDCORE_RPC_URL_HYPE),
  batch: {
    multicall: true,
  },
  chain: publicClientConfig[ChainId.HYPER_EVM].chain,
})

export type Trades = {
  tokenIn: Address
  tokenOut: Address
  amount: bigint
}[]

export const swapCheckerSupportedChainId = [
  ChainId.BERACHAIN,
  ChainId.HYPER_EVM,
  ChainId.BOTANIX,
  ChainId.MONAD,
] as const

export type SwapCheckerSupportedChainId =
  (typeof swapCheckerSupportedChainId)[number]

type Config = {
  trades: Trades
  client: PublicClient
  prodExtractor: string
  devExtractor: string
  devPublicRouter: string
  prodPublicRouter: string
}

export const CONFIG = {
  [ChainId.BERACHAIN]: {
    trades: [
      {
        tokenIn: WNATIVE_ADDRESS[ChainId.BERACHAIN],
        tokenOut: HONEY_ADDRESS[ChainId.BERACHAIN],
        amount: parseEther('1'),
      },
      {
        tokenIn: HONEY_ADDRESS[ChainId.BERACHAIN],
        tokenOut: WNATIVE_ADDRESS[ChainId.BERACHAIN],
        amount: parseEther('2'),
      },
    ],
    client: createPublicClient({
      transport: http(RPC_URL_MAINNET),
      batch: {
        multicall: true,
      },
      chain: publicClientConfig[ChainId.BERACHAIN].chain,
    }),
    prodExtractor: EXTRACTOR_URL_MAINNET_PROD,
    devExtractor: EXTRACTOR_URL_MAINNET_DEV,
    devPublicRouter: PUBLIC_ROUTER_MAINNET_DEV,
    prodPublicRouter: PUBLIC_ROUTER_MAINNET_PROD,
  },
  [ChainId.HYPER_EVM]: {
    trades: [
      {
        tokenIn: WNATIVE_ADDRESS[ChainId.HYPER_EVM],
        tokenOut: USDT0_ADDRESS[ChainId.HYPER_EVM],
        amount: parseEther('1'),
      },
      {
        tokenIn: USDT0_ADDRESS[ChainId.HYPER_EVM],
        tokenOut: WNATIVE_ADDRESS[ChainId.HYPER_EVM],
        amount: parseUnits('2', 6),
      },
    ],
    client: createPublicClient({
      transport: http(RPC_URL_HYPE),
      batch: {
        multicall: true,
      },
      chain: publicClientConfig[ChainId.HYPER_EVM].chain,
    }),
    prodExtractor: EXTRACTOR_URL_HYPE_PROD,
    devExtractor: EXTRACTOR_URL_HYPE_DEV,
    devPublicRouter: PUBLIC_ROUTER_HYPE_DEV,
    prodPublicRouter: PUBLIC_ROUTER_HYPE_PROD,
  },
  [ChainId.BOTANIX]: {
    trades: [
      {
        tokenIn: WNATIVE_ADDRESS[ChainId.BOTANIX],
        tokenOut: USDC_ADDRESS[ChainId.BOTANIX],
        amount: parseEther('1'),
      },
      {
        tokenIn: USDC_ADDRESS[ChainId.BOTANIX],
        tokenOut: WNATIVE_ADDRESS[ChainId.BOTANIX],
        amount: parseUnits('2', 6),
      },
    ],
    client: createPublicClient({
      transport: http(RPC_URL_BOTANIX),
      batch: {
        multicall: true,
      },
      chain: publicClientConfig[ChainId.BOTANIX].chain,
    }),
    prodExtractor: EXTRACTOR_URL_BOTANIX_PROD,
    devExtractor: EXTRACTOR_URL_BOTANIX_DEV,
    devPublicRouter: PUBLIC_ROUTER_BOTANIX_DEV,
    prodPublicRouter: PUBLIC_ROUTER_BOTANIX_PROD,
  },
  [ChainId.MONAD]: {
    trades: [
      {
        tokenIn: WNATIVE_ADDRESS[ChainId.MONAD],
        tokenOut: USDC_ADDRESS[ChainId.MONAD],
        amount: parseEther('1'),
      },
      {
        tokenIn: USDC_ADDRESS[ChainId.MONAD],
        tokenOut: WNATIVE_ADDRESS[ChainId.MONAD],
        amount: parseUnits('2', 6),
      },
    ],
    client: createPublicClient({
      transport: http(RPC_URL_MONAD),
      batch: {
        multicall: true,
      },
      chain: publicClientConfig[ChainId.MONAD].chain,
    }),
    prodExtractor: EXTRACTOR_URL_MONAD_PROD,
    devExtractor: EXTRACTOR_URL_MONAD_DEV,
    devPublicRouter: PUBLIC_ROUTER_MONAD_DEV,
    prodPublicRouter: PUBLIC_ROUTER_MONAD_PROD,
  },
} satisfies Record<SwapCheckerSupportedChainId, Config>

export const getPublicAPIClient = (url: string) => treaty<PublicAPI>(url)

export const getExtractorAPIClient = (url: string) => treaty<ExtractorAPI>(url)

export type PublicAPIClient = ReturnType<typeof getPublicAPIClient>

export type ExtractorAPIClient = ReturnType<typeof getExtractorAPIClient>

export const BALANCE_TRACKING_ADDRESSES_BERA = [
  // rewards manager
  '0xd128d2A6dc6E9384f5867fA8C3270C72e53359c1',
  // Ooga rewards updater
  '0xCFb576BE02ecCFecBcEFF13F2b7192B33e90B458',
  // RemoteFeeReceiverManager
  '0x99bcf7fFdF1b79758d829DAb82BCdBbcC1146f13',
] satisfies Address[]

export const BALANCE_TRACKING_ADDRESSES_HYPE = [
  // RemoteFeeConverterManager
  '0xD55807f354A89CAd4e3F8b58288C178AA60880bA',
  // RemoteFeeRelayerManager
  '0x3321A0035fdFeC9228b76d7CC848174870c0Bd69',
] satisfies Address[]

export const BALANCE_TRACKING_MAX_ADDRESSES = [
  // OBRouter
  '0xFd88aD4849BA0F729D6fF4bC27Ff948Ab1Ac3dE7',
  // OB fee vault
  '0x37b987E10215E55fcdf2Bc78f50F98AB2166C642',
] satisfies Address[]

export const BALANCE_MAXIMUM = parseEther('1')

export const BALANCE_TRACKING_THRESHOLD_BERA = parseEther('0.01')
export const BALANCE_TRACKING_THRESHOLD_HYPE = parseEther('0.05')

export function getTokenTracer(chainId: SwapCheckerSupportedChainId) {
  switch (chainId) {
    case ChainId.BOTANIX:
      return new TokenSlotTracer({
        chainId: ChainId.BOTANIX,
        debugClient: getDebugClient(ChainId.BOTANIX, RPC_URL_BOTANIX),
      })
    case ChainId.BERACHAIN:
      return new TokenSlotTracer({
        chainId: ChainId.BERACHAIN,
        debugClient: getDebugClient(ChainId.BERACHAIN, RPC_URL_MAINNET),
      })

    case ChainId.HYPER_EVM:
      return new TokenSlotTracer({
        chainId: ChainId.HYPER_EVM,
        debugClient: getDebugClient(ChainId.HYPER_EVM, RPC_URL_HYPE),
      })

    case ChainId.MONAD:
      return new TokenSlotTracer({
        chainId: ChainId.MONAD,
        debugClient: getDebugClient(ChainId.MONAD, RPC_URL_MONAD),
      })

    default:
      throw chainId satisfies never
  }
}

export function getLiquidCoreTokenTracer() {
  return new TokenSlotTracer({
    chainId: ChainId.HYPER_EVM,
    debugClient: getDebugClient(ChainId.HYPER_EVM, LIQUIDCORE_RPC_URL_HYPE),
  })
}
