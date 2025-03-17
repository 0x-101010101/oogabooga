import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { z } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph'
import { publicClientConfig } from '@oogabooga/graph/config'
import { http, type PublicClient, createPublicClient } from 'viem'
import { berachain } from 'viem/chains'
export const {
  NODE_ENV,
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  RPC_URL_MAINNET,
  ROUTER_URL_MAINNET,
} = getEnvVarsWithBase({
  PORT: zPort(88),
  ROUTER_URL_MAINNET: z.string().url(),
  RPC_URL_MAINNET: z.string().url(),
})

export const DEFAULT_CHAIN_ID = berachain.id.toString()
export const CACHE_DURATION = 7000

export const GAS_API_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN] as const

export type GasApiSupportedChainId =
  (typeof GAS_API_SUPPORTED_CHAIN_IDS)[number]

export const isGasApiSupportedChainId = (
  chainId: number,
): chainId is GasApiSupportedChainId =>
  GAS_API_SUPPORTED_CHAIN_IDS.includes(chainId as GasApiSupportedChainId)

type Config = {
  client: PublicClient
}

export const clientMap = {
  [ChainId.BERACHAIN]: {
    client: createPublicClient({
      transport: http(RPC_URL_MAINNET),
      batch: {
        multicall: true,
      },
      chain: publicClientConfig[ChainId.BERACHAIN].chain,
    }),
  },
} satisfies Record<GasApiSupportedChainId, Config>
