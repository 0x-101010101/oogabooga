import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { getPublicClient } from '@oogabooga/core'
import { z } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph'
import type { PublicClient } from 'viem'
import { berachain } from 'viem/chains'

export const {
  NODE_ENV,
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  RPC_URL_MAINNET,
} = getEnvVarsWithBase({
  PORT: zPort(88),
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

const rpcUrlMap: Record<GasApiSupportedChainId, string> = {
  [ChainId.BERACHAIN]: RPC_URL_MAINNET,
  // Add more mappings for other chains as we support them
}

export const getClient = (chainId: number) => {
  if (!isGasApiSupportedChainId(chainId)) {
    throw new Error(`Unsupported chain ID: ${chainId}`)
  }

  const rpcUrl = rpcUrlMap[chainId]
  if (!rpcUrl) {
    throw new Error(`RPC URL not defined for chain ID: ${chainId}`)
  }

  return getPublicClient(chainId, rpcUrl) as PublicClient
}
