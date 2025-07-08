import { getEnvVarsWithBase, zEVMPrivateKey } from '@oogabooga/config-manager'
import { z, zBoolean } from '@oogabooga/core/zod'

export const {
  ROUTER_API_URL,
  PRIVATE_KEY,
  RPC_URL,
  NODE_ENV,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  DRY_RUN,
  TRIGGER_BUYBACK_THRESHOLD,
} = getEnvVarsWithBase({
  ROUTER_API_URL: z.string().url(),
  PRIVATE_KEY: zEVMPrivateKey,
  RPC_URL: z.string().url(),
  DRY_RUN: zBoolean({ defaultValue: false }),
  TRIGGER_BUYBACK_THRESHOLD: z.coerce.bigint().default(10000000n),
})

export const MINIMUM_BUYBACK_AMOUNT = TRIGGER_BUYBACK_THRESHOLD / 10n
export const MAXIMUM_BUYBACK_AMOUNT = TRIGGER_BUYBACK_THRESHOLD
export const PRICE_IMPACT_THRESHOLD = -0.02
export const MAX_SLIPPAGE = 0.01
