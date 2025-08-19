import { getEnvVarsWithBase, zEVMPrivateKey } from '@oogabooga/config-manager'
import { z, zBoolean } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph/chain'

const FEE_RELAYER_SUPPORTED_CHAIN_IDS = [ChainId.HYPER_EVM] as const

export type FeeRelayerChainId = (typeof FEE_RELAYER_SUPPORTED_CHAIN_IDS)[number]

export const isFeeRelayerSupportedChainId = (
  chainId: number,
): chainId is FeeRelayerChainId =>
  FEE_RELAYER_SUPPORTED_CHAIN_IDS.includes(chainId as FeeRelayerChainId)

export const {
  PRIVATE_KEY,
  RPC_URL,
  NODE_ENV,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  DRY_RUN,
  CHAIN_ID,
  TRIGGER_BRIDGE_THRESHOLD,
} = getEnvVarsWithBase({
  PRIVATE_KEY: zEVMPrivateKey,
  RPC_URL: z.string().url(),
  DRY_RUN: zBoolean({ defaultValue: false }),
  CHAIN_ID: z.coerce.number().refine(isFeeRelayerSupportedChainId),
  TRIGGER_BRIDGE_THRESHOLD: z.coerce.bigint().default(100000000n),
})
