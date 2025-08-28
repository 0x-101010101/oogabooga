import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { getDebugClient, TokenSlotTracer } from '@oogabooga/core'
import { treaty } from '@oogabooga/core/edenTreaty'
import { z } from '@oogabooga/core/zod'
import type { ExtractorAPI } from '@oogabooga/extractor-api/types'
import {
  ChainId,
  HONEY_ADDRESS,
  USDT0_ADDRESS,
  WNATIVE_ADDRESS,
} from '@oogabooga/graph'
import { publicClientConfig } from '@oogabooga/graph/config'
import type { PublicAPI } from '@oogabooga/public-api/types'
import type { RouterAPI } from '@oogabooga/router-api/types'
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
  ROUTER_URL_MAINNET_PROD,
  ROUTER_URL_MAINNET_DEV,
  EXTRACTOR_URL_MAINNET_PROD,
  EXTRACTOR_URL_MAINNET_DEV,
  RPC_URL_MAINNET,
  PUBLIC_API_KEY,
  PUBLIC_ROUTER_MAINNET_DEV,
  PUBLIC_ROUTER_MAINNET_PROD,
  RPC_URL_HYPE,
  EXTRACTOR_URL_HYPE_DEV,
  EXTRACTOR_URL_HYPE_PROD,
  PUBLIC_ROUTER_HYPE_DEV,
  PUBLIC_ROUTER_HYPE_PROD,
  ROUTER_URL_HYPE_PROD,
  ROUTER_URL_HYPE_DEV,
} = getEnvVarsWithBase({
  PORT: zPort(95),
  ROUTER_URL_MAINNET_PROD: z.string().url(),
  ROUTER_URL_MAINNET_DEV: z.string().url(),
  EXTRACTOR_URL_MAINNET_PROD: z.string().url(),
  EXTRACTOR_URL_MAINNET_DEV: z.string().url(),
  PUBLIC_ROUTER_MAINNET_DEV: z.string().url(),
  PUBLIC_ROUTER_MAINNET_PROD: z.string().url(),
  EXTRACTOR_URL_HYPE_PROD: z.string().url(),
  EXTRACTOR_URL_HYPE_DEV: z.string().url(),
  PUBLIC_ROUTER_HYPE_DEV: z.string().url(),
  PUBLIC_ROUTER_HYPE_PROD: z.string().url(),
  ROUTER_URL_HYPE_PROD: z.string().url(),
  ROUTER_URL_HYPE_DEV: z.string().url(),
  RPC_URL_MAINNET: z.string().url(),
  RPC_URL_HYPE: z.string().url(),
  PUBLIC_API_KEY: z.string(),
})

// previous PK: 0xb0f54e740815a75d643d609a6dfe4025ca23bce0da5fe5acaa0824c762774548:0xE1c73b54DDe8dF5EB6472160F3648305Be0A2826
export const ACCOUNT = '0x009aB009A009Ab009A009aB009a009ab009A009a'

export type Trades = {
  tokenIn: Address
  tokenOut: Address
  amount: bigint
}[]

export const supportedChainId = [ChainId.BERACHAIN, ChainId.HYPER_EVM] as const
export type SupportedChainId = (typeof supportedChainId)[number]

type Config = {
  trades: Trades
  client: PublicClient
  prodRouter: string
  devRouter: string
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
    prodRouter: ROUTER_URL_MAINNET_PROD,
    devRouter: ROUTER_URL_MAINNET_DEV,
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
    prodRouter: ROUTER_URL_HYPE_PROD,
    devRouter: ROUTER_URL_HYPE_DEV,
    prodExtractor: EXTRACTOR_URL_HYPE_PROD,
    devExtractor: EXTRACTOR_URL_HYPE_DEV,
    devPublicRouter: PUBLIC_ROUTER_HYPE_DEV,
    prodPublicRouter: PUBLIC_ROUTER_HYPE_PROD,
  },
} satisfies Record<SupportedChainId, Config>

export const getRouterAPIClient = (url: string) => treaty<RouterAPI>(url)

export const getPublicAPIClient = (url: string) => treaty<PublicAPI>(url)

export const getExtractorAPIClient = (url: string) => treaty<ExtractorAPI>(url)

export type RouterAPIClient = ReturnType<typeof getRouterAPIClient>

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
export const SUPPORTED_CHAIN_IDS = ['80094', '999'] as const
export const DEAFAULT_CHAIN_ID = SUPPORTED_CHAIN_IDS[0]

export const tokenSlotTracerHype = new TokenSlotTracer({
  chainId: ChainId.HYPER_EVM,
  debugClient: getDebugClient(ChainId.HYPER_EVM, RPC_URL_HYPE),
})

export const tokenSlotTracerBera = new TokenSlotTracer({
  chainId: ChainId.BERACHAIN,
  debugClient: getDebugClient(ChainId.BERACHAIN, RPC_URL_MAINNET),
})
