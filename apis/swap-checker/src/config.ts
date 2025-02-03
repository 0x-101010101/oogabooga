import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { treaty } from '@oogabooga/core/edenTreaty'
import { z } from '@oogabooga/core/zod'
import type { RouterAPI } from '@oogabooga/router-api/types'
import { ChainId, HONEY_ADDRESS, WNATIVE_ADDRESS } from 'sushi'
import { publicClientConfig } from 'sushi/config'
import {
  http,
  type Address,
  type PublicClient,
  createPublicClient,
  parseEther,
} from 'viem'
import { berachainTestnetbArtio } from 'viem/chains'

const kUSD = '0xa04bdb9a37b9037a54ace80bf75f53622440ae9e'
const kETH = '0xd84cd6e1565aad9c012acde8d1c27384f4c3cc1f'

export const {
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  ROUTER_URL_BARTIO_DEV,
  ROUTER_URL_BARTIO_PROD,
  // ROUTER_URL_CARTIO_PROD,
  // ROUTER_URL_CARTIO_DEV,
  ROUTER_URL_MAINNET_PROD,
  ROUTER_URL_MAINNET_DEV,
  RPC_URL_MAINNET,
  RPC_URL_KEY_MAINNET,
} = getEnvVarsWithBase({
  PORT: zPort(95),
  ROUTER_URL_BARTIO_PROD: z.string().url(),
  ROUTER_URL_BARTIO_DEV: z.string().url(),
  // ROUTER_URL_CARTIO_PROD: z.string().url(),
  // ROUTER_URL_CARTIO_DEV: z.string().url(),
  ROUTER_URL_MAINNET_PROD: z.string().url(),
  ROUTER_URL_MAINNET_DEV: z.string().url(),
  RPC_URL_MAINNET: z.string().url(),
  RPC_URL_KEY_MAINNET: z.string(),
})

// PK: 0xb0f54e740815a75d643d609a6dfe4025ca23bce0da5fe5acaa0824c762774548
export const ACCOUNT = '0xE1c73b54DDe8dF5EB6472160F3648305Be0A2826'

export type Trades = {
  tokenIn: Address
  tokenOut: Address
  amount: bigint
}[]

export const supportedChainId = [
  ChainId.BERACHAIN_BARTIO,
  // ChainId.BERACHAIN_CARTIO,
  ChainId.BERACHAIN,
] as const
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
        tokenIn: WNATIVE_ADDRESS[ChainId.BERACHAIN_BARTIO],
        tokenOut: HONEY_ADDRESS[ChainId.BERACHAIN_BARTIO],
        amount: parseEther('1'),
      },
      {
        tokenIn: HONEY_ADDRESS[ChainId.BERACHAIN_BARTIO],
        tokenOut: WNATIVE_ADDRESS[ChainId.BERACHAIN_BARTIO],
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
  // [ChainId.BERACHAIN_CARTIO]: {
  //   trades: [
  //     {
  //       tokenIn: WNATIVE_ADDRESS[ChainId.BERACHAIN_CARTIO],
  //       tokenOut: HONEY_ADDRESS[ChainId.BERACHAIN_CARTIO],
  //       amount: parseEther('1'),
  //     },
  //     {
  //       tokenIn: HONEY_ADDRESS[ChainId.BERACHAIN_CARTIO],
  //       tokenOut: WNATIVE_ADDRESS[ChainId.BERACHAIN_CARTIO],
  //       amount: parseEther('10'),
  //     },
  //   ],
  //   client: createPublicClient({
  //     transport: http(),
  //     chain: berachainTestnetcArtio,
  //     batch: {
  //       multicall: true,
  //     },
  //   }),
  //   prodRouter: ROUTER_URL_CARTIO_PROD,
  //   devRouter: ROUTER_URL_CARTIO_DEV,
  // },
  [ChainId.BERACHAIN]: {
    trades: [
      {
        tokenIn: kUSD,
        tokenOut: kETH,
        amount: parseEther('1'),
      },
      // {
      //   tokenIn: kETH,
      //   tokenOut: kUSD,
      //   amount: parseEther('1'),
      // },
    ],
    client: createPublicClient({
      transport: http(RPC_URL_MAINNET, {
        fetchOptions: {
          headers: {
            Authorization: `Bearer ${RPC_URL_KEY_MAINNET}`,
          },
        },
      }),
      batch: {
        multicall: true,
      },
      chain: publicClientConfig[ChainId.BERACHAIN].chain,
    }),
    prodRouter: ROUTER_URL_MAINNET_PROD,
    devRouter: ROUTER_URL_MAINNET_DEV,
  },
} satisfies Record<SupportedChainId, Config>

export const getRouterAPIClient = (url: string) => treaty<RouterAPI>(url)

export type RouterAPIClient = ReturnType<typeof getRouterAPIClient>
