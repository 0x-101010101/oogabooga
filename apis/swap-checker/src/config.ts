import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { edenTreaty } from '@oogabooga/core/edenTreaty'
import { z } from '@oogabooga/core/zod'
import type { RouterAPI } from '@oogabooga/router-api/types'
import { http, type Address, createPublicClient, parseEther } from 'viem'
import { berachainTestnetbArtio } from 'viem/chains'

export const {
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  ROUTER_URL_DEV,
  ROUTER_URL_PROD,
} = getEnvVarsWithBase({
  PORT: zPort(95),
  ROUTER_URL_DEV: z.string().url(),
  ROUTER_URL_PROD: z.string().url(),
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

const WBERA: TradeToken = {
  symbol: 'WBERA',
  address: '0x7507c1dc16935B82698e4C63f2746A2fCf994dF8',
  decimals: 18,
}
const HONEY: TradeToken = {
  symbol: 'HONEY',
  address: '0x0E4aaF1351de4c0264C5c7056Ef3777b41BD8e03',
  decimals: 18,
}

export const TRADES = [
  {
    tokenIn: WBERA,
    tokenOut: HONEY,
    amount: parseEther('1'),
  },
  {
    tokenIn: HONEY,
    tokenOut: WBERA,
    amount: parseEther('10'),
  },
] satisfies Trades

export const routerAPIClient = (isProd: boolean) =>
  edenTreaty<RouterAPI>(isProd ? ROUTER_URL_PROD : ROUTER_URL_DEV)

export const client = createPublicClient({
  transport: http(),
  chain: berachainTestnetbArtio,
  batch: {
    multicall: true,
  },
})
