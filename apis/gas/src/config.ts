import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { z } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph/chain'
import {
  EXTRACTOR_SUPPORTED_CHAIN_IDS,
  publicClientConfig,
} from '@oogabooga/graph/config'
import { createPublicClient, http, type PublicClient } from 'viem'
import { berachain } from 'viem/chains'
export const {
  NODE_ENV,
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  RPC_URL_MAINNET,
  RPC_URL_HYPER_EVM,
  RPC_URL_MONAD,
} = getEnvVarsWithBase({
  PORT: zPort(88),
  RPC_URL_MAINNET: z.url(),
  RPC_URL_HYPER_EVM: z.url(),
  RPC_URL_MONAD: z.url(),
})

export const DEFAULT_CHAIN_ID = berachain.id.toString()

export const GAS_API_SUPPORTED_CHAIN_IDS = EXTRACTOR_SUPPORTED_CHAIN_IDS

export type GasApiSupportedChainId =
  (typeof GAS_API_SUPPORTED_CHAIN_IDS)[number]

export const isGasApiSupportedChainId = (
  chainId: number,
): chainId is GasApiSupportedChainId =>
  GAS_API_SUPPORTED_CHAIN_IDS.includes(chainId as GasApiSupportedChainId)

type Config = {
  client: PublicClient
  cacheDuration: number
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
    cacheDuration: 6000,
  },
  [ChainId.HYPER_EVM]: {
    client: createPublicClient({
      transport: http(RPC_URL_HYPER_EVM),
      batch: {
        multicall: true,
      },
      chain: publicClientConfig[ChainId.HYPER_EVM].chain,
    }),
    cacheDuration: 3000,
  },
  [ChainId.BOTANIX]: {
    client: createPublicClient({
      transport: http(),
      batch: {
        multicall: true,
      },
      chain: publicClientConfig[ChainId.BOTANIX].chain,
    }),
    cacheDuration: 6000,
  },
  [ChainId.BERACHAIN_BEPOLIA]: {
    client: createPublicClient({
      transport: http(),
      batch: {
        multicall: true,
      },
      chain: publicClientConfig[ChainId.BERACHAIN_BEPOLIA].chain,
    }),
    cacheDuration: 6000,
  },
  [ChainId.MONAD]: {
    client: createPublicClient({
      transport: http(RPC_URL_MONAD),
      batch: {
        multicall: true,
      },
      chain: publicClientConfig[ChainId.MONAD].chain,
    }),
    cacheDuration: 6000,
  },
} satisfies Record<GasApiSupportedChainId, Config>
