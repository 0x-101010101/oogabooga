import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { edenTreaty } from '@oogabooga/core/edenTreaty'
import { z } from '@oogabooga/core/zod'
import type { RouterAPI } from '@oogabooga/router-api/types'
import { ChainId } from 'sushi'
import {
  http,
  type Address,
  type PublicClient,
  createPublicClient,
  parseEther,
} from 'viem'
import { berachainTestnetbArtio } from 'viem/chains'

export const {
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  ROUTER_URL_BARTIO_DEV,
  ROUTER_URL_BARTIO_PROD,
} = getEnvVarsWithBase({
  PORT: zPort(95),
  ROUTER_URL_BARTIO_PROD: z.string().url(),
  ROUTER_URL_BARTIO_DEV: z.string().url(),
})

// PK: 0xb0f54e740815a75d643d609a6dfe4025ca23bce0da5fe5acaa0824c762774548
export const ACCOUNT = '0xE1c73b54DDe8dF5EB6472160F3648305Be0A2826'

export type TradeToken = {
  symbol: string
  address: Address
  decimals: number
}

export type Trades = {
  tokenIn: TradeToken
  tokenOut: TradeToken
  amount: bigint
}[]

const TOKENS = {
  [ChainId.BERACHAIN_BARTIO]: {
    WBERA: {
      symbol: 'WBERA',
      address: '0x7507c1dc16935B82698e4C63f2746A2fCf994dF8',
      decimals: 18,
    },
    HONEY: {
      symbol: 'HONEY',
      address: '0x0E4aaF1351de4c0264C5c7056Ef3777b41BD8e03',
      decimals: 18,
    },
  },
} as const satisfies Record<
  SupportedChainId,
  Record<'WBERA' | 'HONEY', TradeToken>
>

export const supportedChainId = [ChainId.BERACHAIN_BARTIO] as const
type SupportedChainId = (typeof supportedChainId)[number]

type Config = {
  trades: Trades
  client: PublicClient
  prodRouter: string
  devRouter: string
}

export const CONFIG = {
  [ChainId.BERACHAIN_BARTIO]: {
    trades: [
      {
        tokenIn: TOKENS['80084'].WBERA,
        tokenOut: TOKENS['80084'].HONEY,
        amount: parseEther('1'),
      },
      {
        tokenIn: TOKENS['80084'].HONEY,
        tokenOut: TOKENS['80084'].WBERA,
        amount: parseEther('10'),
      },
    ],
    client: createPublicClient({
      transport: http(),
      chain: berachainTestnetbArtio,
      batch: {
        multicall: true,
      },
    }),
    prodRouter: ROUTER_URL_BARTIO_PROD,
    devRouter: ROUTER_URL_BARTIO_DEV,
  },
  // [ChainId.BERACHAIN_CARTIO]: {},
} satisfies Record<SupportedChainId, Config>

export const getRouterAPIClient = (url: string) => edenTreaty<RouterAPI>(url)

export type RouterAPIClient = ReturnType<typeof getRouterAPIClient>
