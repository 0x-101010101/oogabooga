import { getEnvVarsWithBase, zEVMPrivateKey } from '@oogabooga/config-manager'
import { z, zBoolean } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph/chain'

const zFeeRelayerSupportedChains = z.enum(ChainId).extract(['HYPER_EVM'])

export type FeeRelayerChainId = z.infer<typeof zFeeRelayerSupportedChains>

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
  RPC_URL: z.url(),
  DRY_RUN: zBoolean({ defaultValue: false }),
  CHAIN_ID: z.coerce.number().pipe(zFeeRelayerSupportedChains),
  TRIGGER_BRIDGE_THRESHOLD: z.coerce.bigint().default(100000000n),
})
